from fastapi import APIRouter, HTTPException

from .. import db
from ..benchmarks import BENCHMARKS
from ..engine import now, uid
from ..schemas import DatasetInput


def build_router(store, runner, resources):
    router = APIRouter()

    @router.get("/api/v1/benchmarks")
    def benchmarks():
        return [{"key": key, "tasks": tasks} for key, tasks in BENCHMARKS.items()]

    @router.post("/api/v1/benchmarks/{key}/install", status_code=201)
    def install_benchmark(key: str):
        if key not in BENCHMARKS:
            raise HTTPException(404, "Unknown benchmark")
        row = dict(id=uid(), created_at=now(), name=key.title(), tasks=BENCHMARKS[key])
        store.insert(db.datasets, row)
        return row

    @router.get("/api/v1/datasets")
    def list_datasets():
        return store.list(db.datasets)

    @router.post("/api/v1/datasets", status_code=201)
    def create_dataset(body: DatasetInput):
        row = dict(id=uid(), created_at=now(), **body.model_dump())
        store.insert(db.datasets, row)
        return row

    return router
