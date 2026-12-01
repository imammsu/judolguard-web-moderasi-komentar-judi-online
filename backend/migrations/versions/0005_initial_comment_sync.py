"""Tambahkan penanda komentar yang diimpor saat initial sync Sentinel."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0005_initial_comment_sync"
down_revision = "0004_monitoring_opt_in"
branch_labels = None
depends_on = None


def upgrade() -> None:
    column = sa.Column(
        "notification_suppressed",
        sa.Boolean(),
        server_default=sa.text("false"),
        nullable=False,
    )
    bind = op.get_bind()
    if bind.dialect.name == "sqlite":
        with op.batch_alter_table("comments", recreate="always") as batch:
            batch.add_column(column)
    else:
        op.add_column("comments", column)


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "sqlite":
        with op.batch_alter_table("comments", recreate="always") as batch:
            batch.drop_column("notification_suppressed")
    else:
        op.drop_column("comments", "notification_suppressed")
