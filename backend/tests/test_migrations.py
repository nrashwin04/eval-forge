from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from evalforge import config, db
from evalforge.api import create_app


def test_upgrade_preserves_existing_agent_and_versions(tmp_path):
    engine = db.make_engine(f"sqlite:///{tmp_path / 'migration.db'}")
    cfg = Config(str(config.MIGRATIONS / "alembic.ini"))
    cfg.set_main_option("script_location", str(config.MIGRATIONS / "migrations"))
    agent = {"name": "Old", "provider": "mock", "model": "oracle"}
    with engine.begin() as connection:
        cfg.attributes["connection"] = connection
        command.upgrade(cfg, "0001")
        connection.execute(
            db.agents.insert().values(id="old", created_at="2026-01-01", config=agent)
        )
    with TestClient(create_app(engine)) as client:
        history = client.get("/api/v1/agents/old/versions").json()
        assert history[0]["version"] == 1
        update = client.put("/api/v1/agents/old", json={**agent, "name": "Updated"})
        assert update.status_code == 200
        history = client.get("/api/v1/agents/old/versions").json()
        assert [v["version"] for v in history] == [2, 1]
        assert history[1]["config"]["name"] == "Old"
