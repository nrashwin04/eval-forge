import httpx
from fastapi import APIRouter

from .. import config
from ..remote_adapters import REMOTE_PROVIDERS, configured


def build_router(store, runner, resources):
    router = APIRouter()

    @router.get("/api/v1/health")
    def health():
        return {"status": "ok", "mode": "local"}

    @router.get("/api/v1/providers")
    async def providers():

        try:
            async with httpx.AsyncClient(timeout=3, trust_env=False) as client:
                response = await client.get(config.OLLAMA_URL + "/api/tags")
                response.raise_for_status()
                models = [m["name"] for m in response.json().get("models", [])]
            return {
                "ollama": {"connected": True, "models": models},
                "openai_compatible": {"configured": bool(config.OPENAI_URL)},
                "mock": True,
                "remote": {p: configured(p) for p in REMOTE_PROVIDERS},
            }
        except (httpx.HTTPError, ValueError, KeyError):
            return {
                "ollama": {"connected": False, "models": []},
                "openai_compatible": {"configured": bool(config.OPENAI_URL)},
                "mock": True,
                "remote": {p: configured(p) for p in REMOTE_PROVIDERS},
            }

    return router
