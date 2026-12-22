import json

from .schemas import Task


def same_value(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same_value(a[k], b[k]) for k in a)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(same_value(x, y) for x, y in zip(a, b))
    return a == b


def evaluate(task: Task, response: str) -> float:
    if task.evaluator in ("json", "json_fields"):
        try:
            actual, expected = json.loads(response), json.loads(task.expected)
            if task.evaluator == "json_fields":
                if not isinstance(actual, dict) or not isinstance(expected, dict):
                    return 0.0
                keys = actual.keys() | expected.keys()
                return (
                    sum(
                        k in actual and k in expected and same_value(actual[k], expected[k])
                        for k in keys
                    )
                    / len(keys)
                    if keys
                    else 1.0
                )
            return float(same_value(actual, expected))
        except (ValueError, TypeError):
            return 0.0
    return float(response.strip().casefold() == task.expected.strip().casefold())
