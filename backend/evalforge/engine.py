import asyncio
from datetime import datetime, timezone
from time import perf_counter
from uuid import uuid4

from . import db
from .adapters import adapter_for
from .evaluation import evaluate
from .pricing import normalize_usage
from .schemas import AgentInput, Task


def uid():
    return str(uuid4())


def now():
    return datetime.now(timezone.utc).isoformat()


class Runner:
    def __init__(self, store: db.Store):
        self.store = store
        self.running: dict[str, asyncio.Task] = {}

    def start(self, experiment):
        id = experiment["id"]
        task = asyncio.create_task(self.run(experiment))
        self.running[id] = task
        task.add_done_callback(lambda _: self.running.pop(id, None))

    async def run(self, experiment):
        id = experiment["id"]
        self.store.update(db.experiments, id, status="running")
        try:
            snap = experiment["snapshot"]
            for entry in snap["agents"]:
                agent = AgentInput.model_validate(entry["config"])
                adapter = adapter_for(agent.provider)
                for index, raw in enumerate(snap["tasks"]):
                    task = Task.model_validate(raw)
                    start = perf_counter()
                    response, score, error, usage = None, None, None, {}
                    try:
                        reply = await asyncio.wait_for(adapter.complete(agent, task), agent.timeout)
                        response = reply.text
                        usage = normalize_usage(
                            reply.usage, agent.input_cost_per_million, agent.output_cost_per_million
                        )
                        score = evaluate(task, response)
                    except (Exception, asyncio.TimeoutError) as exc:
                        # Provider bodies and URLs can contain secrets. Persist only the error type.
                        error = type(exc).__name__
                    self.store.insert(
                        db.results,
                        dict(
                            id=uid(),
                            experiment_id=id,
                            agent_id=entry["id"],
                            task_index=str(index),
                            response=response,
                            score=score,
                            latency_ms=(perf_counter() - start) * 1000,
                            error=error,
                            usage=usage,
                        ),
                    )
            self.store.update(db.experiments, id, status="completed")
        except asyncio.CancelledError:
            self.store.update(db.experiments, id, status="cancelled")
            raise
        except Exception:
            self.store.update(db.experiments, id, status="failed")
            raise

    async def cancel(self, id):
        task = self.running.get(id)
        if task:
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
            self.store.update(db.experiments, id, status="cancelled")
