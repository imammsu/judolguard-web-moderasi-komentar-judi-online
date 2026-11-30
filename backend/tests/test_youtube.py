"""Uji algoritma incremental sync YouTube tanpa melakukan request jaringan."""

from __future__ import annotations

from app.services import youtube


def test_incremental_sync_stops_at_known_video_and_details_only_new_video(monkeypatch):
    calls: list[tuple[str, dict]] = []
    responses = [
        {
            "items": [
                {
                    "snippet": {
                        "title": "Video Baru",
                        "publishedAt": "2026-11-20T10:00:00Z",
                        "resourceId": {"videoId": "new-video"},
                        "thumbnails": {"default": {"url": "https://img.example/new.jpg"}},
                    }
                },
                {
                    "snippet": {
                        "title": "Video Lama",
                        "publishedAt": "2026-11-19T10:00:00Z",
                        "resourceId": {"videoId": "known-video"},
                    }
                },
            ],
            "nextPageToken": "must-not-be-requested",
        },
        {
            "items": [
                {
                    "id": "new-video",
                    "snippet": {
                        "title": "Video Baru",
                        "publishedAt": "2026-11-20T10:00:00Z",
                    },
                    "statistics": {"commentCount": "17"},
                }
            ]
        },
    ]

    def fake_get(endpoint: str, access_token: str, params: dict):
        calls.append((endpoint, params))
        return responses.pop(0)

    monkeypatch.setattr(youtube, "_get", fake_get)

    result = youtube.fetch_incremental_videos(
        "access-token",
        "uploads-playlist",
        {"known-video"},
    )

    assert [video["video_id"] for video in result] == ["new-video"]
    assert result[0]["comment_count"] == 17
    assert [endpoint for endpoint, _ in calls] == ["playlistItems", "videos"]
    assert calls[0][1]["maxResults"] == 50
    assert calls[1][1]["id"] == "new-video"
    assert responses == []


def test_playlist_cursor_returns_next_page_and_total_results(monkeypatch):
    calls: list[dict] = []
    responses = [
        {
            "items": [
                {
                    "snippet": {
                        "title": "Video Terbaru",
                        "publishedAt": "2026-11-20T10:00:00Z",
                        "resourceId": {"videoId": "video-1"},
                    }
                }
            ],
            "nextPageToken": "older-token",
            "pageInfo": {"totalResults": 1001},
        },
        {
            "items": [
                {
                    "id": "video-1",
                    "snippet": {"title": "Video Terbaru"},
                    "statistics": {"commentCount": "8"},
                }
            ]
        },
    ]

    def fake_get(endpoint: str, access_token: str, params: dict):
        calls.append(params)
        return responses.pop(0)

    monkeypatch.setattr(youtube, "_get", fake_get)
    result = youtube.fetch_channel_videos_with_cursor(
        "access-token",
        max_videos=1,
        uploads_playlist_id="uploads-playlist",
    )

    assert [video["video_id"] for video in result.videos] == ["video-1"]
    assert result.next_page_token == "older-token"
    assert result.total_results == 1001
    assert result.pages_fetched == 1
    assert calls[0]["maxResults"] == 1


def test_fetch_older_videos_uses_cursor_and_returns_next_cursor(monkeypatch):
    responses = [
        {
            "items": [
                {
                    "snippet": {
                        "title": "Video Lama",
                        "publishedAt": "2026-01-01T10:00:00Z",
                        "resourceId": {"videoId": "older-video"},
                    }
                }
            ],
            "nextPageToken": "next-older-token",
            "pageInfo": {"totalResults": 1001},
        },
        {
            "items": [
                {
                    "id": "older-video",
                    "snippet": {"title": "Video Lama"},
                    "statistics": {"commentCount": "5"},
                }
            ]
        },
    ]
    calls: list[dict] = []

    def fake_get(endpoint: str, access_token: str, params: dict):
        calls.append(params)
        return responses.pop(0)

    monkeypatch.setattr(youtube, "_get", fake_get)
    result = youtube.fetch_older_channel_videos(
        "access-token",
        "uploads-playlist",
        "history-token",
        max_videos=1,
    )

    assert result.videos[0]["video_id"] == "older-video"
    assert result.videos[0]["comment_count"] == 5
    assert result.next_page_token == "next-older-token"
    assert calls[0]["pageToken"] == "history-token"


def test_comment_fetch_stops_at_existing_comment(monkeypatch):
    calls: list[tuple[str, dict]] = []
    responses = [
        {
            "items": [
                {
                    "id": "new-comment",
                    "snippet": {
                        "topLevelComment": {
                            "id": "new-comment",
                            "snippet": {
                                "authorDisplayName": "Spammer",
                                "authorChannelId": {"value": "UC_SPAM"},
                                "textOriginal": "info link gacor",
                                "publishedAt": "2026-11-20T10:00:00Z",
                                "likeCount": 4,
                            },
                        }
                    },
                },
                {
                    "id": "known-comment",
                    "snippet": {
                        "topLevelComment": {
                            "id": "known-comment",
                            "snippet": {
                                "authorDisplayName": "Penonton",
                                "textOriginal": "Komentar lama",
                            },
                        }
                    },
                },
            ],
            "nextPageToken": "must-not-be-requested",
        }
    ]

    def fake_get(endpoint: str, access_token: str, params: dict):
        calls.append((endpoint, params))
        return responses.pop(0)

    monkeypatch.setattr(youtube, "_get", fake_get)

    result = youtube.fetch_video_comments(
        "access-token",
        "video-001",
        {"known-comment"},
    )

    assert [comment["comment_id"] for comment in result.comments] == ["new-comment"]
    assert result.comments[0]["author_channel_id"] == "UC_SPAM"
    assert result.comments[0]["like_count"] == 4
    assert result.pages_fetched == 1
    assert result.stopped_on_existing is True
    assert result.next_page_token is None
    assert result.history_exhausted is False
    assert calls[0][0] == "commentThreads"
    assert calls[0][1]["maxResults"] == 100
    assert calls[0][1]["order"] == "time"


def test_fetch_older_comments_skips_known_ids_and_continues_cursor(monkeypatch):
    responses = [
        {
            "items": [
                {
                    "id": "known-comment",
                    "snippet": {
                        "topLevelComment": {
                            "id": "known-comment",
                            "snippet": {"textOriginal": "Sudah ada"},
                        }
                    },
                },
                {
                    "id": "older-comment",
                    "snippet": {
                        "topLevelComment": {
                            "id": "older-comment",
                            "snippet": {"textOriginal": "Komentar lama"},
                        }
                    },
                },
            ],
            "nextPageToken": "next-history-token",
        },
        {
            "items": [
                {
                    "id": "oldest-comment",
                    "snippet": {
                        "topLevelComment": {
                            "id": "oldest-comment",
                            "snippet": {"textOriginal": "Komentar tertua"},
                        }
                    },
                }
            ]
        },
    ]
    calls: list[dict] = []

    def fake_get(endpoint: str, access_token: str, params: dict):
        calls.append(params)
        return responses.pop(0)

    monkeypatch.setattr(youtube, "_get", fake_get)
    result = youtube.fetch_older_video_comments(
        "access-token",
        "video-001",
        {"known-comment"},
        "history-token",
        max_comments=2,
        max_pages=5,
    )

    assert [comment["comment_id"] for comment in result.comments] == [
        "older-comment",
        "oldest-comment",
    ]
    assert result.pages_fetched == 2
    assert result.next_page_token is None
    assert result.history_exhausted is True
    assert calls[0]["pageToken"] == "history-token"
    assert calls[1]["pageToken"] == "next-history-token"


def test_reject_comment_batch_sends_comma_separated_ids(monkeypatch):
    calls: list[dict] = []

    class FakeResponse:
        ok = True

    def fake_post(url: str, **kwargs):
        calls.append({"url": url, **kwargs})
        return FakeResponse()

    monkeypatch.setattr(youtube.requests, "post", fake_post)

    youtube.reject_comment_batch("access-token", ["comment-1", "comment-2"])

    assert calls[0]["url"].endswith("/comments/setModerationStatus")
    assert calls[0]["params"]["id"] == "comment-1,comment-2"
    assert calls[0]["params"]["moderationStatus"] == "rejected"
    assert calls[0]["headers"]["Authorization"] == "Bearer access-token"
