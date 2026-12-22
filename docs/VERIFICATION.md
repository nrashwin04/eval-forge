# Verification report

## Checks

- Backend pytest covers deterministic scoring, mock execution, remote authorization, request limits, pricing, regression and migration of agent history.
- The real Ollama integration test is opt-in through EVALFORGE_TEST_OLLAMA_MODEL. It was skipped in this environment because no local model was configured.
- Ruff checks and formatting were run.
- Frontend TypeScript, Biome lint and Knip checks were run.
- The Next.js production build succeeded.
- A Playwright workflow used Microsoft Edge and an isolated API database. It created and edited a mock agent, checked history, uploaded a dataset, installed a benchmark, launched a run, opened a trace and ran a regression comparison.

## Visual review

Screenshots are in docs/screenshots at 1440 × 900, 1280 × 800, 768 × 1024 and 390 × 844. They contain explicitly labeled mock test data.

The review identified the need to label mock scores and simplify narrow tables. The interface now shows a mock-data notice, hides secondary table columns on narrow screens and adapts the metric grid. Keyboard focus is visible and dialogs use native modal behavior.

## Security and limitations

The API binds to loopback for local startup. Provider endpoints are configured server-side, redirects are disabled, request bodies are limited and paid-compatible inference requires explicit authorization. The installer flagged two design guidance packages and they were removed. See SKILLS.md.

Hosted authentication and authorization, rate limits, durable job queues and production security review remain unfinished. Optional provider request shapes were tested with HTTP fixtures. No hosted provider was called. Docker and PostgreSQL deployment were configured but could not be verified in this environment. Semgrep and Gitleaks are configured for CI or pre-commit and were not run locally. No paid inference was run.
