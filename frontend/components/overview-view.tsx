"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { api, percent, type Experiment, type Overview, type Agent, type Dataset } from "../lib/api";
import { Heading, State, Add, type ViewProps } from "./view-ui";
import { ExperimentTable } from "./experiments-view";
type TrendPoint = { label: string; accuracy: number };

export function OverviewView({ onCreate }: { onCreate: ViewProps["onCreate"] }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [agent, setAgent] = useState("");
  const [dataset, setDataset] = useState("");
  const agents = useQuery({ queryKey: ["agents"], queryFn: () => api<Agent[]>("/agents") });
  const datasets = useQuery({ queryKey: ["datasets"], queryFn: () => api<Dataset[]>("/datasets") });
  const params = new URLSearchParams();
  if (from) params.set("from_date", from);
  if (to) params.set("to_date", to);
  if (agent) params.set("agent_id", agent);
  if (dataset) params.set("dataset_id", dataset);
  const suffix = params.size ? `?${params.toString()}` : "";
  const stats = useQuery({
    queryKey: ["overview", suffix],
    queryFn: () => api<Overview>(`/analytics/overview${suffix}`),
    refetchInterval: 10000,
  });
  const experiments = useQuery({
    queryKey: ["experiments"],
    queryFn: () => api<Experiment[]>("/experiments"),
    refetchInterval: 10000,
  });
  const trend = useQuery({
    queryKey: ["trend", suffix],
    queryFn: () => api<TrendPoint[]>(`/analytics/trend${suffix}`),
    refetchInterval: 10000,
  });
  const visible = (experiments.data || []).filter(
    (e) =>
      (!from || e.created_at.slice(0, 10) >= from) &&
      (!to || e.created_at.slice(0, 10) <= to) &&
      (!agent || e.snapshot.agents.some((a) => a.id === agent)) &&
      (!dataset || e.snapshot.dataset.id === dataset),
  );
  const d = stats.data;
  const metrics = [
    ["Experiments", d?.experiments ?? "—"],
    ["Agents", d?.agents ?? "—"],
    ["Task executions", d?.executions ?? "—"],
    ["Accuracy", percent(d?.accuracy ?? null)],
    ["Tokens", d?.tokens == null ? "—" : d.tokens.toLocaleString()],
    ["Est. cost", d?.estimated_cost_usd == null ? "—" : `$${d.estimated_cost_usd.toFixed(4)}`],
    ["Mean latency", d?.latency_ms == null ? "—" : `${Math.round(d.latency_ms)} ms`],
  ];
  return (
    <>
      <Heading title="Overview" subtitle="Evaluation activity across your local workspace." />
      <fieldset className="analytics-filters" aria-label="Filter analytics">
        <label>
          From
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          To
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label>
          Agent
          <select value={agent} onChange={(e) => setAgent(e.target.value)}>
            <option value="">All agents</option>
            {agents.data?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.config.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Dataset
          <select value={dataset} onChange={(e) => setDataset(e.target.value)}>
            <option value="">All datasets</option>
            {datasets.data?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        {(from || to || agent || dataset) && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setFrom("");
              setTo("");
              setAgent("");
              setDataset("");
            }}
          >
            Clear filters
          </button>
        )}
      </fieldset>
      {stats.error && <State error={stats.error} />}
      {!!d?.mock_runs && (
        <p className="notice">
          Includes mock runs. Mock scores use expected answers and do not measure model quality.
        </p>
      )}
      <div className="metrics">
        {metrics.map(([name, value]) => (
          <div className="metric" key={name}>
            <span>{name}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      {d?.estimated_cost_usd != null && d.costed_executions < d.executions && (
        <p className="notice">
          Cost estimate covers {d.costed_executions} of {d.executions} executions.
        </p>
      )}
      <div className="section-title">
        <h2>Accuracy over time</h2>
        <span className="muted mono">Completed runs</span>
      </div>
      {trend.data?.length ? (
        <div className="chart">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trend.data} margin={{ top: 12, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#a1a1aa" fontSize={11} />
              <YAxis domain={[0, 100]} stroke="#a1a1aa" fontSize={11} unit="%" />
              <Tooltip contentStyle={{ background: "#1c1c1c", border: "1px solid #333" }} />
              <Line
                isAnimationActive={false}
                type="linear"
                dataKey="accuracy"
                stroke="#d4ff00"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <State
          loading={trend.isLoading}
          error={trend.error}
          empty="Accuracy will appear after a completed experiment."
        />
      )}
      <div className="section-title">
        <h2>Recent experiments</h2>
        <span className="muted mono">{visible.length} total</span>
      </div>
      {visible.length ? (
        <ExperimentTable rows={visible.slice(0, 8)} />
      ) : (
        <State
          loading={experiments.isLoading}
          error={experiments.error}
          empty="No experiments yet. Register an agent and install a benchmark to begin."
        />
      )}
      {(!d || d.agents === 0 || d.datasets === 0) && (
        <>
          <div className="section-title">
            <h2>Workspace setup</h2>
          </div>
          <div className="setup-row">
            <div>
              <strong>Agent configurations</strong>
              <p>Connect a local model or add a test agent.</p>
            </div>
            <Add onClick={() => onCreate("agent")}>Add agent</Add>
          </div>
          <div className="setup-row">
            <div>
              <strong>Custom datasets</strong>
              <p>Upload tasks with expected answers for repeatable scoring.</p>
            </div>
            <Add onClick={() => onCreate("dataset")}>Upload dataset</Add>
          </div>
        </>
      )}
    </>
  );
}
