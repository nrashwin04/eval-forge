"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, percent, type Experiment } from "../lib/api";

type Report = {
  baseline_accuracy: number;
  candidate_accuracy: number;
  delta: number;
  threshold: number;
  passed: boolean;
};
export function RegressionView() {
  const exps = useQuery({
    queryKey: ["experiments"],
    queryFn: () => api<Experiment[]>("/experiments"),
  });
  const completed = (exps.data || []).filter((e) => e.status === "completed");
  const [baseline, setBaseline] = useState("");
  const [candidate, setCandidate] = useState("");
  const [baseAgent, setBaseAgent] = useState("");
  const [candidateAgent, setCandidateAgent] = useState("");
  const [threshold, setThreshold] = useState("0.05");
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  async function run(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setReport(null);
    try {
      setReport(
        await api<Report>("/regression/run", {
          baseline_experiment_id: baseline,
          candidate_experiment_id: candidate,
          baseline_agent_id: baseAgent,
          candidate_agent_id: candidateAgent,
          threshold: Number(threshold),
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Comparison failed.");
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">EVALFORGE / WORKSPACE</div>
          <h1>Regression tests</h1>
          <p>Compare accuracy on identical tasks across completed runs.</p>
        </div>
      </div>
      {exps.error && (
        <p className="error" role="alert">
          {exps.error.message}
        </p>
      )}
      {!completed.length ? (
        <div className="empty">Complete experiments before comparing results.</div>
      ) : (
        <form className="docs regression-form" onSubmit={run}>
          <label>
            Baseline experiment
            <select
              required
              value={baseline}
              onChange={(e) => {
                setBaseline(e.target.value);
                setBaseAgent("");
              }}
            >
              <option value="">Select experiment</option>
              {completed.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} · {e.created_at.slice(0, 10)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Baseline agent
            <select required value={baseAgent} onChange={(e) => setBaseAgent(e.target.value)}>
              <option value="">Select agent</option>
              {completed
                .find((e) => e.id === baseline)
                ?.snapshot.agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.config.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Candidate experiment
            <select
              required
              value={candidate}
              onChange={(e) => {
                setCandidate(e.target.value);
                setCandidateAgent("");
              }}
            >
              <option value="">Select experiment</option>
              {completed.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} · {e.created_at.slice(0, 10)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Candidate agent
            <select
              required
              value={candidateAgent}
              onChange={(e) => setCandidateAgent(e.target.value)}
            >
              <option value="">Select agent</option>
              {completed
                .find((e) => e.id === candidate)
                ?.snapshot.agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.config.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Allowed accuracy drop (0–1)
            <input
              type="number"
              min="0"
              max="1"
              step="0.01"
              required
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
          </label>
          <button type="submit" className="primary">
            Run comparison
          </button>
        </form>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {report && (
        <div className="setup-row regression-report" role="status">
          <strong>{report.passed ? "Passed" : "Regression detected"}</strong>
          <span>
            {percent(report.baseline_accuracy)} → {percent(report.candidate_accuracy)}
          </span>
        </div>
      )}
    </>
  );
}
