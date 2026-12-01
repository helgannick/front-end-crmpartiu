"use client";

import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { describeAudit, actorLabel, type AuditLog } from "@/lib/audit";

/** Linha do tempo de atividades (tema claro). `onOpen` abre a ficha do cliente pelo id. */
export default function ActivityList({
  logs, onOpen, compact = false,
}: { logs: AuditLog[]; onOpen?: (id: string) => void; compact?: boolean }) {
  return (
    <ol className="relative space-y-0">
      {logs.map((log, i) => {
        const d = describeAudit(log);
        const shown = compact ? d.changes.slice(0, 2) : d.changes;
        return (
          <li key={log.id} className="relative flex gap-4 px-5 py-3">
            {/* trilho da linha do tempo */}
            {i < logs.length - 1 && <span className="absolute left-[27px] top-7 h-full w-px bg-slate-200" aria-hidden />}
            <span className="relative mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-100" aria-hidden />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Badge tone={d.tone}>{d.title}</Badge>
                {log.record_id && onOpen ? (
                  <button onClick={() => onOpen(log.record_id!)} className="truncate text-sm font-medium text-slate-800 hover:text-emerald-700 hover:underline">
                    {log.record_name ?? "Cliente"}
                  </button>
                ) : (
                  <span className="truncate text-sm font-medium text-slate-800">{log.record_name ?? "Cliente"}</span>
                )}
                {log.record_deleted && <span className="text-xs text-slate-400">(na lixeira)</span>}
              </div>
              {shown.length > 0 && (
                <ul className="mt-1.5 space-y-0.5">
                  {shown.map((c) => (
                    <li key={c.field} className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                      <span className="font-medium text-slate-700">{c.label}:</span>
                      <span className="text-slate-400 line-through decoration-slate-300">{c.from}</span>
                      <ArrowRight size={12} className="text-slate-400" />
                      <span>{c.to}</span>
                    </li>
                  ))}
                  {compact && d.changes.length > shown.length && (
                    <li className="text-xs text-slate-400">+{d.changes.length - shown.length} campo(s)</li>
                  )}
                </ul>
              )}
              <p className="mt-1 text-xs text-slate-500">
                {actorLabel(log)} · {formatDateTime(log.created_at, true)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
