"use client";

import { useCallback, useEffect, useState } from "react";
import { Cake, ChevronLeft, ChevronRight } from "lucide-react";
import apiFetch from "@/lib/api";
import { useOnDataChanged, notifyDataChanged } from "@/lib/dataEvents";
import { useClientModal } from "@/lib/useClientModal";
import { formatNumber, formatBirthDate, formatPhone, MONTHS } from "@/lib/format";
import { Card, CardHeader, PageHeader, Button, Avatar, Badge, EmptyState, Spinner } from "@/components/ui";
import BirthdayPanel from "@/components/BirthdayPanel";
import type { Client } from "@/components/ClientModal";

const LIMIT = 25;

// Lista completa por mês via GET /clients?month= (paginada no banco). Ordem: cadastro mais
// recente primeiro — é a ordem do endpoint; ordenar por dia exigiria mudança no backend.
function MonthList() {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/clients?month=${month}&page=${page}&limit=${LIMIT}`);
      setRows(res.data || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [month, page]);

  useEffect(() => { load(); }, [load]);
  useOnDataChanged(load);
  const { open, modal } = useClientModal(notifyDataChanged);
  const lastPage = Math.max(1, Math.ceil(total / LIMIT));
  const todayKey = `${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title={`Aniversariantes de ${MONTHS[month - 1]}`}
        icon={<Cake size={18} />}
        subtitle={loading ? "Carregando…" : `${formatNumber(total)} contatos em toda a base`}
        action={
          <select
            value={month}
            onChange={(e) => { setMonth(Number(e.target.value)); setPage(1); }}
            aria-label="Mês"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        }
      />
      {loading ? <Spinner /> : rows.length === 0 ? (
        <EmptyState title="Nenhum aniversariante neste mês" />
      ) : (
        <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {rows.map((c) => (
            <li key={c.id}>
              <button onClick={() => open(c)} className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50">
                <Avatar name={c.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-800">{c.name}</span>
                  <span className="block truncate text-xs text-slate-500">{formatPhone(c.phone)} · {c.city || "sem cidade"}</span>
                </span>
                <Badge tone={c.birth_date?.slice(5, 10) === todayKey ? "emerald" : "slate"}>
                  {c.birth_date?.slice(5, 10) === todayKey ? "Hoje 🎉" : formatBirthDate(c.birth_date)}
                </Badge>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 text-sm">
        <Button variant="secondary" className="px-3" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} aria-label="Página anterior"><ChevronLeft size={16} /></Button>
        <span className="text-slate-600 tabular">{formatNumber(page)} / {formatNumber(lastPage)}</span>
        <Button variant="secondary" className="px-3" disabled={page >= lastPage || loading} onClick={() => setPage((p) => p + 1)} aria-label="Próxima página"><ChevronRight size={16} /></Button>
      </div>
      {modal}
    </Card>
  );
}

export default function AniversariosPage() {
  return (
    <>
      <PageHeader title="Aniversariantes" subtitle="Identificação automática a partir da data de nascimento" />
      <BirthdayPanel />
      <div className="mt-6"><MonthList /></div>
    </>
  );
}
