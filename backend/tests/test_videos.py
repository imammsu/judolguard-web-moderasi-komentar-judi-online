"""Uji sinkronisasi daftar video YouTube ke tabel `videos`."""

from __future__ import annotations

from datetime import UTC, datetime

from app.extensions import db
from app.models import Comment, Job, MonitoredVideo, Video
from app.repositories import meta_repo, user_repo
from app.services.session_store import session_store
from app.services.youtube import IncrementalVideoFetchResult, PlaylistVideoFetchResult


def _authenticate(client, channel_id: str = "UC_VIDEO_OWNER") -> None:
    server_session = session_store.create(
        channel_id=channel_id,
        channel_title="Pemilik Video",
        email="owner@example.com",
        access_token="fake-access-token",
    )
    with client.session_transaction() as flask_session:
        flask_session["sid"] = server_session.sid


def test_list_videos_requires_login(client):
    response = client.get("/api/videos")

    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "unauthorized"


def test_list_videos_fetches_and_persists_cache(client, app, monkeypatch):
    _authenticate(client)
    videos = [
        {
            "video_id": "video-001",
            "title": "Video Pertama",
            "thumbnail_url": "https://img.example/1.jpg",
            "published_at": datetime(2026, 11, 20, tzinfo=UTC),
            "comment_count": 12,
        },
        {
            "video_id": "video-002",
            "title": "Video Kedua",
            "thumbnail_url": "https://img.example/2.jpg",
            "published_at": datetime(2026, 11, 19, tzinfo=UTC),
            "comment_count": 3,
        },
    ]
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_uploads_playlist_id",
        lambda *args: "uploads-playlist-001",
    )
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_channel_videos_with_cursor",
        lambda *args, **kwargs: PlaylistVideoFetchResult(
            videos=videos,
            next_page_token="older-token",
            total_results=2,
            pages_fetched=1,
        ),
    )

    response = client.get("/api/videos?page_size=1")

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["total"] == 2
    assert data["total_pages"] == 2
    assert data["items"][0]["video_id"] == "video-001"
    assert data["items"][0]["comment_count"] == 12
    assert data["items"][0]["stored_comment_count"] == 0
    assert data["items"][0]["scan_status"] == "not_scanned"
    assert data["refreshed"] is True
    assert data["synced_count"] == 2
    assert data["sync_mode"] == "initial"
    assert data["new_videos"] == 2

    with app.app_context():
        stored = db.session.get(Video, "video-001")
        assert stored is not None
        assert stored.owner_channel_id == "UC_VIDEO_OWNER"
        assert stored.comment_count == 12

    response = client.get("/api/videos?page=2&page_size=1")
    assert response.status_code == 200
    assert response.get_json()["data"]["items"][0]["video_id"] == "video-002"


def test_list_videos_uses_fresh_database_cache(client, monkeypatch):
    _authenticate(client, "UC_CACHE_OWNER")
    videos = [
        {
            "video_id": "cached-video",
            "title": "Video Cached",
            "thumbnail_url": "",
            "published_at": datetime(2026, 11, 20, tzinfo=UTC),
            "comment_count": 1,
        }
    ]
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_uploads_playlist_id",
        lambda *args: "uploads-playlist-cache",
    )
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_channel_videos_with_cursor",
        lambda *args, **kwargs: PlaylistVideoFetchResult(
            videos=videos,
            next_page_token=None,
            total_results=1,
            pages_fetched=1,
        ),
    )
    first = client.get("/api/videos")
    assert first.status_code == 200

    def should_not_fetch(*args, **kwargs):
        raise AssertionError("YouTube API tidak boleh dipanggil untuk cache yang masih fresh")

    monkeypatch.setattr("app.blueprints.videos.fetch_channel_videos_with_cursor", should_not_fetch)
    second = client.get("/api/videos")

    assert second.status_code == 200
    assert second.get_json()["data"]["refreshed"] is False
    assert second.get_json()["data"]["items"][0]["video_id"] == "cached-video"


def test_refresh_uses_incremental_sync_and_does_not_duplicate(client, app, monkeypatch):
    _authenticate(client, "UC_INCREMENTAL_OWNER")
    initial_video = {
        "video_id": "old-video",
        "title": "Video Lama",
        "thumbnail_url": "",
        "published_at": datetime(2026, 11, 18, tzinfo=UTC),
        "comment_count": 2,
    }
    new_video = {
        "video_id": "new-video",
        "title": "Video Baru",
        "thumbnail_url": "",
        "published_at": datetime(2026, 11, 20, tzinfo=UTC),
        "comment_count": 4,
    }
    updated_old_video = {
        **initial_video,
        "title": "Video Lama Diperbarui",
        "comment_count": 9,
    }
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_uploads_playlist_id",
        lambda *args: "uploads-playlist-incremental",
    )
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_channel_videos_with_cursor",
        lambda *args, **kwargs: PlaylistVideoFetchResult(
            videos=[initial_video],
            next_page_token=None,
            total_results=1,
            pages_fetched=1,
        ),
    )

    initial = client.get("/api/videos")
    assert initial.status_code == 200

    calls: list[set[str]] = []

    def incremental(*args, **kwargs):
        calls.append(args[2])
        return IncrementalVideoFetchResult(
            videos=[new_video] if len(calls) == 1 else [],
            pages_fetched=1,
        )

    monkeypatch.setattr("app.blueprints.videos.fetch_incremental_videos_with_stats", incremental)

    def metadata(_token, video_ids):
        items = []
        if "old-video" in video_ids:
            items.append(updated_old_video)
        if "new-video" in video_ids:
            items.append(new_video)
        return items

    monkeypatch.setattr(
        "app.blueprints.videos.fetch_video_metadata",
        metadata,
    )

    refreshed = client.get("/api/videos?refresh=true")
    assert refreshed.status_code == 200
    refreshed_data = refreshed.get_json()["data"]
    assert refreshed_data["sync_mode"] == "incremental"
    assert refreshed_data["new_videos"] == 1
    assert refreshed_data["updated_videos"] == 1
    assert refreshed_data["metadata_batches"] == 1
    assert refreshed_data["total"] == 2
    assert calls == [{"old-video"}]

    second_refresh = client.get("/api/videos?refresh=true")
    assert second_refresh.status_code == 200
    second_data = second_refresh.get_json()["data"]
    assert second_data["new_videos"] == 0
    assert second_data["updated_videos"] == 2
    assert second_data["total"] == 2

    with app.app_context():
        stored_old = db.session.get(Video, "old-video")
        stored_new = db.session.get(Video, "new-video")
        assert stored_old is not None
        assert stored_old.title == "Video Lama Diperbarui"
        assert stored_old.comment_count == 9
    assert stored_new is not None


def test_refresh_updates_current_page_only(client, app, monkeypatch):
    _authenticate(client, "UC_PAGE_REFRESH_OWNER")
    videos = [
        {
            "video_id": "page-video-1",
            "title": "Halaman 1",
            "thumbnail_url": "",
            "published_at": datetime(2026, 11, 20, tzinfo=UTC),
            "comment_count": 1,
        },
        {
            "video_id": "page-video-2",
            "title": "Halaman 2",
            "thumbnail_url": "",
            "published_at": datetime(2026, 11, 19, tzinfo=UTC),
            "comment_count": 2,
        },
    ]
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_uploads_playlist_id",
        lambda *args: "uploads-playlist-page",
    )
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_channel_videos_with_cursor",
        lambda *args, **kwargs: PlaylistVideoFetchResult(
            videos=videos,
            next_page_token=None,
            total_results=2,
            pages_fetched=1,
        ),
    )
    client.get("/api/videos?page_size=1")

    monkeypatch.setattr(
        "app.blueprints.videos.fetch_incremental_videos_with_stats",
        lambda *args, **kwargs: IncrementalVideoFetchResult([], 1),
    )
    metadata_calls: list[set[str]] = []

    def metadata(_token, video_ids):
        ids = set(video_ids)
        metadata_calls.append(ids)
        return [
            {
                "video_id": video_id,
                "title": f"Updated {video_id}",
                "thumbnail_url": "",
                "published_at": datetime(2026, 11, 20, tzinfo=UTC),
                "comment_count": 99,
            }
            for video_id in ids
        ]

    monkeypatch.setattr("app.blueprints.videos.fetch_video_metadata", metadata)
    response = client.get("/api/videos?page=1&page_size=1&refresh=true")

    assert response.status_code == 200
    assert metadata_calls == [{"page-video-1"}]
    with app.app_context():
        assert db.session.get(Video, "page-video-1").comment_count == 99
        assert db.session.get(Video, "page-video-2").comment_count == 2


def test_refresh_also_updates_video_monitored_outside_current_page(
    client,
    app,
    monkeypatch,
):
    _authenticate(client, "UC_MONITORED_REFRESH_OWNER")
    with app.app_context():
        user = user_repo.upsert_user(
            channel_id="UC_MONITORED_REFRESH_OWNER",
            email="monitor@example.com",
            refresh_token_plain="refresh-token",
        )
        db.session.add_all(
            [
                Video(
                    video_id="visible-video",
                    owner_channel_id=user.channel_id,
                    title="Visible",
                    published_at=datetime(2026, 11, 20, tzinfo=UTC),
                    comment_count=1,
                    last_fetched_at=datetime.now(UTC),
                ),
                Video(
                    video_id="monitored-video",
                    owner_channel_id=user.channel_id,
                    title="Monitored",
                    published_at=datetime(2026, 11, 19, tzinfo=UTC),
                    comment_count=2,
                    last_fetched_at=datetime.now(UTC),
                ),
                MonitoredVideo(
                    user_id=user.id,
                    video_id="monitored-video",
                    active=True,
                ),
            ]
        )
        db.session.commit()
        meta_repo.set_video_sync_meta(
            user.channel_id,
            {
                "uploads_playlist_id": "uploads-playlist-monitored",
                "history_exhausted": True,
                "youtube_total_videos": 2,
            },
        )

    monkeypatch.setattr(
        "app.blueprints.videos.fetch_incremental_videos_with_stats",
        lambda *args, **kwargs: IncrementalVideoFetchResult([], 1),
    )
    metadata_calls: list[set[str]] = []

    def metadata(_token, video_ids):
        ids = set(video_ids)
        metadata_calls.append(ids)
        return [
            {
                "video_id": video_id,
                "title": f"Updated {video_id}",
                "thumbnail_url": "",
                "published_at": datetime(2026, 11, 20, tzinfo=UTC),
                "comment_count": 77,
            }
            for video_id in ids
        ]

    monkeypatch.setattr("app.blueprints.videos.fetch_video_metadata", metadata)
    response = client.get("/api/videos?page=1&page_size=1&refresh=true")

    assert response.status_code == 200
    assert metadata_calls == [{"visible-video", "monitored-video"}]
    with app.app_context():
        assert db.session.get(Video, "monitored-video").comment_count == 77


def test_load_older_videos_uses_cursor_and_updates_catalog(client, app, monkeypatch):
    _authenticate(client, "UC_OLDER_OWNER")
    initial = {
        "video_id": "newest-video",
        "title": "Terbaru",
        "thumbnail_url": "",
        "published_at": datetime(2026, 11, 20, tzinfo=UTC),
        "comment_count": 1,
    }
    older = {
        "video_id": "older-video",
        "title": "Lama",
        "thumbnail_url": "",
        "published_at": datetime(2026, 1, 1, tzinfo=UTC),
        "comment_count": 4,
    }
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_uploads_playlist_id",
        lambda *args: "uploads-playlist-older",
    )
    monkeypatch.setattr(
        "app.blueprints.videos.fetch_channel_videos_with_cursor",
        lambda *args, **kwargs: PlaylistVideoFetchResult(
            videos=[initial],
            next_page_token="history-token",
            total_results=2,
            pages_fetched=1,
        ),
    )
    initial_response = client.get("/api/videos")
    assert initial_response.status_code == 200
    assert initial_response.get_json()["data"]["has_older_videos"] is True

    monkeypatch.setattr(
        "app.blueprints.videos.fetch_older_channel_videos",
        lambda *args, **kwargs: PlaylistVideoFetchResult(
            videos=[older],
            next_page_token=None,
            total_results=2,
            pages_fetched=1,
        ),
    )
    loaded = client.post("/api/videos/load-older")
    assert loaded.status_code == 200
    data = loaded.get_json()["data"]
    assert data["loaded_count"] == 1
    assert data["total_loaded"] == 2
    assert data["has_older_videos"] is False
    with app.app_context():
        assert db.session.get(Video, "older-video") is not None


def test_video_counts_keep_youtube_total_and_count_active_local_comments(client, app):
    _authenticate(client, "UC_COUNT_OWNER")
    with app.app_context():
        db.session.add(
            Video(
                video_id="counted-video",
                owner_channel_id="UC_COUNT_OWNER",
                title="Video Dengan Komentar",
                comment_count=1200,
                published_at=datetime(2026, 11, 20, tzinfo=UTC),
                last_fetched_at=datetime(2026, 11, 20, tzinfo=UTC),
            )
        )
        db.session.add_all(
            [
                Comment(
                    comment_id="active-comment-1",
                    video_id="counted-video",
                    owner_channel_id="UC_COUNT_OWNER",
                    text_original="Komentar aktif 1",
                ),
                Comment(
                    comment_id="active-comment-2",
                    video_id="counted-video",
                    owner_channel_id="UC_COUNT_OWNER",
                    text_original="Komentar aktif 2",
                    moderation_status="failed",
                ),
                Comment(
                    comment_id="rejected-comment",
                    video_id="counted-video",
                    owner_channel_id="UC_COUNT_OWNER",
                    text_original="Komentar rejected",
                    moderation_status="rejected",
                ),
            ]
        )
        db.session.add(
            Job(
                owner_channel_id="UC_COUNT_OWNER",
                type="scan",
                video_id="counted-video",
                status="done",
                progress=100,
                total=3,
                processed=3,
            )
        )
        db.session.commit()
        meta_repo.set_video_sync_meta(
            "UC_COUNT_OWNER",
            {"history_exhausted": True, "youtube_total_videos": 1},
        )

    response = client.get("/api/videos")
    assert response.status_code == 200
    item = response.get_json()["data"]["items"][0]
    assert item["comment_count"] == 1200
    assert item["stored_comment_count"] == 2
    assert item["scan_status"] == "done"

    detail = client.get("/api/videos/counted-video")
    assert detail.status_code == 200
    detail_data = detail.get_json()["data"]
    assert detail_data["comment_count"] == 1200
    assert detail_data["stored_comment_count"] == 2
    assert detail_data["scan_status"] == "done"
