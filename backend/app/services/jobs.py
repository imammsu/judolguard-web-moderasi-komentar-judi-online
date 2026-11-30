"""Background worker untuk alur Scan & Klasifikasi komentar."""

from __future__ import annotations

import logging
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from typing import Any, Literal

from flask import Flask

from ..extensions import db
from ..ml import get_registry
from ..repositories import comment_repo, job_repo, meta_repo
from .extractor import ExtractionInputError, extract_keywords_for_video
from .llm import LLMExtractionUnavailable
from .youtube import (
    YouTubeServiceError,
    fetch_older_video_comments,
    fetch_video_comments,
)

logger = logging.getLogger(__name__)
_EXECUTOR = ThreadPoolExecutor(max_workers=2, thread_name_prefix="judolguard-job")
ScanMode = Literal["latest", "older"]


def _run_scan_job(
    app: Flask,
    job_id: uuid.UUID,
    owner_channel_id: str,
    video_id: str,
    access_token: str,
    mode: ScanMode = "latest",
) -> None:
    with app.app_context():
        try:
            job_repo.update_job(job_id, status="running", progress=5)

            known_ids = comment_repo.get_comment_ids(owner_channel_id, video_id)
            max_comments = int(app.config.get("MAX_COMMENTS_PER_SCAN", 2000))
            max_pages = int(app.config.get("MAX_COMMENT_PAGES_PER_SCAN", 20))
            sync_meta = meta_repo.get_comment_sync_meta(owner_channel_id, video_id)
            if mode == "older":
                fetch_result = fetch_older_video_comments(
                    access_token,
                    video_id,
                    known_ids,
                    sync_meta.get("history_next_page_token"),
                    max_comments=max_comments,
                    max_pages=max_pages,
                )
            else:
                fetch_result = fetch_video_comments(
                    access_token,
                    video_id,
                    known_ids,
                    max_comments=max_comments,
                    max_pages=max_pages,
                )
            comment_repo.bulk_upsert_comments(owner_channel_id, video_id, fetch_result.comments)
            if mode == "older" or not sync_meta.get("history_initialized"):
                sync_meta.update(
                    {
                        "history_initialized": True,
                        "history_next_page_token": fetch_result.next_page_token,
                        "history_exhausted": fetch_result.history_exhausted,
                    }
                )
            sync_meta.update(
                {
                    "history_loaded_count": comment_repo.count_comments(
                        owner_channel_id,
                        video_id,
                    ),
                    "last_latest_scan_at": (
                        datetime.now(UTC).isoformat()
                        if mode == "latest"
                        else sync_meta.get("last_latest_scan_at")
                    ),
                    "last_history_scan_at": (
                        datetime.now(UTC).isoformat()
                        if mode == "older"
                        else sync_meta.get("last_history_scan_at")
                    ),
                }
            )
            meta_repo.set_comment_sync_meta(owner_channel_id, video_id, sync_meta)
            job_repo.update_job(
                job_id,
                progress=50,
                total=len(fetch_result.comments),
                processed=len(fetch_result.comments),
            )

            unclassified = comment_repo.get_unclassified_comments(owner_channel_id, video_id)
            if not unclassified:
                job_repo.update_job(
                    job_id,
                    status="done",
                    progress=100,
                    total=0,
                    processed=0,
                )
                return

            job_repo.update_job(
                job_id,
                progress=60,
                total=len(unclassified),
                processed=0,
            )
            texts = [comment.text_original for comment in unclassified]
            results = get_registry().classify_array(texts)
            classifications: list[dict[str, Any]] = []
            for comment, result in zip(unclassified, results, strict=True):
                classifications.append(
                    {
                        "comment_id": comment.comment_id,
                        **result.to_dict(),
                    }
                )

            job_repo.update_job(
                job_id,
                progress=90,
                total=len(unclassified),
                processed=0,
            )
            updated = comment_repo.bulk_update_classifications(
                owner_channel_id,
                video_id,
                classifications,
            )
            job_repo.update_job(
                job_id,
                status="done",
                progress=100,
                total=len(unclassified),
                processed=updated,
            )
        except YouTubeServiceError as exc:
            logger.warning("Scan komentar gagal untuk job %s: %s", job_id, exc.message)
            db.session.rollback()
            if mode == "older" and exc.code == "youtube_comment_cursor_invalid":
                reset_meta = meta_repo.get_comment_sync_meta(owner_channel_id, video_id)
                reset_meta.update(
                    {
                        "history_initialized": True,
                        "history_next_page_token": None,
                        "history_exhausted": False,
                        "history_cursor_reset_at": datetime.now(UTC).isoformat(),
                    }
                )
                meta_repo.set_comment_sync_meta(owner_channel_id, video_id, reset_meta)
            job_repo.update_job(
                job_id,
                status="failed",
                progress=100,
                error=exc.message,
            )
        except Exception as exc:  # noqa: BLE001
            logger.exception("Scan komentar gagal untuk job %s", job_id)
            db.session.rollback()
            job_repo.update_job(
                job_id,
                status="failed",
                progress=100,
                error=f"{type(exc).__name__}: {exc}",
            )
        finally:
            db.session.remove()


def submit_scan_job(
    app: Flask,
    job_id: uuid.UUID,
    owner_channel_id: str,
    video_id: str,
    access_token: str,
    mode: ScanMode = "latest",
) -> None:
    """Jalankan inline saat test, atau submit ke worker saat runtime normal."""
    if app.config.get("TESTING"):
        _run_scan_job(app, job_id, owner_channel_id, video_id, access_token, mode)
        return
    _EXECUTOR.submit(
        _run_scan_job,
        app,
        job_id,
        owner_channel_id,
        video_id,
        access_token,
        mode,
    )


def _run_extract_job(
    app: Flask,
    job_id: uuid.UUID,
    owner_channel_id: str,
    video_id: str,
) -> None:
    with app.app_context():
        try:
            job_repo.update_job(job_id, status="running", progress=5)

            def update_progress(processed: int, total: int) -> None:
                progress = 20 + int(processed / total * 70) if total else 90
                job_repo.update_job(
                    job_id,
                    progress=min(progress, 90),
                    total=total,
                    processed=processed,
                )

            result = extract_keywords_for_video(
                app,
                owner_channel_id,
                video_id,
                on_progress=update_progress,
            )
            logger.info(
                "Ekstraksi keyword selesai job=%s providers=%s models=%s keywords=%s",
                job_id,
                result["providers"],
                result["models"],
                result["keyword_count"],
            )
            job_repo.update_job(
                job_id,
                status="done",
                progress=100,
                total=int(result["batch_count"]),
                processed=int(result["batch_count"]),
                error=None,
            )
        except ExtractionInputError as exc:
            db.session.rollback()
            job_repo.update_job(
                job_id,
                status="failed",
                progress=100,
                error=str(exc),
            )
        except LLMExtractionUnavailable:
            db.session.rollback()
            job_repo.update_job(
                job_id,
                status="failed",
                progress=100,
                error="Analisis AI tidak tersedia, coba lagi nanti.",
            )
        except Exception as exc:  # noqa: BLE001
            logger.exception("Ekstraksi keyword gagal untuk job %s", job_id)
            db.session.rollback()
            job_repo.update_job(
                job_id,
                status="failed",
                progress=100,
                error=f"{type(exc).__name__}: {exc}",
            )
        finally:
            db.session.remove()


def submit_extract_job(
    app: Flask,
    job_id: uuid.UUID,
    owner_channel_id: str,
    video_id: str,
) -> None:
    """Jalankan ekstraksi inline saat test atau di worker saat runtime normal."""
    if app.config.get("TESTING"):
        _run_extract_job(app, job_id, owner_channel_id, video_id)
        return
    _EXECUTOR.submit(
        _run_extract_job,
        app,
        job_id,
        owner_channel_id,
        video_id,
    )
