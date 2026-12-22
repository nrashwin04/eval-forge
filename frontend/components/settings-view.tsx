"use client";
import { useQuery } from "@tanstack/react-query";
import { api, type Providers } from "../lib/api";
import { Heading, State, Status } from "./view-ui";

export function SettingsView() {
  const p = useQuery({
    queryKey: ["providers"],
    queryFn: () => api<Providers>("/providers"),
    refetchInterval: 15000,
  });
  return (
    <>
      <Heading
        title="Settings"
        subtitle="Local provider connections and workspace configuration."
      />
      {p.error && <State error={p.error} />}
      <div className="setup-row">
        <div>
          <strong>Ollama</strong>
          <p>
            {p.data?.ollama.connected
              ? `${p.data.ollama.models.length} models discovered`
              : "Start Ollama on the configured local address."}
          </p>
        </div>
        <Status value={p.data?.ollama.connected ? "passed" : "offline"} />
      </div>
      <div className="setup-row">
        <div>
          <strong>OpenAI-compatible endpoint</strong>
          <p>Configure EVALFORGE_OPENAI_URL and EVALFORGE_OPENAI_KEY on the backend.</p>
        </div>
        <Status value={p.data?.openai_compatible.configured ? "passed" : "offline"} />
      </div>
      {[
        ["Anthropic", "anthropic", "EVALFORGE_ANTHROPIC_KEY"],
        ["Google Gemini", "gemini", "EVALFORGE_GEMINI_KEY"],
        ["Hugging Face", "huggingface", "EVALFORGE_HF_KEY"],
        ["Custom HTTP agent", "custom_http", "EVALFORGE_CUSTOM_URL"],
      ].map(([label, key, variable]) => (
        <div className="setup-row" key={key}>
          <div>
            <strong>{label}</strong>
            <p>Configure {variable} on the backend.</p>
          </div>
          <Status value={p.data?.remote?.[key] ? "passed" : "offline"} />
        </div>
      ))}
      <div className="setup-row">
        <div>
          <strong>Mock adapter</strong>
          <p>Returns fixture answers for testing only.</p>
        </div>
        <Status value="passed" />
      </div>
    </>
  );
}

export function Docs() {
  return (
    <>
      <Heading title="Documentation" subtitle="A guide to the local evaluation workflow." />
      <div className="docs">
        <p>
          <a href="/about">About EvalForge</a>
        </p>
        <h2>Run a benchmark</h2>
        <ol>
          <li>Start Ollama and install a model, or create a mock agent for a test run.</li>
          <li>Register one or more agents in Agents.</li>
          <li>Install a built-in benchmark or upload a JSON dataset.</li>
          <li>Launch an experiment and select its agents and dataset.</li>
          <li>Inspect task traces and export the result as JSON.</li>
        </ol>
        <h2>Scoring</h2>
        <p>
          Exact matching trims whitespace and ignores case. JSON matching compares parsed values.
          Provider errors are recorded separately. Mock results use expected answers and cannot
          measure model quality.
        </p>
        <h2>Dataset format</h2>
        <pre>{'[{ "input": "What is 2 + 2?", "expected": "4", "evaluator": "exact" }]'}</pre>
        <h2>API reference</h2>
        <p>
          Interactive API documentation is available at{" "}
          <a href="http://127.0.0.1:8000/docs" target="_blank" rel="noreferrer">
            localhost:8000/docs
          </a>
          .
        </p>
      </div>
    </>
  );
}
