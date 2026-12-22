from datetime import date

from fastapi import HTTPException

from . import db


def filtered_runs(
    store, start: date | None, end: date | None, agent_id: str | None, dataset_id: str | None
):
    if start and end and start > end:
        raise HTTPException(422, "Start date must be before end date")
    experiments = []
    for exp in store.list(db.experiments):
        day = date.fromisoformat(exp["created_at"][:10])
        snapshot = exp["snapshot"]
        if start and day < start or end and day > end:
            continue
        if agent_id and not any(a["id"] == agent_id for a in snapshot["agents"]):
            continue
        if dataset_id and snapshot["dataset"]["id"] != dataset_id:
            continue
        experiments.append(exp)
    ids = {e["id"] for e in experiments}
    rows = [
        r
        for r in store.list(db.results)
        if r["experiment_id"] in ids and (not agent_id or r["agent_id"] == agent_id)
    ]
    return experiments, rows
