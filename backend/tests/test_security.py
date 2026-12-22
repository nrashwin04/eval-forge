from fastapi.testclient import TestClient

from evalforge.api import create_app
from evalforge.db import make_engine, metadata


def test_body_limit_and_origin(tmp_path):
    engine = make_engine(f"sqlite:///{tmp_path / 'security.db'}")
    metadata.create_all(engine)
    with TestClient(create_app(engine, migrate=False)) as client:
        response = client.post("/api/v1/datasets", content=b"x" * 5_000_001)
        assert response.status_code == 413
        response = client.post(
            "/api/v1/agents", json={}, headers={"Origin": "https://untrusted.example"}
        )
        assert response.status_code == 403
