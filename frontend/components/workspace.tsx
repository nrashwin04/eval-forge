"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BookOpen,
  Boxes,
  ChevronDown,
  CircleGauge,
  Database,
  FlaskConical,
  ListFilter,
  Menu,
  PanelLeftClose,
  Search,
  Settings,
  Trophy,
  X,
  Bot,
  Plus,
} from "lucide-react";
import { api, type Agent, type Experiment, type Providers } from "../lib/api";
import { sections } from "../lib/navigation";
import { WorkspaceView } from "./views";
import { CreateDialog, type CreateKind } from "./create-dialog";

const icons: Record<string, typeof Activity> = {
  overview: CircleGauge,
  experiments: FlaskConical,
  benchmarks: Boxes,
  agents: Bot,
  traces: Activity,
  regression: FlaskConical,
  leaderboard: Trophy,
  datasets: Database,
  settings: Settings,
  docs: BookOpen,
};
export function Workspace({ section }: { section: string }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [editing, setEditing] = useState<Agent | null>(null);
  const [create, setCreate] = useState<CreateKind | null>(null);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");

  const providers = useQuery({
    queryKey: ["providers"],
    queryFn: () => api<Providers>("/providers"),
  });
  const experiments = useQuery({
    queryKey: ["experiments"],
    queryFn: () => api<Experiment[]>("/experiments"),
    enabled: search,
  });
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
      if (e.key === "Escape") {
        setSearch(false);
        setMobile(false);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (search) document.getElementById("experiment-search")?.focus();
  }, [search]);
  const label = sections.find((s) => s.key === section)?.label || "Overview";
  return (
    <div className={`workspace${collapsed ? " compact" : ""}`}>
      {mobile && (
        <button
          type="button"
          className="scrim"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar${mobile ? " mobile-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            F
          </span>
          <span className="brand-name">EvalForge</span>
          <button
            type="button"
            className="icon-button collapse"
            aria-label="Toggle sidebar"
            onClick={() => setCollapsed((v) => !v)}
          >
            <PanelLeftClose size={16} />
          </button>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {sections.map((s, i) => {
            const Icon = icons[s.key];
            return (
              <div key={s.key}>
                {i === 8 && <div className="nav-divider" />}
                <Link
                  title={s.label}
                  className={`nav-link${section === s.key ? " active" : ""}`}
                  href={s.key === "overview" ? "/" : `/${s.key}`}
                  onClick={() => setMobile(false)}
                  aria-current={section === s.key ? "page" : undefined}
                >
                  <Icon size={17} />
                  <span>{s.label}</span>
                </Link>
              </div>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <span className="status-dot" /> <span>Local workspace</span>
          <ChevronDown size={14} />
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div className="crumb">
            <button
              type="button"
              className="icon-button menu-toggle"
              onClick={() => setMobile(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <span className="muted">Workspace</span>
            <span className="slash">/</span>
            <strong>{label}</strong>
          </div>
          <div className="top-actions">
            <button
              type="button"
              className="search-button"
              onClick={() => {
                setQuery("");
                setSearch(true);
              }}
            >
              <Search size={15} />
              <span>Search experiments</span>
              <kbd>⌘ K</kbd>
            </button>
            <span className="connection">
              <span className={`status-dot ${providers.data?.ollama.connected ? "" : "offline"}`} />
              {providers.data?.ollama.connected ? "Ollama connected" : "Ollama offline"}
            </span>
            <button type="button" className="primary" onClick={() => setCreate("experiment")}>
              <Plus size={16} />
              <span>New experiment</span>
            </button>
          </div>
        </header>
        <main className="content">
          <WorkspaceView
            section={section}
            onCreate={(kind) => {
              setEditing(null);
              setCreate(kind);
            }}
            onEdit={(agent) => {
              setEditing(agent);
              setCreate("agent");
            }}
          />
        </main>
      </div>
      {create && (
        <CreateDialog
          kind={create}
          agent={editing || undefined}
          onClose={() => {
            setCreate(null);
            setEditing(null);
          }}
          onExperiment={(id) => {
            setCreate(null);
            window.location.assign(`/experiments?selected=${id}`);
          }}
        />
      )}
      {search && (
        <div className="overlay">
          <button
            type="button"
            className="search-backdrop"
            aria-label="Close search"
            onClick={() => setSearch(false)}
          />
          <div
            className="search-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Search experiments"
          >
            <div className="search-input">
              <Search size={18} />
              <input
                id="experiment-search"
                placeholder="Search experiments…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                type="button"
                className="icon-button"
                onClick={() => setSearch(false)}
                aria-label="Close search"
              >
                <X size={16} />
              </button>
            </div>
            <div className="search-results">
              {experiments.data
                ?.filter((e) => e.name.toLowerCase().includes(query.toLowerCase()))
                .map((e) => (
                  <button
                    type="button"
                    key={e.id}
                    onClick={() => {
                      setSearch(false);
                      window.location.assign(`/experiments?selected=${e.id}`);
                    }}
                  >
                    <ListFilter size={15} />
                    {e.name}
                    <span className="muted">{e.status}</span>
                  </button>
                ))}
              {experiments.data?.length === 0 && <p className="muted">No experiments yet.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
