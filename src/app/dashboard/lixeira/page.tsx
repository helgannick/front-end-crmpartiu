"use client";

// Lixeira: clientes excluídos (exclusão é "soft delete" — o registro continua no banco com
// deleted_at). Restaurar = POST /clients/:id/restore, que limpa deleted_at.
import { useCallback, useEffect, useState } from "react";
import { Trash2, RotateCcw, ChevronLeft, ChevronRight, Check } from "lucide-react";
import apiFetch from "@/lib/api";
import { notifyDataChanged, useOnDataChanged } from "@/lib/dataEvents";
import { formatNumber, formatPhone, formatDateTime } from "@/lib/format";
import { Card, CardHeader, PageHeader, Button, Avatar, EmptyState, Spinner } from "@/components/ui";

type Deleted = { id: string; name: string; email?: string; phone?: string; city?: string; deleted_at: string };
type Page = { data: Deleted[]; total: number; page: number; limit: number };

const LIMIT = 20;

export default function LixeiraPage() {
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [restored, setRestored] = useState<string[]>([]);

  const fetchPage = useCallback(
    (p: number) => apiFetch(`/clients/deleted?page=${p}&limit=${LIMIT}`) as Promise<Page>,
    []
  );

  useEffect(() => {
    let alive = true;
    fetchPage(page)
      .then((r) => { if (alive) { setRes(r); setError(null); } })
      .catch((e) => { if (alive) setError(e.message || "Erro ao carregar a lixeira"); });
    return () => { alive = false; };
  }, [page, fetchPage]);

  const reload = useCallback(() => { fetchPage(page).then(setRes).catch(() => {}); }, [page, fetchPage]);
  useOnDataChanged(reload);

  async function restore(c: Deleted) {
    if (!window.confirm(`Restaurar "${c.name}"?\nO cliente volta para a lista de clientes e para os indicadores.`)) return;
    setRestoring(c.id);
    try {
      await apiFetch(`/clients/${c.id}/restore`, { method: "POST" });
      setRestored((r) => [...r, c.id]);
      notifyDataChanged(); // recarrega esta lista, dashboard e contadores abertos
    } catch (e: unknown) {
      alert((e as Error)?.message || "Erro ao restaurar cliente");
    } finally {
      setRestoring(null);
    }
  }

  const lastPage = res ? Math.max(1, Math.ceil(res.total / LIMIT)) : 1;

  return (
    <>
      <PageHeader
        title="Lixeira"
        subtitle="Clientes excluídos. A exclusão não apaga o cadastro: ele fica guardado e pode ser restaurado."
      />
      <Card className="overflow-hidden">
        <CardHeader
          title={res ? `${formatNumber(res.total)} cliente${res.total === 1 ? "" : "s"} excluído${res.total === 1 ? "" : "s"}` : "Clientes excluídos"}
          icon={<Trash2 size={18} />}
          subtitle="Mais recentes primeiro"
        />
        {error ? (
          <EmptyState title="Não foi possível carregar a lixeira" description={error} />
        ) : !res ? (
          <Spinner />
        ) : res.data.length === 0 ? (
          <EmptyState icon={<Trash2 size={20} />} title="A lixeira está vazia" />
        ) : (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {res.data.map((c) => {
              const done = restored.includes(c.id);
              return (
                <li key={c.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={c.name} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{c.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {[c.email, c.phone && formatPhone(c.phone), c.city].filter(Boolean).join(" · ") || "—"}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 tabular sm:w-44 sm:text-right">
                    Excluído em {formatDateTime(c.deleted_at, true)}
                  </p>
                  {done ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 sm:w-36 sm:justify-center">
                      <Check size={15} /> Restaurado
                    </span>
                  ) : (
                    <Button variant="secondary" className="sm:w-36" disabled={restoring === c.id} onClick={() => restore(c)}>
                      <RotateCcw size={15} className={restoring === c.id ? "animate-spin" : ""} />
                      {restoring === c.id ? "Restaurando…" : "Restaurar"}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {res && res.total > LIMIT && (
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 text-sm">
            <Button variant="secondary" className="px-3" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Página anterior"><ChevronLeft size={16} /></Button>
            <span className="text-slate-600 tabular">{formatNumber(page)} / {formatNumber(lastPage)}</span>
            <Button variant="secondary" className="px-3" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)} aria-label="Próxima página"><ChevronRight size={16} /></Button>
          </div>
        )}
      </Card>
    </>
  );
}
