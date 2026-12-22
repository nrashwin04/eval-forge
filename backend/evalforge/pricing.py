def normalize_usage(usage: dict, input_rate: float | None, output_rate: float | None) -> dict:
    if usage.get("mock"):
        return {"mock": True}

    def count(*keys):
        for key in keys:
            value = usage.get(key)
            if isinstance(value, int) and not isinstance(value, bool) and value >= 0:
                return value
        return None

    incoming = count("input_tokens", "prompt_tokens")
    outgoing = count("output_tokens", "completion_tokens")
    cost = None
    if (
        incoming is not None
        and outgoing is not None
        and input_rate is not None
        and output_rate is not None
    ):
        cost = (incoming * input_rate + outgoing * output_rate) / 1_000_000
    return {"input_tokens": incoming, "output_tokens": outgoing, "estimated_cost_usd": cost}
