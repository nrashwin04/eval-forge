"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import {
  api,
  type Agent,
  type Dataset,
  type Experiment,
  type Providers,
  type Provider,
} from "../lib/api";

export type CreateKind = "agent" | "dataset" | "experiment";
export function CreateDialog({
  kind,
  agent,
  onClose,
  onExperiment,
}: {
  kind: CreateKind;
  agent?: Agent;
  onClose: () => void;
  onExperiment: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cache = useQueryClient();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [provider, setProvider] = useState<Provider>(agent?.config.provider || "ollama");
  const agents = useQuery({
    queryKey: ["agents"],
    queryFn: () => api<Agent[]>("/agents"),
    enabled: kind === "experiment",
  });
  const datasets = useQuery({
    queryKey: ["datasets"],
    queryFn: () => api<Dataset[]>("/datasets"),
    enabled: kind === "experiment",
  });
  const providers = useQuery({
    queryKey: ["providers"],
    queryFn: () => api<Providers>("/providers"),
    enabled: kind === "agent",
  });
  useEffect(() => {
    ref.current?.showModal();
    ref.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      const name = String(data.get("name") || "").trim();
      if (kind === "agent") {
        await api(
          agent ? `/agents/${agent.id}` : "/agents",
          {
            name,
            provider,
            model: String(data.get("model")),
            system_prompt: String(data.get("system_prompt") || ""),
            temperature: Number(data.get("temperature")),
            max_tokens: Number(data.get("max_tokens")),
            timeout: Number(data.get("timeout")),
            input_cost_per_million: data.get("input_rate") ? Number(data.get("input_rate")) : null,
            output_cost_per_million: data.get("output_rate")
              ? Number(data.get("output_rate"))
              : null,
          },
          agent ? "PUT" : "POST",
        );
      } else if (kind === "dataset") {
        const file = data.get("file");
        if (!(file instanceof File) || !file.size) throw new Error("Choose a JSON file.");
        if (file.size > 5_000_000) throw new Error("File must be smaller than 5 MB.");
        const parsed = JSON.parse(await file.text());
        const tasks = Array.isArray(parsed) ? parsed : parsed.tasks;
        if (!Array.isArray(tasks)) throw new Error("JSON must contain a tasks array.");
        await api("/datasets", { name, tasks });
      } else {
        const ids = data.getAll("agent_ids").map(String);
        if (!ids.length) throw new Error("Select at least one agent.");
        const experiment = await api<Experiment>("/experiments", {
          name,
          agent_ids: ids,
          dataset_id: String(data.get("dataset_id")),
          allow_remote: data.get("allow_remote") === "on",
        });
        await cache.invalidateQueries();
        onExperiment(experiment.id);
        return;
      }
      await cache.invalidateQueries();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog ref={ref} className="modal" onCancel={onClose}>
      <form onSubmit={submit}>
        <div className="modal-heading">
          <h2>{agent ? "Edit agent" : `New ${kind}`}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <label>
          Name
          <input
            name="name"
            defaultValue={agent?.config.name}
            required
            maxLength={120}
            placeholder={kind === "experiment" ? "Reasoning comparison" : "Name"}
          />
        </label>
        {kind === "agent" && (
          <>
            <label>
              Provider
              <select value={provider} onChange={(e) => setProvider(e.target.value as Provider)}>
                <option value="ollama">Ollama</option>
                <option value="mock">Mock · test only</option>
                <option value="openai_compatible">OpenAI-compatible</option>
                <option value="anthropic">Anthropic</option>
                <option value="gemini">Google Gemini</option>
                <option value="huggingface">Hugging Face</option>
                <option value="custom_http">Custom HTTP agent</option>
              </select>
            </label>
            <label>
              Model identifier
              <input
                name="model"
                defaultValue={agent?.config.model}
                required
                list="models"
                placeholder="Select or enter a model"
              />
              <datalist id="models">
                {providers.data?.ollama.models.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </label>
            <label>
              System prompt
              <textarea name="system_prompt" defaultValue={agent?.config.system_prompt} rows={3} />
            </label>
            <div className="form-grid">
              <label>
                Temperature
                <input
                  name="temperature"
                  type="number"
                  min="0"
                  max="2"
                  step="0.1"
                  defaultValue={agent?.config.temperature ?? 0}
                  required
                />
              </label>
              <label>
                Max tokens
                <input
                  name="max_tokens"
                  type="number"
                  min="1"
                  max="8192"
                  defaultValue={agent?.config.max_tokens ?? 512}
                  required
                />
              </label>
              <label>
                Timeout (s)
                <input
                  name="timeout"
                  type="number"
                  min="1"
                  max="600"
                  defaultValue={agent?.config.timeout ?? 60}
                  required
                />
              </label>
            </div>
            <div className="form-grid">
              <label>
                Input USD / 1M tokens
                <input
                  name="input_rate"
                  defaultValue={agent?.config.input_cost_per_million ?? undefined}
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Optional"
                />
              </label>
              <label>
                Output USD / 1M tokens
                <input
                  name="output_rate"
                  defaultValue={agent?.config.output_cost_per_million ?? undefined}
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Optional"
                />
              </label>
            </div>
          </>
        )}
        {kind === "dataset" && (
          <>
            <label>
              JSON dataset
              <input name="file" type="file" accept=".json,application/json" required />
            </label>
            <p className="muted small">
              Upload an array of tasks with input, expected and optional evaluator (exact, json or
              json_fields).
            </p>
          </>
        )}
        {kind === "experiment" && (
          <>
            <label>
              Dataset
              <select name="dataset_id" required defaultValue="">
                <option value="" disabled>
                  Select a dataset
                </option>
                {datasets.data?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} · {d.tasks.length} tasks
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>Agents</legend>
              {agents.data?.length ? (
                agents.data.map((a) => (
                  <label className="check" key={a.id}>
                    <input name="agent_ids" type="checkbox" value={a.id} />
                    {a.config.name}
                    <span className="muted">{a.config.provider}</span>
                  </label>
                ))
              ) : (
                <p className="muted">Create an agent first.</p>
              )}
            </fieldset>
            <label className="check">
              <input type="checkbox" name="allow_remote" />
              Authorize requests to configured remote providers for this experiment
            </label>
          </>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="modal-footer">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={busy}>
            {busy
              ? "Working…"
              : agent
                ? "Save agent"
                : kind === "experiment"
                  ? "Launch experiment"
                  : `Create ${kind}`}
          </button>
        </div>
      </form>
    </dialog>
  );
}
