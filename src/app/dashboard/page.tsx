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

type BirthdayRow = { id: string; name: string; birth_date: string; phone?: string; city?: string; email?: string };

type DashboardData = {
  total: number;
  monthly: number;
  weekly: number;
  customers: number;
  active90d: number;
  interactionsTotal: number;
  birthdays: BirthdayRow[];
  recent: { id: string; name: string; email?: string; created_at?: string }[];
  byCity: { city: string; total: number }[];
  byMonth: { month: string; total: number }[];
  funnel: { novo: number; engajando: number; recorrente: number; vip: number; total: number } | null;
};

const settled = <T,>(r: PromiseSettledResult<T>) => (r.status === "fulfilled" ? r.value : null);

async function fetchDashboard(): Promise<DashboardData> {
  const r = await Promise.allSettled([
    apiFetch("/dashboard/total"),
    apiFetch("/dashboard/month"),
    apiFetch("/dashboard/week"),
    apiFetch("/dashboard/status"),
    apiFetch("/dashboard/birthdays"),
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
    birthdays: Array.isArray(birthdays) ? birthdays : [],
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

  // birth_date é data de calendário ("YYYY-MM-DD"): compara texto, sem fuso.
  const now = new Date();
  const todayKey = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const todayBirthdays = (data?.birthdays ?? []).filter((c) => c.birth_date?.slice(5, 10) === todayKey);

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
              label="Aniversariantes do mês" value={formatNumber(data.birthdays.length)}
              hint={`${formatNumber(todayBirthdays.length)} fazem aniversário hoje`}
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
          <TodayBirthdays today={todayBirthdays} monthTotal={data.birthdays.length} onOpen={(c) => open(c)} />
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
