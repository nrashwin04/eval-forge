"use client";
import { useQueries, useQuery } from "@tanstack/react-query";
import { api, percent, type Experiment, type Result } from "../lib/api";
import { Heading, State } from "./view-ui";

export function Leaderboard() {
  const exps = useQuery({
    queryKey: ["experiments"],
    queryFn: () => api<Experiment[]>("/experiments"),
  });
  const completed = (exps.data || []).filter((e) => e.status === "completed");
  const results = useQueries({
    queries: completed.map((e) => ({
      queryKey: ["results", e.id],
      queryFn: () => api<Result[]>(`/experiments/${e.id}/results`),
    })),
  });
  const entries = new Map<
    string,
    { name: string; provider: string; score: number; count: number; errors: number }
  >();
  completed.forEach((e, i) => {
    (results[i]?.data || []).forEach((r) => {
      const agent = e.snapshot.agents.find((a) => a.id === r.agent_id);
      if (!agent) return;
      const key = JSON.stringify(agent.config);
      const v = entries.get(key) || {
        name: agent.config.name,
        provider: agent.config.provider,
        score: 0,
        count: 0,
        errors: 0,
      };
      v.score += r.score || 0;
      v.count++;
      if (r.error) v.errors++;
      entries.set(key, v);
    });
  });
  const rows = [...entries]
    .map(([key, value]) => ({ key, ...value }))
    .sort((a, b) => b.score / b.count - a.score / a.count);
  return (
    <>
      <Heading
        title="Leaderboard"
        subtitle="Aggregate task accuracy across completed runs. Errors count as zero."
      />
      {rows.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Agent</th>
                <th>Provider</th>
                <th>Accuracy</th>
                <th>Tasks</th>
                <th>Errors</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.key}>
                  <td className="mono">{i + 1}</td>
                  <td>{r.name}</td>
                  <td>{r.provider}</td>
                  <td className="mono">{percent(r.score / r.count)}</td>
                  <td>{r.count}</td>
                  <td>{r.errors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <State
          loading={exps.isLoading || results.some((r) => r.isLoading)}
          error={exps.error || results.find((r) => r.error)?.error}
          empty="Complete an experiment to populate the leaderboard."
        />
      )}
    </>
  );
}
