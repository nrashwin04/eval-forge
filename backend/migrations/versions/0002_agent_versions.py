from uuid import uuid4

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    versions = op.create_table(
        "agent_versions",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("agent_id", sa.String(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("config", sa.JSON(), nullable=False),
        sa.UniqueConstraint("agent_id", "version"),
    )
    agents = sa.table(
        "agents",
        sa.column("id", sa.String()),
        sa.column("created_at", sa.String()),
        sa.column("config", sa.JSON()),
    )
    connection = op.get_bind()
    for row in connection.execute(sa.select(agents)).mappings():
        connection.execute(
            versions.insert().values(
                id=str(uuid4()),
                agent_id=row["id"],
                version=1,
                created_at=row["created_at"],
                config=row["config"],
            )
        )


def downgrade():
    op.drop_table("agent_versions")
