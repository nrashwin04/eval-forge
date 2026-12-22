import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "agents",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("config", sa.JSON(), nullable=False),
    )
    op.create_table(
        "datasets",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("tasks", sa.JSON(), nullable=False),
    )
    op.create_table(
        "experiments",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("snapshot", sa.JSON(), nullable=False),
    )
    op.create_table(
        "results",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("experiment_id", sa.String(), nullable=False),
        sa.Column("agent_id", sa.String(), nullable=False),
        sa.Column("task_index", sa.String(), nullable=False),
        sa.Column("response", sa.String()),
        sa.Column("score", sa.Float()),
        sa.Column("latency_ms", sa.Float()),
        sa.Column("error", sa.String()),
        sa.Column("usage", sa.JSON(), nullable=False),
    )
    op.create_index("ix_results_experiment_id", "results", ["experiment_id"])


def downgrade():
    for name in ("results", "experiments", "datasets", "agents"):
        op.drop_table(name)
