import pytest

from evalforge.regression import compare
from evalforge.schemas import RegressionInput


def test_regression_detects_drop():
    request = RegressionInput(
        baseline_experiment_id="b",
        candidate_experiment_id="c",
        baseline_agent_id="a",
        candidate_agent_id="a",
        threshold=0.1,
    )
    exp = {"status": "completed", "snapshot": {"tasks": [{}, {}], "agents": [{"id": "a"}]}}
    before = [{"agent_id": "a", "task_index": str(i), "score": 1} for i in range(2)]
    after = [{"agent_id": "a", "task_index": str(i), "score": 0} for i in range(2)]
    result = compare(request, exp, exp, before, after)
    assert result["delta"] == -1
    assert not result["passed"]
    with pytest.raises(ValueError, match="incomplete"):
        compare(request, exp, exp, before, after[:1])
