import re
from urllib.parse import quote

import httpx

from . import config
from .adapters import Reply
from .schemas import AgentInput, Task

REMOTE_PROVIDERS = {"openai_compatible", "anthropic", "gemini", "huggingface", "custom_http"}


def configured(provider: str) -> bool:
    return bool(
        {
            "openai_compatible": config.OPENAI_URL,
            "anthropic": config.ANTHROPIC_KEY,
            "gemini": config.GEMINI_KEY,
            "huggingface": config.HF_KEY,
            "custom_http": config.CUSTOM_URL,
        }.get(provider)
    )


class RemoteAdapter:
    def __init__(self, transport=None):
        self.transport = transport

    async def complete(self, agent: AgentInput, task: Task) -> Reply:
        if not configured(agent.provider):
            raise ValueError("Provider is not configured")
        async with httpx.AsyncClient(
            timeout=agent.timeout, follow_redirects=False, trust_env=False, transport=self.transport
        ) as client:
            if agent.provider == "anthropic":
                body = {
                    "model": agent.model,
                    "max_tokens": agent.max_tokens,
                    "temperature": agent.temperature,
                    "messages": [{"role": "user", "content": task.input}],
                }
                if agent.system_prompt:
                    body["system"] = agent.system_prompt
                r = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    json=body,
                    headers={"x-api-key": config.ANTHROPIC_KEY, "anthropic-version": "2023-06-01"},
                )
                r.raise_for_status()
                data = r.json()
                text = "".join(b["text"] for b in data["content"] if b["type"] == "text")
                return Reply(text, data.get("usage") or {})
            if agent.provider == "gemini":
                if not re.fullmatch(r"[A-Za-z0-9_.-]+", agent.model) or ".." in agent.model:
                    raise ValueError("Invalid Gemini model identifier")
                body = {
                    "contents": [{"role": "user", "parts": [{"text": task.input}]}],
                    "generationConfig": {
                        "temperature": agent.temperature,
                        "maxOutputTokens": agent.max_tokens,
                    },
                }
                if agent.system_prompt:
                    body["systemInstruction"] = {"parts": [{"text": agent.system_prompt}]}
                url = (
                    "https://generativelanguage.googleapis.com/v1beta/models/"
                    + quote(agent.model, safe="")
                    + ":generateContent"
                )
                r = await client.post(url, json=body, headers={"x-goog-api-key": config.GEMINI_KEY})
                r.raise_for_status()
                data = r.json()
                text = "".join(p.get("text", "") for p in data["candidates"][0]["content"]["parts"])
                usage = data.get("usageMetadata") or {}
                return Reply(
                    text,
                    {
                        "input_tokens": usage.get("promptTokenCount"),
                        "output_tokens": usage.get("candidatesTokenCount"),
                    },
                )
            if agent.provider == "huggingface":
                messages = [{"role": "user", "content": task.input}]
                if agent.system_prompt:
                    messages.insert(0, {"role": "system", "content": agent.system_prompt})
                r = await client.post(
                    "https://router.huggingface.co/v1/chat/completions",
                    headers={"Authorization": "Bearer " + config.HF_KEY},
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
            if agent.provider == "custom_http":
                headers = (
                    {"Authorization": "Bearer " + config.CUSTOM_KEY} if config.CUSTOM_KEY else {}
                )
                r = await client.post(
                    config.CUSTOM_URL,
                    headers=headers,
                    json={
                        "model": agent.model,
                        "input": task.input,
                        "system_prompt": agent.system_prompt,
                        "temperature": agent.temperature,
                        "max_tokens": agent.max_tokens,
                    },
                )
                r.raise_for_status()
                data = r.json()
                if not isinstance(data["text"], str):
                    raise ValueError("Invalid custom response")
                return Reply(data["text"], data.get("usage") or {})
            raise ValueError("Unknown provider")
