import asyncio
import json

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from .. import db
from ..engine import now, uid
from ..remote_adapters import REMOTE_PROVIDERS, configured
from ..schemas import ExperimentInput


def build_router(store, runner, resources):
    router = APIRouter()
    require = resources.require
    result_rows = resources.result_rows

    @router.get("/api/v1/experiments")
    def list_experiments():
        return sorted(store.list(db.experiments), key=lambda r: r["created_at"], reverse=True)

    @router.post("/api/v1/experiments", status_code=201)
    async def create_experiment(body: ExperimentInput):
        if len(set(body.agent_ids)) != len(body.agent_ids):
            raise HTTPException(422, "Agent IDs must be unique")
        agents = [require(db.agents, id) for id in body.agent_ids]
        remote = [
            a["config"]["provider"] for a in agents if a["config"]["provider"] in REMOTE_PROVIDERS
        ]
        if remote and not body.allow_remote:
            raise HTTPException(403, "Explicit authorization required for remote inference")
        if any(not configured(provider) for provider in remote):
            raise HTTPException(422, "A selected remote provider is not configured")
        dataset = require(db.datasets, body.dataset_id)
        row = dict(
            id=uid(),
            created_at=now(),
            name=body.name,
            status="queued",
            snapshot={"agents": agents, "dataset": dataset, "tasks": dataset["tasks"]},
        )
        store.insert(db.experiments, row)
        runner.start(row)
        return row

    @router.get("/api/v1/experiments/{id}")
    def experiment(id: str):
        return require(db.experiments, id)

    @router.post("/api/v1/experiments/{id}/cancel")
    async def cancel(id: str):
        row = require(db.experiments, id)
        if row["status"] not in ("queued", "running"):
            raise HTTPException(409, "Experiment is already finished")
        await runner.cancel(id)
        return require(db.experiments, id)

    @router.get("/api/v1/experiments/{id}/results")
    def results(id: str):
        require(db.experiments, id)
        return result_rows(id)

    @router.get("/api/v1/experiments/{id}/events")
    async def events(id: str):
        require(db.experiments, id)

        async def stream():
            previous = None
            while True:
                row = require(db.experiments, id)
                state = {"status": row["status"], "completed": len(result_rows(id))}
                if state != previous:
                    yield "data: " + json.dumps(state) + "\n\n"
                    previous = state
                if state["status"] not in ("queued", "running"):
                    break
                await asyncio.sleep(0.5)

        return StreamingResponse(
            stream(), media_type="text/event-stream", headers={"Cache-Control": "no-cache"}
        )

    return router
