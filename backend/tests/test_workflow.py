from fastapi.testclient import TestClient

from evalforge.api import create_app
from evalforge.db import make_engine, metadata
from evalforge.evaluation import evaluate
from evalforge.schemas import Task


def test_evaluation():
    assert evaluate(Task(input="x", expected="YES"), " yes ") == 1
    task = Task(input="x", expected='{"a":1}', evaluator="json")
    assert evaluate(task, '{"a": 1}') == 1
    assert evaluate(task, "invalid") == 0


def test_workflow(tmp_path):
    engine = make_engine(f"sqlite:///{tmp_path / 'test.db'}")
    metadata.create_all(engine)
    with TestClient(create_app(engine, migrate=False)) as client:
        agent = client.post(
            "/api/v1/agents", json={"name": "Fixture", "provider": "mock", "model": "oracle"}
        ).json()
        dataset = client.post("/api/v1/benchmarks/reasoning/install").json()
        response = client.post(
            "/api/v1/experiments",
            json={"name": "Test", "agent_ids": [agent["id"]], "dataset_id": dataset["id"]},
        )
        assert response.status_code == 201
        id = response.json()["id"]
        events = client.get(f"/api/v1/experiments/{id}/events")
        assert '"completed"' in events.text
        results = client.get(f"/api/v1/experiments/{id}/results").json()
        assert len(results) == 3
        assert all(r["score"] == 1 and r["usage"]["mock"] for r in results)
        assert client.get("/api/v1/analytics/overview").json()["executions"] == 3


def test_remote_requires_authorization(tmp_path):
    engine = make_engine(f"sqlite:///{tmp_path / 'test.db'}")
    metadata.create_all(engine)
    with TestClient(create_app(engine, migrate=False)) as client:
        a = client.post(
            "/api/v1/agents", json={"name": "Remote", "provider": "openai_compatible", "model": "x"}
        ).json()
        d = client.post("/api/v1/benchmarks/reasoning/install").json()
        r = client.post(
            "/api/v1/experiments",
            json={"name": "Test", "agent_ids": [a["id"]], "dataset_id": d["id"]},
        )
        assert r.status_code == 403
