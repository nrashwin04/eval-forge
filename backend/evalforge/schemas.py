import json
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Provider = Literal[
    "mock", "ollama", "openai_compatible", "anthropic", "gemini", "huggingface", "custom_http"
]
Evaluator = Literal["exact", "json", "json_fields"]


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class AgentInput(StrictModel):
    name: str = Field(min_length=1, max_length=120)
    provider: Provider
    model: str = Field(min_length=1, max_length=200)
    system_prompt: str = Field(default="", max_length=16000)
    temperature: float = Field(default=0, ge=0, le=2)
    max_tokens: int = Field(default=512, ge=1, le=8192)
    timeout: float = Field(default=60, ge=1, le=600)
    input_cost_per_million: float | None = Field(default=None, ge=0)
    output_cost_per_million: float | None = Field(default=None, ge=0)


class Task(StrictModel):
    input: str = Field(min_length=1, max_length=64000)
    expected: str = Field(max_length=64000)
    evaluator: Evaluator = "exact"

    @model_validator(mode="after")
    def validate_expected(self):
        if self.evaluator in ("json", "json_fields"):
            try:
                value = json.loads(self.expected)
            except ValueError as exc:
                raise ValueError("Expected answer must be valid JSON") from exc
            if self.evaluator == "json_fields" and not isinstance(value, dict):
                raise ValueError("json_fields requires an expected JSON object")
        return self


class DatasetInput(StrictModel):
    name: str = Field(min_length=1, max_length=120)
    tasks: list[Task] = Field(min_length=1, max_length=500)


class ExperimentInput(StrictModel):
    name: str = Field(min_length=1, max_length=120)
    agent_ids: list[str] = Field(min_length=1, max_length=10)
    dataset_id: str
    allow_remote: bool = False


class RegressionInput(StrictModel):
    baseline_experiment_id: str
    candidate_experiment_id: str
    baseline_agent_id: str
    candidate_agent_id: str
    threshold: float = Field(default=0.05, ge=0, le=1)
