"use client";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download } from "lucide-react";
import { api, eventUrl, percent, type Experiment, type Result } from "../lib/api";
import { Heading, State, Add, Status, type ViewProps } from "./view-ui";

export function ExperimentTable({
  rows,
  onSelect,
}: {
  rows: Experiment[];
  onSelect?: (id: string) => void;
}) {
  return (
    <div className="table-wrap experiment-table">
      <table>
        <thead>
          <tr>
            <th>Experiment</th>
            <th>Dataset</th>
            <th>Agents</th>
            <th>Status</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id}>
              <td>
                {onSelect ? (
                  <button type="button" className="text-button" onClick={() => onSelect(e.id)}>
                    {e.name}
                  </button>
                ) : (
                  <a href={`/experiments?selected=${e.id}`}>{e.name}</a>
                )}
              </td>
              <td>{e.snapshot.dataset.name}</td>
              <td className="mono">{e.snapshot.agents.length}</td>
              <td>
                <Status value={e.status} />
              </td>
              <td className="mono muted">{new Date(e.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ExperimentsView({
  traces,
  onCreate,
}: {
  traces: boolean;
  onCreate: ViewProps["onCreate"];
}) {
  const list = useQuery({
    queryKey: ["experiments"],
    queryFn: () => api<Experiment[]>("/experiments"),
    refetchInterval: 5000,
  });
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setSelected(new URLSearchParams(window.location.search).get("selected"));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  function select(id: string | null) {
    setSelected(id);
    window.history.replaceState(
      null,
      "",
      `/${traces ? "traces" : "experiments"}${id ? `?selected=${id}` : ""}`,
    );
  }
  if (selected)
    return <ExperimentDetail id={selected} onBack={() => select(null)} traces={traces} />;
  return (
    <>
      <Heading
        title={traces ? "Execution traces" : "Experiments"}
        subtitle={
          traces
            ? "Inspect individual task responses and failures."
            : "Run and inspect reproducible model comparisons."
        }
        action={!traces && <Add onClick={() => onCreate("experiment")}>New experiment</Add>}
      />
      {list.data?.length ? (
        <ExperimentTable rows={list.data} onSelect={select} />
      ) : (
        <State loading={list.isLoading} error={list.error} empty="No experiments recorded." />
      )}
    </>
  );
}

function ExperimentDetail({
  id,
  onBack,
  traces,
}: {
  id: string;
  onBack: () => void;
  traces: boolean;
}) {
  const cache = useQueryClient();
  const exp = useQuery({
    queryKey: ["experiment", id],
    queryFn: () => api<Experiment>(`/experiments/${id}`),
  });
  const results = useQuery({
    queryKey: ["results", id],
    queryFn: () => api<Result[]>(`/experiments/${id}/results`),
  });
  const [error, setError] = useState("");
  const active = exp.data?.status === "queued" || exp.data?.status === "running";
  useEffect(() => {
    if (!active) return;
    const stream = new EventSource(eventUrl(id));
    stream.onmessage = () => {
      void cache.invalidateQueries({ queryKey: ["experiment", id] });
      void cache.invalidateQueries({ queryKey: ["results", id] });
    };
    return () => stream.close();
  }, [active, id, cache]);
  async function cancel() {
    try {
      await api(`/experiments/${id}/cancel`, {});
      await cache.invalidateQueries();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cancellation failed");
    }
  }
  function exportResults() {
    const blob = new Blob(
      [JSON.stringify({ experiment: exp.data, results: results.data }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `evalforge-${id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  if (!exp.data) return <State loading={exp.isLoading} error={exp.error} />;
  const e = exp.data;
  const rows = results.data || [];
  return (
    <>
      <button type="button" className="back" onClick={onBack}>
        <ArrowLeft size={15} /> Back to {traces ? "traces" : "experiments"}
      </button>
      <Heading
        title={e.name}
        subtitle={`${e.snapshot.dataset.name} · ${e.snapshot.agents.length} agents`}
        action={
          <div className="actions">
            <button type="button" className="secondary" onClick={exportResults}>
              <Download size={15} /> Export JSON
            </button>
            {active && (
              <button type="button" className="secondary" onClick={cancel}>
                Cancel run
              </button>
            )}
          </div>
        }
      />
      <div className="progress-line">
        <Status value={e.status} />
        <span className="mono">
          {rows.length} / {e.snapshot.tasks.length * e.snapshot.agents.length} tasks
        </span>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="section-title">
        <h2>Agent comparison</h2>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Agent</th>
              <th>Accuracy</th>
              <th>Mean latency</th>
              <th>Errors</th>
            </tr>
          </thead>
          <tbody>
            {e.snapshot.agents.map((a) => {
              const r = rows.filter((x) => x.agent_id === a.id);
              const scored = r.filter((x) => x.score !== null);
              return (
                <tr key={a.id}>
                  <td>
                    {a.config.name} <span className="muted mono">{a.config.provider}</span>
                  </td>
                  <td className="mono">
                    {percent(
                      scored.length
                        ? scored.reduce((s, x) => s + (x.score || 0), 0) / scored.length
                        : null,
                    )}
                  </td>
                  <td className="mono">
                    {r.length
                      ? `${Math.round(r.reduce((s, x) => s + x.latency_ms, 0) / r.length)} ms`
                      : "—"}
                  </td>
                  <td className="mono">{r.filter((x) => x.error).length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="section-title">
        <h2>Task traces</h2>
      </div>
      {rows.length ? (
        rows.map((r) => (
          <details className="trace" key={r.id}>
            <summary>
              <span className="mono">#{Number(r.task_index) + 1}</span>
              <strong>{e.snapshot.agents.find((a) => a.id === r.agent_id)?.config.name}</strong>
              <span className="muted mono">{Math.round(r.latency_ms)} ms</span>
              <Status value={r.error ? "failed" : r.score === 1 ? "passed" : "failed"} />
            </summary>
            <div className="trace-body">
              <span>Input</span>
              <pre>{e.snapshot.tasks[Number(r.task_index)]?.input}</pre>
              <span>Expected</span>
              <pre>{e.snapshot.tasks[Number(r.task_index)]?.expected}</pre>
              <span>Response</span>
              <pre>{r.error || r.response || "—"}</pre>
            </div>
          </details>
        ))
      ) : (
        <State empty="No task results yet." />
      )}
    </>
  );
}
