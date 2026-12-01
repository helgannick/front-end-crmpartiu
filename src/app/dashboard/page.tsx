"use client";

// Dashboard Hybrid (2026-11-30). Somente indicadores com dado real:
// - sem variação percentual nem mini-gráficos nos cards (o backend não fornece série histórica)
// - "Clientes ativos (90 dias)" só aparece quando houver interações registradas
// - "Atividades recentes" fica de fora até existir audit_logs (migration 006)
import { useCallback, useEffect, useState } from "react";
import { Users, UserPlus, BadgeCheck, Cake, MessageCircleHeart, Activity, Upload, Plus } from "lucide-react";
import apiFetch from "@/lib/api";
import { useCurrentUser } from "@/lib/protected";
import { useOnDataChanged, notifyDataChanged } from "@/lib/dataEvents";
import { useClientModal } from "@/lib/useClientModal";
import { formatNumber, formatPercent } from "@/lib/format";
import { KpiCard, PageHeader, Button, Skeleton } from "@/components/ui";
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

type DashboardData = {
  total: number;
  monthly: number;
  weekly: number;
  customers: number;
  active90d: number;
  interactionsTotal: number;
  birthdays: BirthdaySummary;
  recent: { id: string; name: string; email?: string; created_at?: string }[];
  byCity: { city: string; total: number }[];
  byMonth: { month: string; total: number }[];
  funnel: { novo: number; engajando: number; recorrente: number; vip: number; total: number } | null;
};

const settled = <T,>(r: PromiseSettledResult<T>) => (r.status === "fulfilled" ? r.value : null);

async function fetchDashboard(): Promise<DashboardData> {
  // "Hoje" no fuso do navegador (o servidor roda em UTC).
  const now = new Date();
  const r = await Promise.allSettled([
    apiFetch("/dashboard/total"),
    apiFetch("/dashboard/month"),
    apiFetch("/dashboard/week"),
    apiFetch("/dashboard/status"),
    // Resumo leve: contagens no banco + amostra de hoje. Antes /dashboard/birthdays trazia o mês
    // inteiro (25 mil linhas com 313 mil clientes) só para contar.
    apiFetch(`/dashboard/birthdays/summary?month=${now.getMonth() + 1}&day=${now.getDate()}`),
    apiFetch("/dashboard/recent"),
    apiFetch("/dashboard/clients-by-city"),
    apiFetch("/dashboard/clients-by-month"),
    apiFetch("/dashboard/conversion-funnel"),
  ]);
  const [total, month, week, status, birthdays, recent, byCity, byMonth, funnel] = r.map(settled);
  return {
    total: total?.total ?? 0,
    monthly: month?.new_clients_month ?? 0,
    weekly: week?.new_clients_week ?? 0,
    customers: status?.customers ?? 0,
    active90d: status?.active_90d ?? 0,
    interactionsTotal: status?.interactions_total ?? 0,
    birthdays: {
      month_total: birthdays?.month_total ?? 0,
      today_total: birthdays?.today_total ?? 0,
      today: Array.isArray(birthdays?.today) ? birthdays.today : [],
    },
    recent: Array.isArray(recent) ? recent : [],
    byCity: Array.isArray(byCity) ? byCity : Array.isArray(byCity?.data) ? byCity.data : [],
    byMonth: Array.isArray(byMonth) ? byMonth : Array.isArray(byMonth?.data) ? byMonth.data : [],
    funnel: funnel ?? null,
  };
}

export default function DashboardPage() {
  const user = useCurrentUser();
  const { hotLeads, openImport } = useShell();
  const [data, setData] = useState<DashboardData | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchDashboard().then((d) => { if (alive) setData(d); });
    return () => { alive = false; };
  }, []);
  const reload = useCallback(() => { fetchDashboard().then(setData); }, []);
  useOnDataChanged(reload);
  const { open, modal } = useClientModal(notifyDataChanged);

  const now = new Date();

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

      {/* Indicadores */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {!data ? (
          Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-[152px]" />)
        ) : (
          <>
            <KpiCard
              tone="navy" icon={<Users size={20} />} href="/dashboard/clients"
              label="Total de contatos" value={formatNumber(data.total)}
              hint={`+${formatNumber(data.monthly)} neste mês`}
            />
            <KpiCard
              tone="emerald" icon={<UserPlus size={20} />}
              label="Novos no mês" value={formatNumber(data.monthly)}
              hint={`${formatNumber(data.weekly)} nos últimos 7 dias`}
            />
            <KpiCard
              tone="violet" icon={<BadgeCheck size={20} />}
              label="Clientes (compraram)" value={formatNumber(data.customers)}
              hint={`${formatPercent(data.customers, data.total)} da base`}
            />
            <KpiCard
              tone="amber" icon={<Cake size={20} />} href="/dashboard/aniversarios"
              label="Aniversariantes do mês" value={formatNumber(data.birthdays.month_total)}
              hint={`${formatNumber(data.birthdays.today_total)} fazem aniversário hoje`}
            />
            {data.interactionsTotal > 0 ? (
              <KpiCard
                tone="teal" icon={<Activity size={20} />}
                label="Clientes ativos (90 dias)" value={formatNumber(data.active90d)}
                hint="com interação registrada"
              />
            ) : (
              <KpiCard
                tone="teal" icon={<MessageCircleHeart size={20} />} href="/dashboard/leads"
                label="Leads para atender" value={hotLeads ? formatNumber(hotLeads.length) : "…"}
                hint="responderam ao WhatsApp"
              />
            )}
          </>
        )}
      </div>

      {/* Crescimento + funil */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {data ? <GrowthChart data={data.byMonth} year={now.getFullYear()} /> : <Skeleton className="h-[330px]" />}
        </div>
        {data ? <FunnelCard data={data.funnel} /> : <Skeleton className="h-[330px]" />}
      </div>

      {/* Recentes + aniversariantes de hoje */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {data ? <RecentClientsTable clients={data.recent} onOpen={open} /> : <Skeleton className="h-[300px]" />}
        </div>
        {data ? (
          <TodayBirthdays
            sample={data.birthdays.today}
            todayTotal={data.birthdays.today_total}
            monthTotal={data.birthdays.month_total}
            onOpen={open}
          />
        ) : <Skeleton className="h-[300px]" />}
      </div>

      {/* Cidades + leads */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {data ? <CityBars data={data.byCity} /> : <Skeleton className="h-[340px]" />}
        </div>
        <HotLeadsCard leads={hotLeads} />
      </div>

      {showCreate && (
        <ClientCreateModal onClose={() => setShowCreate(false)} onCreated={notifyDataChanged} />
      )}
      {modal}
    </>
  );
}
