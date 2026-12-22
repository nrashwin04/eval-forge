"use client";
import { Plus } from "lucide-react";
import type { Agent } from "../lib/api";
import type { CreateKind } from "./create-dialog";
export type ViewProps = {
  section: string;
  onCreate: (kind: CreateKind) => void;
  onEdit: (agent: Agent) => void;
};

export function Heading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">EVALFORGE / WORKSPACE</div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function State({
  loading,
  error,
  empty,
}: {
  loading?: boolean;
  error?: Error | null;
  empty?: string;
}) {
  if (loading) return <div className="empty">Loading workspace data…</div>;
  if (error)
    return (
      <div className="empty error" role="alert">
        Could not load data. Check that the API is running. {error.message}
      </div>
    );
  return <div className="empty">{empty}</div>;
}

export function Add({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="secondary" onClick={onClick}>
      <Plus size={15} />
      {children}
    </button>
  );
}

export function Status({ value }: { value: string }) {
  return (
    <span className={`status status-${value}`}>
      <i />
      {value}
    </span>
  );
}
