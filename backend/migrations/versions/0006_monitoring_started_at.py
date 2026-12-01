"""Simpan waktu mulai monitoring untuk membedakan komentar baru dan histori."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0006_monitoring_started_at"
down_revision = "0005_initial_comment_sync"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "monitored_videos",
        sa.Column("monitoring_started_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "sqlite":
        with op.batch_alter_table("monitored_videos", recreate="always") as batch:
            batch.drop_column("monitoring_started_at")
    else:
        op.drop_column("monitored_videos", "monitoring_started_at")
