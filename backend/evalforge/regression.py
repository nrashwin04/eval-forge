from .schemas import RegressionInput


def compare(
    request: RegressionInput,
    baseline: dict,
    candidate: dict,
    baseline_results: list[dict],
    candidate_results: list[dict],
) -> dict:
    if baseline["status"] != "completed" or candidate["status"] != "completed":
        raise ValueError("Both experiments must be completed")
    if baseline["snapshot"]["tasks"] != candidate["snapshot"]["tasks"]:
        raise ValueError("Experiments must use identical tasks in the same order")

    def accuracy(experiment, rows, agent_id):
        if agent_id not in {a["id"] for a in experiment["snapshot"]["agents"]}:
            raise ValueError("Agent is not part of the experiment")
        selected = [r for r in rows if r["agent_id"] == agent_id]
        count = len(experiment["snapshot"]["tasks"])
        if len(selected) != count or len({r["task_index"] for r in selected}) != count:
            raise ValueError("Experiment has incomplete task results")
        return sum(r["score"] or 0 for r in selected) / count

    before = accuracy(baseline, baseline_results, request.baseline_agent_id)
    after = accuracy(candidate, candidate_results, request.candidate_agent_id)
    delta = after - before
    return {
        "baseline_accuracy": before,
        "candidate_accuracy": after,
        "delta": delta,
        "threshold": request.threshold,
        "passed": delta >= -request.threshold - 1e-9,
    }
