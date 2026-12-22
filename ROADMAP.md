# Roadmap

## Block 1 — Foundation
- [x] Separate API, provider, evaluation, persistence and UI modules
- [x] SQLAlchemy schema and Alembic initial migration
- [x] Local development and mock provider
- [x] Responsive workspace and design tokens

## Block 2 — Local evaluation
- [x] Ollama discovery and inference adapter
- [x] Configured OpenAI-compatible adapter with explicit run authorization
- [x] Agent registration, test, duplicate, editing, deletion and version history
- [x] Built-in reasoning, extraction, RAG reference, support, tool selection, planning, reliability and instruction-following tasks
- [x] JSON dataset upload and deterministic scoring
- [x] Persistent runs, live progress, cancellation and task traces
- [x] Comparison, JSON export and aggregate leaderboard
- [ ] Verify against a real installed Ollama model

## Block 3 — Developer tooling
- [x] Regression comparison on identical task sets
- [x] Python client and CLI
- [x] Backend tests, browser workflow and responsive screenshots
- [ ] Expand adapter, timeout, cancellation and migration test coverage
- [ ] Add full browser CI isolation and cross-browser coverage

## Block 4 — Advanced evaluation
- [ ] RAG faithfulness and citation metrics
- [ ] Tool-call and multi-step evaluation
- [ ] Prompt versions, repeated runs and uncertainty
- [ ] Agent Arena and human review
- [x] Optional provider adapters and token-based cost estimates

## Block 5 — Hosted readiness
- [ ] Authentication, ownership and authorization
- [ ] Hardened network policy, quotas and rate limits
- [ ] Durable multi-worker execution and operational telemetry
- [x] Local project landing page
- [ ] Hosted deployment review
