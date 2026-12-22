# Evaluation methodology

## Task scoring

Each task has an input, an expected answer and an evaluator.

- Exact scoring returns 1 when trimmed, case-folded responses match and 0 otherwise.
- JSON scoring parses both values and compares their structures. Invalid JSON scores 0.
- JSON field scoring measures the fraction of matching top-level keys over the union of expected and returned keys. Nested values must match in full.
- Provider errors have no task score and count as zero in aggregate accuracy.

Accuracy is the sum of task scores divided by the number of executions. Mean latency is the arithmetic mean of elapsed request and scoring time in milliseconds. Latency includes transport overhead. A completed experiment can contain failed tasks.

## Usage and cost

Providers may return input and output token counts. Unknown values remain unknown. Set both input and output prices in USD per million tokens on an agent configuration to calculate an estimate.

Estimated cost = (input tokens × input rate + output tokens × output rate) / 1,000,000.

Only executions with both counts and both rates contribute to the cost total. The estimate excludes provider discounts, taxes, caching and other charges. It is not a billing statement. Mock responses have no usage or cost estimate.

## Comparisons and regression

Experiments retain the agent configuration and ordered task set used at launch. Regression compares selected agents from completed runs with identical task definitions in the same order. The comparison passes when candidate accuracy is at least baseline accuracy minus the allowed drop.

The leaderboard pools task scores by complete agent configuration across completed runs. Differences in task mix can affect rank. Use regression on identical tasks for a controlled comparison.

## Reproducibility and limits

Keep the exported experiment JSON, dataset, model identifier, configuration and provider version. Temperature zero does not guarantee deterministic model output. Provider versions can change and locally named models can be replaced.

The mock adapter returns the expected answer directly for workflow tests. Mock accuracy is not evidence of model performance. Exact matching is sensitive to wording and does not assess semantic quality. JSON matching does not assess external factual correctness. Judge-based scoring and uncertainty estimation are future work.

## Built-in task sets

RAG reference tasks compare answer and citation fields against supplied references. They do not measure semantic entailment or external factual truth. Tool-selection tasks score predicted tool names and arguments without executing tools. Planning tasks score requested sequences. Instruction-following examples use harmless synthetic text.
