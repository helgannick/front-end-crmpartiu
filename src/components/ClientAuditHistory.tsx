"use client";

// Aba "Alterações" da ficha do cliente (modal navy): GET /audit/clients/:id/history.
import { useEffect, useState } from "react";
import apiFetch from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { describeAudit, actorLabel, isAuditUnavailable, type AuditLog } from "@/lib/audit";

const TONE: Record<string, string> = {
  emerald: "bg-emerald-500/20 text-emerald-300",
  blue: "bg-blue-500/20 text-blue-300",
  red: "bg-red-500/20 text-red-300",
  violet: "bg-violet-500/20 text-violet-300",
  slate: "bg-white/10 text-white/60",
};

export default function ClientAuditHistory({ clientId }: { clientId: string }) {
  const [logs, setLogs] = useState<AuditLog[] | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "unavailable" | "error">("loading");

  useEffect(() => {
    let alive = true;
    apiFetch(`/audit/clients/${clientId}/history`)
      .then((d) => { if (alive) { setLogs(Array.isArray(d) ? d : []); setState("ok"); } })
      .catch((e) => { if (alive) setState(isAuditUnavailable(e) ? "unavailable" : "error"); });
    return () => { alive = false; };
  }, [clientId]);

  if (state === "loading") {
    return (
      <div className="flex items-center justify-center py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-white" />
      </div>
    );
  }
  if (state !== "ok" || !logs) {
    return (
      <p className="py-8 text-center text-sm text-white/40">
        {state === "unavailable" ? "Histórico de alterações ainda não ativado." : "Não foi possível carregar as alterações."}
      </p>
    );
  }
  if (logs.length === 0) {
    return <p className="py-8 text-center text-sm text-white/40">Nenhuma alteração registrada para este cliente.</p>;
  }

  return (
    <div className="space-y-3">
      {logs.map((log) => {
        const d = describeAudit(log);
        return (
          <div key={log.id} className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[d.tone] ?? TONE.slate}`}>{d.title}</span>
              <span className="text-xs text-white/40">{formatDateTime(log.created_at, true)}</span>
            </div>
            {d.changes.length > 0 && (
              <ul className="space-y-1 text-sm">
                {d.changes.map((c) => (
                  <li key={c.field} className="text-white/80">
                    <span className="text-white/50">{c.label}:</span>{" "}
                    <span className="text-white/40 line-through">{c.from}</span> → {c.to}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-white/40">por {actorLabel(log)}</p>
          </div>
        );
      })}
    </div>
  );
}
