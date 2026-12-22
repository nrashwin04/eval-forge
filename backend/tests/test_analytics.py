from fastapi.testclient import TestClient

from evalforge import db
from evalforge.api import create_app
from evalforge.evaluation import evaluate
from evalforge.schemas import Task


def test_field_scoring_and_boolean_types():
    task = Task(input="x", expected='{"a":1,"b":true}', evaluator="json_fields")
    assert evaluate(task, '{"a":1,"b":1}') == 0.5
    assert evaluate(task, '{"a":1,"b":true,"extra":0}') == 2 / 3
    assert evaluate(task, "invalid") == 0


def test_analytics_filters(tmp_path):
    engine = db.make_engine(f"sqlite:///{tmp_path / 'filters.db'}")
    db.metadata.create_all(engine)
    with TestClient(create_app(engine, migrate=False)) as client:
        assert (
            client.get(
                "/api/v1/analytics/overview?from_date=2026-02-02&to_date=2026-01-01"
            ).status_code
            == 422
        )
        response = client.get("/api/v1/analytics/overview?agent_id=missing")
        assert response.status_code == 200 and response.json()["executions"] == 0
        assert client.get("/api/v1/analytics/trend?dataset_id=missing").json() == []
