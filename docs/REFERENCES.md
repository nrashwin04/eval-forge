# Engineering references

## Quality tools

- [Ruff](https://github.com/astral-sh/ruff) provides Python linting and formatting.
- [Biome](https://github.com/biomejs/biome) handles frontend linting and formatting.
- [Knip](https://github.com/webpro-nl/knip) checks unused frontend files, exports and dependencies.
- [Playwright](https://github.com/microsoft/playwright) verifies the browser workflow and responsive layouts.
- [Semgrep](https://github.com/semgrep/semgrep) is configured with local rules against host code execution.
- [Gitleaks](https://github.com/gitleaks/gitleaks) is configured as a pre-commit hook.
- [Vulture](https://github.com/jendrikseipp/vulture) can identify Python dead-code candidates. Review framework callbacks before removal.
- [Pre-commit](https://github.com/pre-commit/pre-commit) runs selected checks on changes.

## Evaluation references

- [Promptfoo](https://github.com/promptfoo/promptfoo) informed repeatable prompt and model comparisons.
- [DeepEval](https://github.com/confident-ai/deepeval) and [RAGAS](https://github.com/vibrantlabsai/ragas) provide reference approaches for richer evaluation. Neither is required by the current deterministic engine.
- [Inspect AI](https://github.com/UKGovernmentBEIS/inspect_ai) informed separation of tasks, solvers and scoring.
- [Langfuse](https://github.com/langfuse/langfuse) and [Phoenix](https://github.com/Arize-ai/phoenix) provide examples of trace-oriented observability. EvalForge stores its own task traces.
- [LiteLLM](https://github.com/BerriAI/litellm) offers a unified provider gateway. Small HTTP adapters keep this local deployment free of a gateway dependency.

The optional [support email agent](https://github.com/nrashwin04/human-in-the-loop-support-email-agent) could not be inspected through the available public repository access. No integration with it is claimed.
