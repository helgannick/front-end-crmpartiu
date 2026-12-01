"use client";

// Blocos do dashboard Hybrid. Todos recebem dados reais do backend — nada é estimado aqui.
import Link from "next/link";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { Cake, MapPin, MessageCircleHeart, Phone, TrendingUp, Filter, UserPlus } from "lucide-react";
import { Card, CardHeader, CardLink, EmptyState, Avatar, Badge } from "@/components/ui";
import { formatNumber, formatPercent, formatDateTime, formatBirthDate, formatPhone, whatsappLink } from "@/lib/format";
import type { HotLead } from "@/components/layout/AppShell";

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  boxShadow: "0 8px 24px rgba(15,23,42,.08)",
  fontSize: 13,
};

/* ── Novos cadastros por mês ──────────────────────────────── */
export function GrowthChart({ data, year }: { data: { month: string; total: number }[]; year: number }) {
  const now = new Date();
  // Só até o mês atual: meses futuros apareceriam como "0 cadastros", o que não é um dado.
  const upToNow = year === now.getFullYear() ? data.slice(0, now.getMonth() + 1) : data;
  const total = upToNow.reduce((a, m) => a + m.total, 0);

  return (
    <Card className="h-full">
      <CardHeader
        title="Novos cadastros por mês"
        icon={<TrendingUp size={18} />}
        subtitle={`${year} · ${formatNumber(total)} cadastros no ano (inclui importações de planilha)`}
      />
      <div className="h-[260px] px-2 pb-4">
        {total === 0 ? (
          <EmptyState title="Nenhum cadastro neste ano" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={upToNow} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} width={48}
                tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => [formatNumber(Number(v)), "Cadastros"]}
              />
              <Area type="monotone" dataKey="total" stroke="#059669" strokeWidth={2.5} fill="url(#growthFill)" dot={{ r: 3, fill: "#059669" }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

/* ── Funil de conversão (estágios reais do CRM) ───────────── */
type Funnel = { novo: number; engajando: number; recorrente: number; vip: number; total: number };

const FUNNEL_STEPS = [
  { key: "novo", label: "Novos", hint: "sem evento registrado", color: "bg-blue-500" },
  { key: "engajando", label: "Engajando", hint: "1–2 eventos", color: "bg-emerald-500" },
  { key: "recorrente", label: "Recorrentes", hint: "3+ eventos", color: "bg-amber-500" },
  { key: "vip", label: "Compraram (VIP)", hint: "marcados como clientes", color: "bg-violet-500" },
] as const;

export function FunnelCard({ data, showLink = true }: { data: Funnel | null; showLink?: boolean }) {
  return (
    <Card className="h-full">
      <CardHeader
        title="Funil de relacionamento"
        icon={<Filter size={18} />}
        subtitle="Estágio de cada contato da base"
        action={showLink ? <CardLink href="/dashboard/relatorios">Detalhes</CardLink> : undefined}
      />
      <div className="space-y-4 px-5 pb-5 pt-1">
        {!data ? (
          <EmptyState title="Sem dados do funil" />
        ) : (
          FUNNEL_STEPS.map((s) => {
            const value = data[s.key];
            const pct = data.total ? (value / data.total) * 100 : 0;
            return (
              <div key={s.key}>
                <div className="mb-1.5 flex items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-slate-700">
                    {s.label} <span className="text-xs font-normal text-slate-400">· {s.hint}</span>
                  </p>
                  <p className="text-sm font-semibold text-slate-900 tabular">
                    {formatNumber(value)} <span className="text-xs font-normal text-slate-400">({formatPercent(value, data.total)})</span>
                  </p>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  {/* largura mínima visível para valores > 0 que seriam < 1px */}
                  <div className={`h-full rounded-full ${s.color}`} style={{ width: value > 0 ? `max(${pct}%, 6px)` : 0 }} />
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}

/* ── Clientes recentes ────────────────────────────────────── */
type Recent = { id: string; name: string; email?: string; created_at?: string };

export function RecentClientsTable({ clients, onOpen }: { clients: Recent[]; onOpen: (id: string) => void }) {
  return (
    <Card className="h-full overflow-hidden">
      <CardHeader
        title="Clientes recentes"
        icon={<UserPlus size={18} />}
        subtitle="Últimos cadastros na base"
        action={<CardLink href="/dashboard/clients">Ver todos</CardLink>}
      />
      {clients.length === 0 ? (
        <EmptyState title="Nenhum cliente cadastrado" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/70 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-2.5">Nome</th>
                <th className="hidden px-5 py-2.5 sm:table-cell">Email</th>
                <th className="px-5 py-2.5 text-right">Cadastro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((c) => (
                <tr key={c.id} onClick={() => onOpen(c.id)} className="cursor-pointer transition hover:bg-emerald-50/40">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={c.name} size="sm" />
                      <span className="font-medium text-slate-800">{c.name}</span>
                    </div>
                  </td>
                  <td className="hidden px-5 py-3 text-slate-500 sm:table-cell">{c.email || "—"}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right text-slate-500 tabular">{formatDateTime(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ── Aniversariantes de hoje ──────────────────────────────── */
// `sample` vem de /dashboard/birthdays/summary com poucos campos: abrir a ficha SEMPRE pelo id
// (busca o cadastro completo) — abrir com dados parciais faria a edição apagar campos.
type BirthdaySample = { id: string; name: string; birth_date: string; city?: string | null };

export function TodayBirthdays({
  sample, todayTotal, monthTotal, onOpen,
}: { sample: BirthdaySample[]; todayTotal: number; monthTotal: number; onOpen: (id: string) => void }) {
  const shown = sample.slice(0, 6);
  return (
    <Card className="h-full overflow-hidden">
      <div className="bg-gradient-to-br from-navy-900 to-navy-700 px-5 py-5 text-white">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <Cake size={18} /> Aniversariantes de hoje
          </p>
          <Link href="/dashboard/aniversarios" className="text-xs font-semibold text-white/70 hover:text-white">Ver todos →</Link>
        </div>
        <p className="mt-2 text-4xl font-bold tabular">{formatNumber(todayTotal)}</p>
        <p className="text-sm text-white/60">{formatNumber(monthTotal)} no mês</p>
      </div>
      {todayTotal === 0 ? (
        <EmptyState title="Ninguém faz aniversário hoje" />
      ) : (
        <ul className="divide-y divide-slate-100">
          {shown.map((c) => (
            <li key={c.id}>
              <button onClick={() => onOpen(c.id)} className="flex w-full items-center gap-3 px-5 py-2.5 text-left transition hover:bg-slate-50">
                <Avatar name={c.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-800">{c.name}</span>
                  <span className="block truncate text-xs text-slate-500">{c.city || "Cidade não informada"}</span>
                </span>
                <Badge tone="emerald">{formatBirthDate(c.birth_date)}</Badge>
              </button>
            </li>
          ))}
          {todayTotal > shown.length && (
            <li>
              <Link href="/dashboard/aniversarios" className="block px-5 py-2.5 text-center text-xs font-medium text-emerald-700 hover:bg-slate-50">
                e mais {formatNumber(todayTotal - shown.length)} — ver todos
              </Link>
            </li>
          )}
        </ul>
      )}
    </Card>
  );
}

/* ── Clientes por cidade ──────────────────────────────────── */
export function CityBars({ data, limit = 8 }: { data: { city: string; total: number }[]; limit?: number }) {
  const top = data.slice(0, limit);
  const max = top[0]?.total ?? 0;
  const sum = data.reduce((a, c) => a + c.total, 0);
  return (
    <Card className="h-full">
      <CardHeader
        title="Clientes por cidade"
        icon={<MapPin size={18} />}
        subtitle={`${formatNumber(data.length)} cidades · ${formatNumber(sum)} contatos com cidade informada`}
        action={limit < data.length ? <CardLink href="/dashboard/relatorios">Todas</CardLink> : undefined}
      />
      <div className="space-y-3 px-5 pb-5 pt-1">
        {top.length === 0 ? (
          <EmptyState title="Nenhum dado de cidade" />
        ) : (
          top.map((c) => (
            <div key={c.city} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3">
              <p className="truncate text-sm text-slate-700" title={c.city}>{c.city}</p>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `max(${(c.total / max) * 100}%, 4px)` }} />
              </div>
              <p className="w-20 text-right text-sm font-semibold text-slate-900 tabular">
                {formatNumber(c.total)} <span className="text-xs font-normal text-slate-400">{formatPercent(c.total, sum, 0)}</span>
              </p>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

/* ── Leads para atender ───────────────────────────────────── */
export function HotLeadsCard({ leads, limit = 5 }: { leads: HotLead[] | null; limit?: number }) {
  const list = leads ?? [];
  return (
    <Card className="h-full overflow-hidden">
      <CardHeader
        title="Leads para atender"
        icon={<MessageCircleHeart size={18} />}
        subtitle="Responderam ao WhatsApp de aniversário e aguardam contato humano"
        action={list.length > limit ? <CardLink href="/dashboard/leads">Ver todos</CardLink> : undefined}
      />
      {list.length === 0 ? (
        <EmptyState
          icon={<MessageCircleHeart size={20} />}
          title="Nenhum lead aguardando atendimento"
          description="Os envios automáticos de WhatsApp estão suspensos até a Central de Campanhas."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {list.slice(0, limit).map((l) => (
            <li key={l.id} className="flex items-center gap-3 px-5 py-3">
              <Avatar name={l.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">{l.name}</p>
                <p className="text-xs text-slate-500">{formatPhone(l.phone)} · respondeu em {formatDateTime(l.contacted_at)}</p>
              </div>
              {l.phone && (
                <a
                  href={whatsappLink(l.phone)} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <Phone size={12} /> Atender
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
