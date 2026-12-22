from evalforge.pricing import normalize_usage


def test_cost_estimate():
    usage = normalize_usage({"prompt_tokens": 1000, "completion_tokens": 500}, 2, 4)
    assert usage["estimated_cost_usd"] == 0.004
    assert normalize_usage({"prompt_tokens": 1000}, 2, 4)["estimated_cost_usd"] is None
    assert normalize_usage({"mock": True}, 2, 4) == {"mock": True}
