"use client";

// Dashboard Hybrid (2026-11-30). Somente indicadores com dado real:
// - sem variação percentual nem mini-gráficos nos cards (o backend não fornece série histórica)
// - "Clientes ativos (90 dias)" só aparece quando houver interações registradas
// - "Atividades recentes" vem de audit_logs (migration 006); sem a tabela mostra "não ativado"
import { useCallback, useEffect, useState } from "react";
import { Users, UserPlus, BadgeCheck, Cake, MessageCircleHeart, Activity, Upload, Plus, MapPin, History } from "lucide-react";
import apiFetch from "@/lib/api";
import { useCurrentUser } from "@/lib/protected";
import { useOnDataChanged, notifyDataChanged } from "@/lib/dataEvents";
import { useClientModal } from "@/lib/useClientModal";
import { formatNumber, formatPercent } from "@/lib/format";
import { KpiCard, PageHeader, Button, Skeleton, Card, CardHeader, CardLink, Spinner, EmptyState } from "@/components/ui";
import { fetchAuditLogs, isAuditUnavailable, type AuditLog } from "@/lib/audit";
import ActivityList from "@/components/audit/ActivityList";
import { useShell } from "@/components/layout/AppShell";
import {
  GrowthChart, FunnelCard, RecentClientsTable, TodayBirthdays, CityBars, HotLeadsCard,
} from "@/components/dashboard/widgets";
import ClientCreateModal from "@/components/ClientCreateModal";

type BirthdaySummary = {
  month_total: number;
  today_total: number;
  today: { id: string; name: string; birth_date: string; city?: string | null }[];
};

type Status = { customers: number; active_90d: number; interactions_total: number };
type Funnel = { novo: number; engajando: number; recorrente: number; vip: number; total: number };

// Cada bloco tem a sua fatia de dados e aparece assim que ela chega.
// undefined = carregando · null = falhou (mostra "—" / estado vazio).
// Antes a página esperava as 9 chamadas; a varredura de cidades (~30–60 s com o cache frio,
// 313 mil clientes) segurava a tela inteira.
type Slices = {
  total?: number | null;
  monthly?: number | null;
  weekly?: number | null;
  status?: Status | null;
  birthdays?: BirthdaySummary | null;
  recent?: { id: string; name: string; email?: string; created_at?: string }[] | null;
  byCity?: { city: string; total: number }[] | null;
  byMonth?: { month: string; total: number }[] | null;
  funnel?: Funnel | null;
  activities?: AuditLog[] | null | "unavailable";
};

const arr = <T,>(v: unknown): T[] | null =>
  Array.isArray(v) ? (v as T[]) : Array.isArray((v as { data?: unknown })?.data) ? ((v as { data: T[] }).data) : null;

/** Dispara as chamadas em paralelo; `apply` recebe cada fatia quando ela chega. */
function loadDashboard(apply: (patch: Slices) => void) {
  // "Hoje" no fuso do navegador (o servidor roda em UTC).
  const now = new Date();
  const get = (path: string, toPatch: (v: any) => Slices) => // eslint-disable-line @typescript-eslint/no-explicit-any
    apiFetch(path).then((v) => apply(toPatch(v))).catch(() => apply(toPatch(null)));

  get("/dashboard/total", (v) => ({ total: v ? v.total ?? 0 : null }));
  get("/dashboard/month", (v) => ({ monthly: v ? v.new_clients_month ?? 0 : null }));
  get("/dashboard/week", (v) => ({ weekly: v ? v.new_clients_week ?? 0 : null }));
  get("/dashboard/status", (v) => ({ status: v ?? null }));
  // Resumo leve: contagens no banco + amostra de hoje (antes vinha o mês inteiro).
  get(`/dashboard/birthdays/summary?month=${now.getMonth() + 1}&day=${now.getDate()}`, (v) => ({
    birthdays: v ? { month_total: v.month_total ?? 0, today_total: v.today_total ?? 0, today: Array.isArray(v.today) ? v.today : [] } : null,
  }));
  get("/dashboard/recent", (v) => ({ recent: arr(v) }));
  get("/dashboard/clients-by-month", (v) => ({ byMonth: arr(v) }));
  get("/dashboard/conversion-funnel", (v) => ({ funnel: v ?? null }));
  get("/dashboard/clients-by-city", (v) => ({ byCity: arr(v) }));
  fetchAuditLogs({ limit: 6 })
    .then((r) => apply({ activities: r.data }))
    .catch((e) => apply({ activities: isAuditUnavailable(e) ? "unavailable" : null }));
}

const num = (v: number | null | undefined) => (v === undefined ? "…" : formatNumber(v));

export default function DashboardPage() {
  const user = useCurrentUser();
  const { hotLeads, openImport } = useShell();
  const [d, setD] = useState<Slices>({});
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    let alive = true;
    loadDashboard((patch) => { if (alive) setD((prev) => ({ ...prev, ...patch })); });
    return () => { alive = false; };
  }, []);
  // Recarga (importação/cadastro): mantém o que já está na tela enquanto chegam os dados novos.
  const reload = useCallback(() => { loadDashboard((patch) => setD((prev) => ({ ...prev, ...patch }))); }, []);
  useOnDataChanged(reload);
  const { open, modal } = useClientModal(notifyDataChanged);

  const now = new Date();
  const kpiSkeleton = <Skeleton className="h-[152px]" />;

  return (
    <>
      <PageHeader
        title="Olá! 👋"
        subtitle={
          <>Resumo da sua operação no PartiuPraBoa{user?.email ? <> · <span className="text-slate-600">{user.email}</span></> : null}</>
        }
        actions={
          <>
            <Button variant="secondary" onClick={openImport}><Upload size={16} /> Importar planilha</Button>
            <Button onClick={() => setShowCreate(true)}><Plus size={16} /> Novo cliente</Button>
          </>
        }
      />

      {/* Indicadores — cada card aparece quando o seu número chega */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {d.total === undefined ? kpiSkeleton : (
          <KpiCard
            tone="navy" icon={<Users size={20} />} href="/dashboard/clients"
            label="Total de contatos" value={num(d.total)}
            hint={`+${num(d.monthly)} neste mês`}
          />
        )}
        {d.monthly === undefined ? kpiSkeleton : (
          <KpiCard
            tone="emerald" icon={<UserPlus size={20} />}
            label="Novos no mês" value={num(d.monthly)}
            hint={`${num(d.weekly)} nos últimos 7 dias`}
          />
        )}
        {d.status === undefined ? kpiSkeleton : (
          <KpiCard
            tone="violet" icon={<BadgeCheck size={20} />}
            label="Clientes (compraram)" value={num(d.status?.customers ?? null)}
            hint={d.status && d.total ? `${formatPercent(d.status.customers, d.total)} da base` : undefined}
          />
        )}
        {d.birthdays === undefined ? kpiSkeleton : (
          <KpiCard
            tone="amber" icon={<Cake size={20} />} href="/dashboard/aniversarios"
            label="Aniversariantes do mês" value={num(d.birthdays?.month_total ?? null)}
            hint={d.birthdays ? `${formatNumber(d.birthdays.today_total)} fazem aniversário hoje` : undefined}
          />
        )}
        {d.status === undefined ? kpiSkeleton : (d.status?.interactions_total ?? 0) > 0 ? (
          <KpiCard
            tone="teal" icon={<Activity size={20} />}
            label="Clientes ativos (90 dias)" value={num(d.status?.active_90d ?? null)}
            hint="com interação registrada"
          />
        ) : (
          <KpiCard
            tone="teal" icon={<MessageCircleHeart size={20} />} href="/dashboard/leads"
            label="Leads para atender" value={hotLeads ? formatNumber(hotLeads.length) : "…"}
            hint="responderam ao WhatsApp"
          />
        )}
      </div>

      {/* Crescimento + funil */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {d.byMonth === undefined ? <Skeleton className="h-[330px]" /> : <GrowthChart data={d.byMonth ?? []} year={now.getFullYear()} />}
        </div>
        {d.funnel === undefined ? <Skeleton className="h-[330px]" /> : <FunnelCard data={d.funnel} />}
      </div>

      {/* Recentes + aniversariantes de hoje */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {d.recent === undefined ? <Skeleton className="h-[300px]" /> : <RecentClientsTable clients={d.recent ?? []} onOpen={open} />}
        </div>
        {d.birthdays === undefined ? <Skeleton className="h-[300px]" /> : (
          <TodayBirthdays
            sample={d.birthdays?.today ?? []}
            todayTotal={d.birthdays?.today_total ?? 0}
            monthTotal={d.birthdays?.month_total ?? 0}
            onOpen={open}
          />
        )}
      </div>

      {/* Cidades + leads */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {d.byCity === undefined ? (
            <Card className="h-full">
              <CardHeader title="Clientes por cidade" icon={<MapPin size={18} />}
                subtitle="Contando a base inteira… na primeira carga após uma atualização do sistema pode levar até 1 minuto." />
              <Spinner className="py-16" />
            </Card>
          ) : <CityBars data={d.byCity ?? []} />}
        </div>
        <HotLeadsCard leads={hotLeads} />
      </div>

      {/* Atividades recentes (histórico — migration 006) */}
      <div className="mt-6">
        <Card className="overflow-hidden">
          <CardHeader
            title="Atividades recentes"
            icon={<History size={18} />}
            subtitle="Cadastros, edições, exclusões e restaurações de clientes"
            action={Array.isArray(d.activities) && d.activities.length > 0 ? <CardLink href="/dashboard/historico">Ver todas</CardLink> : undefined}
          />
          {d.activities === undefined ? <Spinner /> :
            d.activities === "unavailable" ? <EmptyState title="Histórico ainda não ativado" /> :
            d.activities === null ? <EmptyState title="Não foi possível carregar as atividades" /> :
            d.activities.length === 0 ? <EmptyState icon={<History size={20} />} title="Nenhuma atividade registrada ainda" description="As próximas edições, cadastros e exclusões aparecerão aqui." /> :
            <div className="pb-2"><ActivityList logs={d.activities} onOpen={open} compact /></div>}
        </Card>
      </div>

      {showCreate && (
        <ClientCreateModal onClose={() => setShowCreate(false)} onCreated={notifyDataChanged} />
      )}
      {modal}
    </>
  );
}
