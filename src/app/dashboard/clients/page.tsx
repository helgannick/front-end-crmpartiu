"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Plus, Upload, ChevronLeft, ChevronRight, Users, Check } from "lucide-react";
import apiFetch from "@/lib/api";
import { useOnDataChanged, notifyDataChanged } from "@/lib/dataEvents";
import { useClientModal } from "@/lib/useClientModal";
import { formatNumber, formatPhone, formatBirthDate, formatDateTime, MONTHS } from "@/lib/format";
import { Card, PageHeader, Button, Avatar, Badge, EmptyState, Spinner } from "@/components/ui";
import { useShell } from "@/components/layout/AppShell";
import type { Client } from "@/components/ClientModal";
import ClientCreateModal from "@/components/ClientCreateModal";

type Row = Client & { created_at?: string };

const LIMIT = 20;

function ContactedToggle({ client, onToggle }: { client: Row; onToggle: (c: Row) => void }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onToggle(client); }}
      title="Clique para alternar"
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset transition ${
        client.contacted
          ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20 hover:bg-emerald-100"
          : "bg-slate-50 text-slate-500 ring-slate-300 hover:bg-slate-100"
      }`}
    >
      {client.contacted ? <><Check size={12} /> Contactado</> : "Não contactado"}
    </button>
  );
}

function ClientsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { openImport } = useShell();

  // Busca e filtros vivem na URL: a busca da topbar cai aqui e o link é compartilhável.
  const search = params.get("search") ?? "";
  const month = params.get("month") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [draft, setDraft] = useState(search);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => { setDraft(search); }, [search]);

  const setQuery = useCallback((next: Record<string, string>) => {
    const q = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([k, v]) => (v ? q.set(k, v) : q.delete(k)));
    router.push(`/dashboard/clients${q.toString() ? `?${q}` : ""}`);
  }, [params, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
      if (search) q.set("search", search);
      if (month) q.set("month", month);
      const res = await apiFetch(`/clients?${q}`);
      setRows(res.data || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error("Erro ao carregar clientes", err);
    } finally {
      setLoading(false);
    }
  }, [page, search, month]);

  useEffect(() => { load(); }, [load]);
  useOnDataChanged(load);
  const { open, modal } = useClientModal(notifyDataChanged);

  async function toggleContacted(client: Row) {
    const next = !client.contacted;
    setRows((prev) => prev.map((c) => (c.id === client.id ? { ...c, contacted: next } : c)));
    try {
      await apiFetch(`/clients/${client.id}`, { method: "PATCH", body: { contacted: next } });
    } catch (err) {
      console.error("Erro ao atualizar status", err);
      setRows((prev) => prev.map((c) => (c.id === client.id ? { ...c, contacted: client.contacted } : c)));
    }
  }

  const from = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const to = Math.min(page * LIMIT, total);
  const lastPage = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <>
      <PageHeader
        title="Clientes"
        subtitle={loading && !total ? "Carregando…" : `${formatNumber(total)} ${search || month ? "encontrados" : "contatos na base"}`}
        actions={
          <>
            <Button variant="secondary" onClick={openImport}><Upload size={16} /> Importar</Button>
            <Button onClick={() => setShowCreate(true)}><Plus size={16} /> Novo cliente</Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        {/* Filtros */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <form
            className="relative flex-1"
            onSubmit={(e) => { e.preventDefault(); setQuery({ search: draft.trim(), page: "" }); }}
          >
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Buscar por nome, email, telefone ou cidade e pressione Enter"
              aria-label="Buscar clientes"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </form>
          <select
            value={month}
            onChange={(e) => setQuery({ month: e.target.value, page: "" })}
            aria-label="Filtrar por mês de aniversário"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="">Aniversário: todos os meses</option>
            {MONTHS.map((m, i) => <option key={m} value={String(i + 1)}>Aniversário em {m}</option>)}
          </select>
          {(search || month) && (
            <Button variant="ghost" onClick={() => router.push("/dashboard/clients")}>Limpar</Button>
          )}
        </div>

        {loading ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <EmptyState icon={<Users size={20} />} title="Nenhum cliente encontrado" description={search ? `Nada corresponde a “${search}”.` : undefined} />
        ) : (
          <>
            {/* Tabela (tablet/desktop) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3">Nome</th>
                    <th className="px-5 py-3">Telefone</th>
                    <th className="px-5 py-3">Cidade</th>
                    <th className="hidden px-5 py-3 xl:table-cell">Aniversário</th>
                    <th className="hidden px-5 py-3 lg:table-cell">Origem</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="hidden px-5 py-3 text-right xl:table-cell">Cadastro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((c) => (
                    <tr key={c.id} onClick={() => open(c)} className="cursor-pointer transition hover:bg-emerald-50/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={c.name} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">
                              {c.name} {c.bought_with_partiu && <Badge tone="violet">Cliente</Badge>}
                            </p>
                            <p className="truncate text-xs text-slate-500">{c.email || "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600 tabular">{formatPhone(c.phone)}</td>
                      <td className="px-5 py-3 text-slate-600">{c.city || "—"}</td>
                      <td className="hidden whitespace-nowrap px-5 py-3 text-slate-600 tabular xl:table-cell">{formatBirthDate(c.birth_date)}</td>
                      <td className="hidden px-5 py-3 lg:table-cell">
                        {c.lead_source ? <Badge tone="blue">{c.lead_source}</Badge> : <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-5 py-3"><ContactedToggle client={c} onToggle={toggleContacted} /></td>
                      <td className="hidden whitespace-nowrap px-5 py-3 text-right text-slate-500 tabular xl:table-cell">{formatDateTime(c.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cartões (celular) */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {rows.map((c) => (
                <li key={c.id} onClick={() => open(c)} className="flex cursor-pointer gap-3 p-4 active:bg-slate-50">
                  <Avatar name={c.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-900">{c.name}</p>
                    <p className="truncate text-xs text-slate-500">{formatPhone(c.phone)} · {c.city || "sem cidade"}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <ContactedToggle client={c} onToggle={toggleContacted} />
                      {c.bought_with_partiu && <Badge tone="violet">Cliente</Badge>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* Paginação */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm">
          <p className="text-slate-500 tabular">
            {total > 0 ? <>Mostrando <b className="text-slate-700">{formatNumber(from)}–{formatNumber(to)}</b> de {formatNumber(total)}</> : "—"}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="px-3" disabled={page <= 1 || loading}
              onClick={() => setQuery({ page: String(page - 1) })} aria-label="Página anterior">
              <ChevronLeft size={16} />
            </Button>
            <span className="text-slate-600 tabular">{formatNumber(page)} / {formatNumber(lastPage)}</span>
            <Button variant="secondary" className="px-3" disabled={page >= lastPage || loading}
              onClick={() => setQuery({ page: String(page + 1) })} aria-label="Próxima página">
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </Card>

      {showCreate && <ClientCreateModal onClose={() => setShowCreate(false)} onCreated={notifyDataChanged} />}
      {modal}
    </>
  );
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ClientsContent />
    </Suspense>
  );
}
