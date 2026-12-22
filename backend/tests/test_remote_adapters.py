import asyncio
import json

import httpx
import pytest
from fastapi.testclient import TestClient

from evalforge import config, db
from evalforge.api import create_app
from evalforge.remote_adapters import RemoteAdapter
from evalforge.schemas import AgentInput, Task


@pytest.mark.parametrize(
    "provider, response",
    [
        (
            "anthropic",
            {
                "content": [{"type": "text", "text": "answer"}],
                "usage": {"input_tokens": 2, "output_tokens": 1},
            },
        ),
        (
            "gemini",
            {
                "candidates": [{"content": {"parts": [{"text": "answer"}]}}],
                "usageMetadata": {"promptTokenCount": 2, "candidatesTokenCount": 1},
            },
        ),
        (
            "huggingface",
            {
                "choices": [{"message": {"content": "answer"}}],
                "usage": {"prompt_tokens": 2, "completion_tokens": 1},
            },
        ),
        ("custom_http", {"text": "answer", "usage": {"input_tokens": 2, "output_tokens": 1}}),
    ],
)
def test_remote_adapter_requests(monkeypatch, provider, response):
    for key in ("ANTHROPIC_KEY", "GEMINI_KEY", "HF_KEY", "CUSTOM_KEY"):
        monkeypatch.setattr(config, key, "test-key")
    monkeypatch.setattr(config, "CUSTOM_URL", "http://127.0.0.1:9000/agent")

    def handle(request):
        assert request.method == "POST"
        assert "private expected" not in request.content.decode()
        assert "question" in request.content.decode()
        json.loads(request.content)
        return httpx.Response(200, json=response)

    agent = AgentInput(name="Test", provider=provider, model="model-1", system_prompt="system")
    result = asyncio.run(
        RemoteAdapter(httpx.MockTransport(handle)).complete(
            agent, Task(input="question", expected="private expected")
        )
    )
    assert result.text == "answer"


@pytest.mark.parametrize("provider", ["anthropic", "gemini", "huggingface", "custom_http"])
def test_remote_requires_authorization(tmp_path, provider):
    engine = db.make_engine(f"sqlite:///{tmp_path / 'remote.db'}")
    db.metadata.create_all(engine)
    with TestClient(create_app(engine, migrate=False)) as client:
        agent = client.post(
            "/api/v1/agents", json={"name": "Remote", "provider": provider, "model": "x"}
        ).json()
        dataset = client.post("/api/v1/benchmarks/reasoning/install").json()
        result = client.post(
            "/api/v1/experiments",
            json={"name": "Test", "agent_ids": [agent["id"]], "dataset_id": dataset["id"]},
        )
        assert result.status_code == 403
        assert client.post(f"/api/v1/agents/{agent['id']}/test").status_code == 403
