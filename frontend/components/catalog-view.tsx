"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Agent, type Dataset, type Benchmark } from "../lib/api";
import { AgentHistory } from "./agent-history";
import { Heading, State, Add, type ViewProps } from "./view-ui";

export function CatalogView({ section, onCreate, onEdit }: ViewProps) {
  const [historyId, setHistoryId] = useState<string | null>(null);
  const cache = useQueryClient();
  const agents = useQuery({
    queryKey: ["agents"],
    queryFn: () => api<Agent[]>("/agents"),
    enabled: section === "agents",
  });
  const datasets = useQuery({
    queryKey: ["datasets"],
    queryFn: () => api<Dataset[]>("/datasets"),
    enabled: section === "datasets",
  });
  const benchmarks = useQuery({
    queryKey: ["benchmarks"],
    queryFn: () => api<Benchmark[]>("/benchmarks"),
    enabled: section === "benchmarks",
  });
  const [message, setMessage] = useState("");
  async function action(path: string, body?: unknown, method?: string) {
    try {
      const r = await api<Record<string, unknown>>(path, body, method);
      setMessage(r?.connected === false ? `Connection failed: ${r.error}` : "Action completed.");
      await cache.invalidateQueries();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Action failed.");
    }
  }
  if (section === "agents")
    return (
      <>
        <Heading
          title="Agents"
          subtitle="Model configurations available for experiments."
          action={<Add onClick={() => onCreate("agent")}>Add agent</Add>}
        />
        {historyId && <AgentHistory id={historyId} onClose={() => setHistoryId(null)} />}
        {message && (
          <p role="status" className="notice">
            {message}
          </p>
        )}
        {agents.data?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Provider</th>
                  <th>Model</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {agents.data.map((a) => (
                  <tr key={a.id}>
                    <td>{a.config.name}</td>
                    <td>{a.config.provider}</td>
                    <td className="mono">{a.config.model}</td>
                    <td>
                      <div className="actions">
                        <button type="button" className="secondary" onClick={() => onEdit(a)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => setHistoryId(a.id)}
                        >
                          History
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => action(`/agents/${a.id}/test`, {})}
                        >
                          Test
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() =>
                            action("/agents", { ...a.config, name: `${a.config.name} copy` })
                          }
                        >
                          Duplicate
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            if (
                              window.confirm(
                                "Delete this agent configuration? Past experiments retain their snapshot.",
                              )
                            )
                              void action(`/agents/${a.id}`, undefined, "DELETE");
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <State
            loading={agents.isLoading}
            error={agents.error}
            empty="No agent configurations yet."
          />
        )}
      </>
    );
  if (section === "datasets")
    return (
      <>
        <Heading
          title="Datasets"
          subtitle="Versioned task sets used in saved experiment snapshots."
          action={<Add onClick={() => onCreate("dataset")}>Upload dataset</Add>}
        />
        {datasets.data?.length ? (
          datasets.data.map((d) => (
            <details className="trace" key={d.id}>
              <summary>
                <strong>{d.name}</strong>
                <span className="muted mono">{d.tasks.length} tasks</span>
              </summary>
              <div className="trace-body">
                {d.tasks.map((t, i) => (
                  <div key={i}>
                    <span>
                      Task {i + 1} · {t.evaluator}
                    </span>
                    <pre>{t.input}</pre>
                    <span>Expected</span>
                    <pre>{t.expected}</pre>
                  </div>
                ))}
              </div>
            </details>
          ))
        ) : (
          <State
            loading={datasets.isLoading}
            error={datasets.error}
            empty="No datasets yet. Install a benchmark or upload JSON."
          />
        )}
      </>
    );
  return (
    <>
      <Heading
        title="Benchmarks"
        subtitle="Built-in tasks that can be installed into your datasets."
      />
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {benchmarks.data?.length ? (
        benchmarks.data.map((b) => (
          <div className="setup-row" key={b.key}>
            <div>
              <strong>{b.key}</strong>
              <p>{b.tasks.length} deterministic tasks</p>
            </div>
            <Add onClick={() => void action(`/benchmarks/${b.key}/install`, {})}>
              Install dataset
            </Add>
          </div>
        ))
      ) : (
        <State
          loading={benchmarks.isLoading}
          error={benchmarks.error}
          empty="No benchmarks available."
        />
      )}
    </>
  );
}
