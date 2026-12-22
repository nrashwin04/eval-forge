from datetime import date

from fastapi import APIRouter, HTTPException

from .. import db
from ..analytics import filtered_runs
from ..regression import compare
from ..schemas import RegressionInput


def build_router(store, runner, resources):
    router = APIRouter()
    require = resources.require
    result_rows = resources.result_rows

    @router.get("/api/v1/analytics/overview")
    def overview(
        from_date: date | None = None,
        to_date: date | None = None,
        agent_id: str | None = None,
        dataset_id: str | None = None,
    ):
        exps, rows = filtered_runs(store, from_date, to_date, agent_id, dataset_id)
        scored = [r["score"] or 0 for r in rows]
        tokens = [r["usage"].get(k) for r in rows for k in ("input_tokens", "output_tokens")]
        known_tokens = [n for n in tokens if isinstance(n, int)]
        costs = [r["usage"].get("estimated_cost_usd") for r in rows]
        known_costs = [n for n in costs if isinstance(n, (int, float))]
        return {
            "mock_runs": sum(
                any(a["config"]["provider"] == "mock" for a in e["snapshot"]["agents"])
                for e in exps
            ),
            "experiments": len(exps),
            "agents": len(store.list(db.agents)),
            "datasets": len(store.list(db.datasets)),
            "executions": len(rows),
            "tokens": sum(known_tokens) if known_tokens else None,
            "estimated_cost_usd": sum(known_costs) if known_costs else None,
            "costed_executions": len(known_costs),
            "accuracy": sum(scored) / len(scored) if scored else None,
            "failures": sum(r["error"] is not None for r in rows),
            "latency_ms": sum(r["latency_ms"] for r in rows) / len(rows) if rows else None,
        }

    @router.get("/api/v1/analytics/trend")
    def trend(
        from_date: date | None = None,
        to_date: date | None = None,
        agent_id: str | None = None,
        dataset_id: str | None = None,
    ):
        exps, rows = filtered_runs(store, from_date, to_date, agent_id, dataset_id)
        points = []
        for exp in sorted(exps, key=lambda x: x["created_at"]):
            if exp["status"] != "completed":
                continue
            tasks = [r for r in rows if r["experiment_id"] == exp["id"]]
            if not tasks:
                continue
            mock = any(
                a["config"]["provider"] == "mock" and (not agent_id or a["id"] == agent_id)
                for a in exp["snapshot"]["agents"]
            )
            points.append(
                {
                    "label": exp["created_at"][:10] + (" · mock" if mock else ""),
                    "accuracy": round(100 * sum(r["score"] or 0 for r in tasks) / len(tasks), 2),
                }
            )
        return points

    @router.post("/api/v1/regression/run")
    def regression(body: RegressionInput):
        baseline = require(db.experiments, body.baseline_experiment_id)
        candidate = require(db.experiments, body.candidate_experiment_id)
        try:
            return compare(
                body, baseline, candidate, result_rows(baseline["id"]), result_rows(candidate["id"])
            )
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc

    return router
