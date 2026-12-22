from contextlib import asynccontextmanager

from alembic import command
from alembic.config import Config
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import config, db
from .engine import Runner
from .resources import Resources
from .routes import agents, analytics, catalog, experiments, system
from .security import RequestSizeLimit


def create_app(engine=None, migrate=True):
    engine = engine if engine is not None else db.make_engine()
    store = db.Store(engine)
    runner = Runner(store)
    resources = Resources(store)

    @asynccontextmanager
    async def lifespan(app):
        if migrate:
            cfg = Config(str(config.MIGRATIONS / "alembic.ini"))
            cfg.set_main_option("script_location", str(config.MIGRATIONS / "migrations"))
            with engine.begin() as connection:
                cfg.attributes["connection"] = connection
                command.upgrade(cfg, "head")
        for row in store.list(db.experiments):
            if row["status"] in ("queued", "running"):
                store.update(db.experiments, row["id"], status="interrupted")
        yield
        for id in list(runner.running):
            await runner.cancel(id)
        engine.dispose()

    app = FastAPI(title="EvalForge API", version="0.1.0", lifespan=lifespan)
    app.add_middleware(RequestSizeLimit)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Content-Type"],
    )

    @app.middleware("http")
    async def local_origin(request: Request, call_next):
        origin = request.headers.get("origin")
        if (
            request.method not in ("GET", "HEAD", "OPTIONS")
            and origin
            and origin not in ("http://localhost:3000", "http://127.0.0.1:3000")
        ):
            return JSONResponse({"detail": "Origin not allowed"}, status_code=403)
        return await call_next(request)

    for module in (system, agents, catalog, experiments, analytics):
        app.include_router(module.build_router(store, runner, resources))
    return app


app = create_app()
