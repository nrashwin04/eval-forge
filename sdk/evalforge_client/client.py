import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


class APIError(RuntimeError):
    pass


class Client:
    def __init__(self, base_url="http://127.0.0.1:8000/api/v1", timeout=30):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def request(self, path, data=None, method=None):
        payload = json.dumps(data).encode() if data is not None else None
        request = Request(
            self.base_url + path,
            data=payload,
            method=method,
            headers={"Content-Type": "application/json"} if payload is not None else {},
        )
        try:
            with urlopen(request, timeout=self.timeout) as response:
                body = response.read()
                return json.loads(body) if body else None
        except HTTPError as exc:
            raise APIError(f"API returned HTTP {exc.code}") from exc
        except URLError as exc:
            raise APIError("Could not connect to EvalForge") from exc

    def run(self, name, agent_ids, dataset_id, allow_remote=False):
        return self.request(
            "/experiments",
            {
                "name": name,
                "agent_ids": agent_ids,
                "dataset_id": dataset_id,
                "allow_remote": allow_remote,
            },
        )

    def results(self, experiment_id):
        return self.request("/experiments/" + experiment_id + "/results")

    def regression(self, **params):
        return self.request("/regression/run", params)
