import Link from "next/link";

export default function AboutPage() {
  const repository = process.env.NEXT_PUBLIC_REPOSITORY_URL;
  return (
    <main className="landing">
      <header className="landing-nav">
        <Link href="/" className="landing-brand">
          <span className="brand-mark">F</span> EvalForge
        </Link>
        <div className="actions">
          <Link className="secondary" href="/docs">
            Documentation
          </Link>
          {repository && (
            <a className="secondary" href={repository} rel="noreferrer">
              GitHub
            </a>
          )}
          <Link className="primary" href="/">
            Launch demo
          </Link>
        </div>
      </header>
      <section className="landing-intro">
        <div className="eyebrow">LOCAL AI EVALUATION</div>
        <h1>
          Measure what matters.
          <br />
          Build better AI agents.
        </h1>
        <p>
          Compare model configurations on repeatable tasks, inspect responses and track changes in
          accuracy, latency and cost.
        </p>
        <Link className="primary" href="/">
          Open workspace
        </Link>
      </section>
      <figure className="landing-preview">
        <img
          src="/overview-preview.png"
          alt="EvalForge overview showing an isolated mock benchmark run"
        />
        <figcaption>
          Actual workspace using an isolated mock test run. Mock scores do not measure model
          quality.
        </figcaption>
      </figure>
      <section className="landing-details">
        <div>
          <h2>Repeatable comparisons</h2>
          <p>Run local Ollama models or configured providers against the same task set.</p>
        </div>
        <div>
          <h2>Inspectable results</h2>
          <p>Review task responses, errors and usage. Export snapshots for later analysis.</p>
        </div>
        <div>
          <h2>Modular architecture</h2>
          <p>
            The Next.js workspace and Python client use a versioned FastAPI service backed by
            SQLAlchemy.
          </p>
        </div>
      </section>
    </main>
  );
}
