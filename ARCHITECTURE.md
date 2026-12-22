# Architecture

## Modules

```mermaid
flowchart LR
  UI[Next.js workspace] --> API[FastAPI contracts]
  CLI[Python SDK and CLI] --> API
  API --> Runner[Experiment runner]
  API --> Store[SQLAlchemy store]
  Runner --> Adapter[Provider adapters]
  Runner --> Score[Deterministic evaluators]
  Runner --> Store
  Adapter --> Ollama[Ollama]
  Adapter --> Compatible[Configured OpenAI-compatible endpoint]
  Adapter --> Mock[Fixture oracle]
  Store --> DB[(SQLite or PostgreSQL)]
```

Feature routers handle agents, catalog, experiments, analytics and system status. The API validates requests with Pydantic. The runner owns the lifecycle of local background tasks. Adapters own HTTP transport and never receive credentials from the browser. The store persists configurations, datasets, experiment snapshots and per-task results. Alembic applies schema changes at startup.

## Execution

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant Runner
  participant Store
  participant Provider
  UI->>API: Launch with agents and dataset
  API->>Store: Save immutable snapshot
  API->>Runner: Schedule task
  Runner->>Provider: Complete task
  Provider-->>Runner: Response and usage
  Runner->>Runner: Score response
  Runner->>Store: Save result
  UI->>API: Subscribe to progress events
  API-->>UI: Status and completed count
```

Runs execute sequentially in one API process. Cancellation interrupts the current request and retains completed results. On restart, unfinished runs become interrupted. Multiple API workers are unsupported because the runner is process-local.

## Storage

```mermaid
erDiagram
  EXPERIMENTS ||--o{ RESULTS : contains
  AGENTS ||..o{ EXPERIMENTS : snapshot
  DATASETS ||..o{ EXPERIMENTS : snapshot
  EXPERIMENTS {
    string id PK
    string status
    json snapshot
  }
  RESULTS {
    string id PK
    string experiment_id
    string agent_id
    string task_index
    float score
  }
``

Agent and dataset snapshots preserve the exact configuration and tasks used in a run. Snapshot references intentionally survive agent deletion. Results have an experiment index. The initial schema is local single-user storage.

## API

All routes use /api/v1. OpenAPI and interactive documentation are served at /docs.

| Resource | Operations |
| --- | --- |
| health, providers | GET |
| agents | GET, POST, PUT /{id}, DELETE /{id}, POST /{id}/test, GET /{id}/versions |
| datasets | GET, POST |
| benchmarks | GET, POST /{key}/install |
| experiments | GET, POST, GET /{id}, POST /{id}/cancel |
| experiments/{id} | GET /results, GET /events |
| analytics | GET /overview, GET /trend, optional from_date, to_date, agent_id and dataset_id |
| regression | POST /run |

Regression compares selected agents from completed runs with identical ordered tasks. Errors count as zero. A drop greater than the supplied threshold fails the comparison.

## Boundaries

The mock adapter returns expected fixture answers and is only for testing. Real responses come from Ollama or configured OpenAI-compatible, Anthropic, Gemini, Hugging Face and custom HTTP adapters. No distributed queue, hosted authentication or external judge is included in this release.
