# EvalForge

**Measure what matters. Build better AI agents.**

EvalForge is a local-first workspace for comparing model configurations on repeatable tasks. It records responses, scores, latency and usage, with an inspectable trace for each task.

## Features

- Ollama discovery and inference, plus optional OpenAI-compatible, Anthropic, Gemini, Hugging Face and custom HTTP adapters
- Deterministic exact, JSON and field scoring, eight task categories, and JSON uploads
- Multiple agent configurations in a single experiment, executed sequentially
- Live progress, cancellation, saved snapshots, result export and regression comparisons
- Responsive workspace, aggregate leaderboard, Python client and CLI

The mock adapter returns fixture answers. It is intended for tests and cannot measure model quality. Screenshots below use isolated mock runs.

![EvalForge workspace with mock test data](docs/screenshots/overview-1440.png)

## Local setup

Requirements are Python 3.11 or newer and Node.js 22 or newer. Ollama is optional for testing.

### Backend

From the repository root, enter the backend directory and create a virtual environment.

```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
.\.venv\Scripts\python.exe -m uvicorn evalforge.api:app --host 127.0.0.1 --port 8000
```

On macOS or Linux use `python3 -m venv .venv` and `.venv/bin/python` in place of the Windows commands. Startup applies migrations to the local SQLite database. Run the backend from the backend directory to keep the database location consistent.

### Frontend

In a second terminal, from the repository root

```powershell
cd frontend
npm ci
npm run dev
```

Open [the workspace](http://127.0.0.1:3000) or [the project page](http://127.0.0.1:3000/about). Interactive API documentation is at [the API reference](http://127.0.0.1:8000/docs).

### Run a benchmark

1. Start Ollama and pull a model you want to evaluate. The workspace discovers installed models.
2. Add an agent configuration for each model or prompt in Agents.
3. Install a benchmark in Benchmarks, or upload a JSON file in Datasets.
4. Select the agents and dataset in New experiment.
5. Inspect progress, responses and comparisons in Experiments. Export JSON from the result view.

A dataset file contains an array of tasks.

```json
[
  { "input": "What is 2 + 2? Reply with only the number.", "expected": "4", "evaluator": "exact" }
]
```

The evaluator defaults to exact. JSON tasks compare parsed JSON values. Matching is intentionally strict and does not establish factual correctness or semantic similarity.

### Configuration

Set environment variables before starting the backend. An example is in .env.example. To load it explicitly, use uvicorn's `--env-file ../.env` option after copying and editing the example.

| Variable | Default |
| --- | --- |
| EVALFORGE_DATABASE_URL | sqlite:///./evalforge.db |
| EVALFORGE_OLLAMA_URL | http://127.0.0.1:11434 |
| EVALFORGE_OPENAI_URL | Empty, disables compatible provider |
| EVALFORGE_OPENAI_KEY | Empty, server-side only |
| EVALFORGE_ANTHROPIC_KEY | Empty, enables Anthropic |
| EVALFORGE_GEMINI_KEY | Empty, enables Gemini |
| EVALFORGE_HF_KEY | Empty, enables Hugging Face |
| EVALFORGE_CUSTOM_URL | Empty, enables a trusted custom HTTP agent |
| EVALFORGE_CUSTOM_KEY | Optional bearer token for the custom agent |
| NEXT_PUBLIC_REPOSITORY_URL | Optional GitHub link on the project page |
| NEXT_PUBLIC_API_URL | http://127.0.0.1:8000/api/v1 |

The compatible URL should include the provider's API prefix, commonly /v1. Each experiment using a remote provider requires explicit authorization. Confirm pricing and data handling before enabling it. The frontend API URL is set at build time.

The custom HTTP agent receives a POST with model, input, system_prompt, temperature and max_tokens. It must return a JSON object with a text string and optional usage containing input_tokens and output_tokens. Configure its URL only on the server.

Set input and output prices on an agent in USD per million tokens to estimate costs. Estimates require both token counts and both rates. See [evaluation methodology](docs/EVALUATION.md).

## Docker

Copy .env.example to .env and set EVALFORGE_DB_PASSWORD to a random URL-safe local password. Then run `docker compose up --build` from the repository root. The compose setup starts PostgreSQL, the API and the frontend. Host ports bind to loopback. The default Ollama address inside the API container is host.docker.internal:11434. Linux hosts may require configuring Ollama to accept connections from the Docker bridge. Review the network exposure before changing its binding.

The database password is supplied through the local environment file. Data is retained in the named volume.

## Architecture

```mermaid
flowchart LR
  UI[Next.js] --> API[FastAPI]
  SDK[Python SDK] --> API
  API --> Runner[Runner]
  Runner --> Adapter[Provider adapter]
  Runner --> Score[Evaluator]
  API --> Store[SQLAlchemy]
  Runner --> Store
  Store --> DB[(SQLite or PostgreSQL)]
```

See [ARCHITECTURE.md](ARCHITECTURE.md), [DESIGN.md](DESIGN.md), [SKILLS.md](SKILLS.md), [ROADMAP.md](ROADMAP.md) and [SECURITY.md](SECURITY.md) for boundaries, reviews and limitations.

## Python client

From the root, install with `python -m pip install -e ./sdk`. The command `evalforge experiments` lists runs. Use `evalforge --help` for run, status, results, cancel and regression commands.

```python
from evalforge_client import Client

client = Client()
experiments = client.request("/experiments")
```

## Verification

Run `python -m pytest -q` and `python -m ruff check .` from the backend environment. From frontend run `npm run check`, `npm run lint`, `npm run unused` and `npm run build`.

The browser test requires the frontend on port 3000 and an isolated API on port 8001. Start the API from backend with EVALFORGE_DATABASE_URL set to a separate SQLite file. Set E2E_API_URL to http://127.0.0.1:8001 before running `npm run test:e2e` in frontend. Install Playwright Chromium with `npx playwright install chromium`, or set PLAYWRIGHT_BROWSER_CHANNEL to msedge for an installed Edge browser. Set AUDIT_DIR to a directory to capture viewport screenshots.

To run the opt-in real Ollama test, set EVALFORGE_TEST_OLLAMA_MODEL to an installed model identifier and run pytest from backend. Without it the test is skipped. The browser test uses mock inference.

## Limitations

This release is for trusted local use. Hosted authentication, ownership, distributed workers, semantic RAG judging, actual tool execution evaluation, Agent Arena and repeated-run uncertainty remain on the roadmap. Runs are sequential and interrupted on server restart. The API does not include a retry policy. Review SECURITY.md before changing network bindings.

## Project materials

See [verification report](docs/VERIFICATION.md), [engineering references](docs/REFERENCES.md) and [portfolio summary](docs/PORTFOLIO.md).

## License

Original code is MIT licensed. Third-party guidance retains its respective license.
