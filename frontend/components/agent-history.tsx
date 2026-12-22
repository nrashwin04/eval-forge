"use client";
import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type Agent } from "../lib/api";

type Version = { id: string; version: number; created_at: string; config: Agent["config"] };
export function AgentHistory({ id, onClose }: { id: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const versions = useQuery({
    queryKey: ["agent-versions", id],
    queryFn: () => api<Version[]>(`/agents/${id}/versions`),
  });
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="modal" onCancel={onClose}>
      <div className="modal-heading">
        <h2>Configuration history</h2>
        <button type="button" className="secondary" onClick={onClose}>
          Close
        </button>
      </div>
      {versions.error && (
        <p role="alert" className="error">
          {versions.error.message}
        </p>
      )}
      {versions.isLoading && <p>Loading versions…</p>}
      {versions.data?.map((v) => (
        <details className="trace" key={v.id}>
          <summary>
            <strong>Version {v.version}</strong>
            <span className="muted">{new Date(v.created_at).toLocaleString()}</span>
          </summary>
          <pre>{JSON.stringify(v.config, null, 2)}</pre>
        </details>
      ))}
    </dialog>
  );
}
