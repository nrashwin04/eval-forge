# EvalForge development guide

EvalForge is a local-first AI evaluation workspace. Keep providers, scoring, persistence, execution and the interface independently testable.

## Structure

- backend/evalforge/adapters.py and remote_adapters.py handle provider transport.
- backend/evalforge/routes separates API features.
- backend/evalforge/evaluation.py contains deterministic scoring.
- backend/evalforge/engine.py coordinates runs and cancellation.
- backend/evalforge/db.py owns persistence and migrations live in backend/migrations.
- backend/evalforge/api.py exposes versioned HTTP contracts.
- frontend/components contains independent feature views. frontend/lib owns API types and requests.
- sdk contains the dependency-free Python client and CLI.

## Conventions

Use typed Python and strict TypeScript. Prefer small modules and explicit contracts. Keep provider credentials on the server. Do not expose arbitrary URLs through agent configuration. Preserve experiment snapshots when configurations change. Never present mock output as model quality evidence.

## Checks

From backend, run `.venv/Scripts/python -m pytest -q`, `.venv/Scripts/python -m ruff check .` and `.venv/Scripts/python -m ruff format --check .` on Windows. Use the equivalent bin/python on Unix.

From frontend, run `npm run check`, `npm run build`, and the configured Biome and Knip checks. Browser tests require an isolated API and are described in README.md.

## Design and security

Follow DESIGN.md. Use compact, accessible controls, restrained lime accents and meaningful empty states. Do not add decorative charts or fabricated statistics. Review actual rendered screens when changing UI.

Local mode is single-user and binds to loopback by default. Hosted access requires authentication, authorization and deployment hardening before exposure. Review SECURITY.md before changing network access or provider configuration.

## Definition of done

Implement the complete path, add tests for changed behavior, run relevant checks, update ROADMAP.md and document any limitations. Never report a check as passed without running it. Review third-party instructions and scripts before use. Keep dependencies minimal and preserve their licenses.
