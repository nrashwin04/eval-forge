export type Provider =
  "mock" | "ollama" | "openai_compatible" | "anthropic" | "gemini" | "huggingface" | "custom_http";
type AgentConfig = {
  name: string;
  provider: Provider;
  model: string;
  system_prompt: string;
  temperature: number;
  max_tokens: number;
  timeout: number;
  input_cost_per_million?: number | null;
  output_cost_per_million?: number | null;
};
export type Agent = { id: string; created_at: string; config: AgentConfig };
type Task = { input: string; expected: string; evaluator: "exact" | "json" | "json_fields" };
export type Dataset = { id: string; name: string; created_at: string; tasks: Task[] };
export type Experiment = {
  id: string;
  name: string;
  status: string;
  created_at: string;
  snapshot: { agents: Agent[]; dataset: Dataset; tasks: Task[] };
};
export type Result = {
  id: string;
  experiment_id: string;
  agent_id: string;
  task_index: string;
  response: string | null;
  score: number | null;
  latency_ms: number;
  error: string | null;
  usage: Record<string, unknown>;
};
export type Overview = {
  mock_runs: number;
  tokens: number | null;
  estimated_cost_usd: number | null;
  costed_executions: number;
  experiments: number;
  agents: number;
  datasets: number;
  executions: number;
  accuracy: number | null;
  failures: number;
  latency_ms: number | null;
};
export type Providers = {
  ollama: { connected: boolean; models: string[] };
  openai_compatible: { configured: boolean };
  mock: boolean;
  remote: Record<string, boolean>;
};
export type Benchmark = { key: string; tasks: Task[] };
const base = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";
export async function api<T>(path: string, body?: unknown, method?: string): Promise<T> {
  const r = await fetch(base + path, {
    method: method || (body === undefined ? "GET" : "POST"),
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) {
    const detail = await r.json().catch(() => null);
    throw new Error(
      typeof detail?.detail === "string" ? detail.detail : `Request failed (${r.status})`,
    );
  }
  return r.status === 204 ? (undefined as T) : (r.json() as Promise<T>);
}
export function eventUrl(id: string) {
  return `${base}/experiments/${id}/events`;
}
export function percent(n: number | null) {
  return n === null ? "—" : `${(n * 100).toFixed(1)}%`;
}
