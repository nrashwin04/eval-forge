from fastapi import APIRouter, HTTPException

from .. import db
from ..adapters import adapter_for
from ..engine import now, uid
from ..remote_adapters import REMOTE_PROVIDERS
from ..schemas import AgentInput, Task


def build_router(store, runner, resources):
    router = APIRouter()
    require = resources.require

    @router.get("/api/v1/agents")
    def list_agents():
        return store.list(db.agents)

    @router.post("/api/v1/agents", status_code=201)
    def create_agent(body: AgentInput):
        row = dict(id=uid(), created_at=now(), config=body.model_dump())
        store.save_agent(row, uid(), now(), create=True)
        return row

    @router.put("/api/v1/agents/{id}")
    def update_agent(id: str, body: AgentInput):
        require(db.agents, id)
        store.save_agent({"id": id, "config": body.model_dump()}, uid(), now())
        return require(db.agents, id)

    @router.get("/api/v1/agents/{id}/versions")
    def agent_history(id: str):
        require(db.agents, id)
        return store.versions(id)

    @router.delete("/api/v1/agents/{id}", status_code=204)
    def delete_agent(id: str):
        require(db.agents, id)
        store.delete(db.agents, id)

    @router.post("/api/v1/agents/{id}/test")
    async def test_agent(id: str):

        agent = AgentInput.model_validate(require(db.agents, id)["config"])
        if agent.provider in REMOTE_PROVIDERS:
            raise HTTPException(403, "Paid inference requires an authorized experiment")
        try:
            reply = await adapter_for(agent.provider).complete(
                agent, Task(input="Reply OK", expected="OK")
            )
            return {"connected": True, "mock": agent.provider == "mock", "response": reply.text}
        except Exception as exc:
            return {"connected": False, "error": type(exc).__name__}

    return router
