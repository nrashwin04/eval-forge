from sqlalchemy import (
    JSON,
    Column,
    Float,
    Integer,
    MetaData,
    String,
    Table,
    UniqueConstraint,
    create_engine,
    func,
    select,
)
from sqlalchemy.engine import Engine

from .config import DATABASE_URL

metadata = MetaData()
agents = Table(
    "agents",
    metadata,
    Column("id", String, primary_key=True),
    Column("created_at", String, nullable=False),
    Column("config", JSON, nullable=False),
)
agent_versions = Table(
    "agent_versions",
    metadata,
    Column("id", String, primary_key=True),
    Column("agent_id", String, nullable=False),
    Column("version", Integer, nullable=False),
    Column("created_at", String, nullable=False),
    Column("config", JSON, nullable=False),
    UniqueConstraint("agent_id", "version"),
)
datasets = Table(
    "datasets",
    metadata,
    Column("id", String, primary_key=True),
    Column("created_at", String, nullable=False),
    Column("name", String, nullable=False),
    Column("tasks", JSON, nullable=False),
)
experiments = Table(
    "experiments",
    metadata,
    Column("id", String, primary_key=True),
    Column("created_at", String, nullable=False),
    Column("name", String, nullable=False),
    Column("status", String, nullable=False),
    Column("snapshot", JSON, nullable=False),
)
results = Table(
    "results",
    metadata,
    Column("id", String, primary_key=True),
    Column("experiment_id", String, nullable=False, index=True),
    Column("agent_id", String, nullable=False),
    Column("task_index", String, nullable=False),
    Column("response", String),
    Column("score", Float),
    Column("latency_ms", Float),
    Column("error", String),
    Column("usage", JSON, nullable=False),
)


def make_engine(url: str = DATABASE_URL) -> Engine:
    options = {"check_same_thread": False} if url.startswith("sqlite") else {}
    return create_engine(url, connect_args=options, pool_pre_ping=True)


class Store:
    def __init__(self, engine: Engine):
        self.engine = engine

    def save_agent(self, row, version_id, timestamp, create=False):
        with self.engine.begin() as conn:
            if create:
                conn.execute(agents.insert().values(**row))
                version = 1
            else:
                conn.execute(
                    agents.update().where(agents.c.id == row["id"]).values(config=row["config"])
                )
                version = (
                    conn.scalar(
                        select(func.max(agent_versions.c.version)).where(
                            agent_versions.c.agent_id == row["id"]
                        )
                    )
                    or 0
                ) + 1
            conn.execute(
                agent_versions.insert().values(
                    id=version_id,
                    agent_id=row["id"],
                    version=version,
                    created_at=timestamp,
                    config=row["config"],
                )
            )

    def versions(self, agent_id):
        with self.engine.connect() as conn:
            query = (
                select(agent_versions)
                .where(agent_versions.c.agent_id == agent_id)
                .order_by(agent_versions.c.version.desc())
            )
            return [dict(r) for r in conn.execute(query).mappings()]

    def insert(self, table, values):
        with self.engine.begin() as conn:
            conn.execute(table.insert().values(**values))

    def get(self, table, id):
        with self.engine.connect() as conn:
            row = conn.execute(table.select().where(table.c.id == id)).mappings().first()
            return dict(row) if row else None

    def list(self, table, **filters):
        with self.engine.connect() as conn:
            query = table.select().filter_by(**filters)
            return [dict(r) for r in conn.execute(query).mappings()]

    def update(self, table, id, **values):
        with self.engine.begin() as conn:
            conn.execute(table.update().where(table.c.id == id).values(**values))

    def delete(self, table, id):
        with self.engine.begin() as conn:
            conn.execute(table.delete().where(table.c.id == id))
