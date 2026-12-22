from dataclasses import dataclass
from typing import Protocol

import httpx

from . import config
from .schemas import AgentInput, Task


@dataclass
class Reply:
    text: str
    usage: dict


class Adapter(Protocol):
    async def complete(self, agent: AgentInput, task: Task) -> Reply: ...


class MockAdapter:
    async def complete(self, agent: AgentInput, task: Task) -> Reply:
        # An oracle for test fixtures only. Never used to measure model quality.
        return Reply(task.expected, {"mock": True})


class HttpAdapter:
    async def complete(self, agent: AgentInput, task: Task) -> Reply:
        messages = [{"role": "user", "content": task.input}]
        if agent.system_prompt:
            messages.insert(0, {"role": "system", "content": agent.system_prompt})
        async with httpx.AsyncClient(
            timeout=agent.timeout, follow_redirects=False, trust_env=False
        ) as client:
            if agent.provider == "ollama":
                r = await client.post(
                    config.OLLAMA_URL + "/api/chat",
                    json={
                        "model": agent.model,
                        "messages": messages,
                        "stream": False,
                        "options": {
                            "temperature": agent.temperature,
                            "num_predict": agent.max_tokens,
                        },
                    },
                )
                r.raise_for_status()
                data = r.json()
                return Reply(
                    data["message"]["content"],
                    {
                        "input_tokens": data.get("prompt_eval_count"),
                        "output_tokens": data.get("eval_count"),
                    },
                )
            if not config.OPENAI_URL:
                raise ValueError("OpenAI-compatible endpoint is not configured")
            headers = {"Authorization": "Bearer " + config.OPENAI_KEY} if config.OPENAI_KEY else {}
            r = await client.post(
                config.OPENAI_URL + "/chat/completions",
                headers=headers,
                json={
                    "model": agent.model,
                    "messages": messages,
                    "temperature": agent.temperature,
                    "max_tokens": agent.max_tokens,
                },
            )
            r.raise_for_status()
            data = r.json()
            return Reply(data["choices"][0]["message"]["content"], data.get("usage") or {})


def adapter_for(provider: str) -> Adapter:
    from .remote_adapters import REMOTE_PROVIDERS, RemoteAdapter

    if provider in REMOTE_PROVIDERS - {"openai_compatible"}:
        return RemoteAdapter()
    return MockAdapter() if provider == "mock" else HttpAdapter()
