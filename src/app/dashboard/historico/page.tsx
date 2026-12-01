"use client";

// Histórico de atividades (tabela audit_logs — migration 006). Cadastros, edições, exclusões e
// restaurações de clientes, com quem fez e quando. Importação em massa não gera histórico.
import { useCallback, useEffect, useState } from "react";
import { History, ChevronLeft, ChevronRight } from "lucide-react";
import { useOnDataChanged, notifyDataChanged } from "@/lib/dataEvents";
import { useClientModal } from "@/lib/useClientModal";
import { formatNumber } from "@/lib/format";
import { fetchAuditLogs, isAuditUnavailable, type AuditPage } from "@/lib/audit";
import { Card, CardHeader, PageHeader, EmptyState, Spinner, Button } from "@/components/ui";
import ActivityList from "@/components/audit/ActivityList";

const LIMIT = 30;
const FILTERS = [
  { value: "", label: "Todas" },
  { value: "INSERT", label: "Cadastros e restaurações" },
  { value: "UPDATE", label: "Edições" },
  { value: "DELETE", label: "Exclusões" },
];

export default function HistoricoPage() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [res, setRes] = useState<AuditPage | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "unavailable" | "error">("loading");

  const apply = useCallback((p: Promise<AuditPage>, isAlive: () => boolean = () => true) => {
    p.then((r) => { if (isAlive()) { setRes(r); setState("ok"); } })
      .catch((e) => { if (isAlive()) setState(isAuditUnavailable(e) ? "unavailable" : "error"); });
  }, []);

  useEffect(() => {
    let alive = true;
    apply(fetchAuditLogs({ page, limit: LIMIT, action }), () => alive);
    return () => { alive = false; };
  }, [page, action, apply]);

  const reload = useCallback(() => apply(fetchAuditLogs({ page, limit: LIMIT, action })), [page, action, apply]);
  useOnDataChanged(reload);
  const { open, modal } = useClientModal(notifyDataChanged);
  const lastPage = res ? Math.max(1, Math.ceil(res.total / LIMIT)) : 1;

  return (
    <>
      <PageHeader title="Histórico de atividades" subtitle="Quem cadastrou, editou, excluiu ou restaurou clientes — e quando" />
      <Card className="overflow-hidden">
        <CardHeader
          title={res && state === "ok" ? `${formatNumber(res.total)} atividade${res.total === 1 ? "" : "s"}` : "Atividades"}
          icon={<History size={18} />}
          subtitle="Mais recentes primeiro · importações de planilha não aparecem aqui"
          action={
            <select
              value={action}
              onChange={(e) => { setAction(e.target.value); setPage(1); }}
              aria-label="Tipo de atividade"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          }
        />
        <div className="border-t border-slate-100">
          {state === "loading" ? <Spinner /> :
            state === "unavailable" ? <EmptyState icon={<History size={20} />} title="Histórico ainda não ativado" description="A tabela de histórico ainda não foi criada no banco (migration 006)." /> :
            state === "error" ? <EmptyState title="Não foi possível carregar o histórico" /> :
            !res || res.data.length === 0 ? <EmptyState icon={<History size={20} />} title="Nenhuma atividade registrada ainda" description="As próximas edições, cadastros e exclusões aparecerão aqui." /> :
            <div className="py-2"><ActivityList logs={res.data} onOpen={open} /></div>}
        </div>
        {state === "ok" && res && res.total > LIMIT && (
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 text-sm">
            <Button variant="secondary" className="px-3" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Página anterior"><ChevronLeft size={16} /></Button>
            <span className="text-slate-600 tabular">{formatNumber(page)} / {formatNumber(lastPage)}</span>
            <Button variant="secondary" className="px-3" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)} aria-label="Próxima página"><ChevronRight size={16} /></Button>
          </div>
        )}
      </Card>
      {modal}
    </>
  );
}
