"use client";

import type { BirthdayClient, Client } from "../../../@/types/client";
import { useEffect, useState } from "react";
import Protected from "@/lib/protected";
import apiFetch from "@/lib/api";

import Header from "@/components/Header";
import DashboardCards from "@/components/DashboardCards";
import DashboardQuickStats from "@/components/DashboardQuickStats";
import BirthdayList from "@/components/BirthdayList";
import RecentClients from "@/components/RecentClients";
import ClientsByCityChart from "@/components/ClientsByCityChart";
import ClientCreateModal from "@/components/ClientCreateModal";
import ImportClientsModal from "@/components/ImportClientsModal";
import ConversionFunnelChart from "@/components/ConversionFunnelChart";
import TopSourcesPieChart from "@/components/TopSourcesPieChart";
import BirthdayPanel from "@/components/BirthdayPanel";
import HotLeadsList from "@/components/HotLeadsList";

interface CityStats { city: string; total: number; }

// Abas "Engajamento" e "Retenção" ocultas (decisão de 2026-11-30): dependem da tabela
// `interactions`, que está vazia — mostravam gráficos vazios e "100% inativos".
// Os componentes (EngagementTrendChart, InactiveClientsList, RetentionCohortHeatmap) e os
// endpoints continuam existindo; reexibir quando houver interações registradas.
const TABS = ["Visão Geral", "Aniversários", "Conversão"] as const;
type Tab = typeof TABS[number];

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [advancedLoading, setAdvancedLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("Visão Geral");

  const [stats, setStats] = useState({
    total: 0, weekly: 0, monthly: 0,
    birthdays: [] as BirthdayClient[], recent: [] as Client[],
    customers: 0, active90d: 0, interactionsTotal: 0,
  });
  const [clientsByCity, setClientsByCity] = useState<CityStats[]>([]);

  const [hotLeads, setHotLeads] = useState<any[]>([]);
  const [funnel, setFunnel] = useState<any>(null);
  const [sources, setSources] = useState<any[]>([]);

  const loadStats = async () => {
    try {
      const results = await Promise.allSettled([
        apiFetch("/dashboard/total"),
        apiFetch("/dashboard/week"),
        apiFetch("/dashboard/month"),
        apiFetch("/dashboard/birthdays"),
        apiFetch("/dashboard/recent"),
        apiFetch("/dashboard/status"),
        apiFetch("/dashboard/clients-by-city"),
        apiFetch("/dashboard/hot-leads"),
      ]);

      const [total, weekly, monthly, birthdays, recent, status, byCity, hotLeadsData] =
        results.map((r) => r.status === "fulfilled" ? r.value : null);

      setStats({
        total: total?.total ?? 0,
        weekly: weekly?.new_clients_week ?? 0,
        monthly: monthly?.new_clients_month ?? 0,
        birthdays: Array.isArray(birthdays) ? birthdays : [],
        recent: Array.isArray(recent) ? recent : [],
        customers: status?.customers ?? 0,
        active90d: status?.active_90d ?? 0,
        interactionsTotal: status?.interactions_total ?? 0,
      });

      const normalizedByCity: CityStats[] = (() => {
        if (Array.isArray(byCity)) return byCity;
        if (Array.isArray(byCity?.data)) return byCity.data;
        return [];
      })();
      setClientsByCity(normalizedByCity);
      setHotLeads(Array.isArray(hotLeadsData) ? hotLeadsData : []);
    } catch (err) {
      console.error("Erro ao carregar dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadAdvanced = async () => {
    setAdvancedLoading(true);
    try {
      const [f, s] = await Promise.all([
        apiFetch("/dashboard/conversion-funnel"),
        apiFetch("/dashboard/top-sources"),
      ]);
      setFunnel(f);
      setSources(Array.isArray(s) ? s : []);
    } catch (err) {
      console.error("Erro ao carregar métricas avançadas:", err);
    } finally {
      setAdvancedLoading(false);
    }
  };

  useEffect(() => { loadStats(); }, []);

  useEffect(() => {
    if (activeTab === "Conversão") loadAdvanced();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  return (
    <Protected>
      <Header />

      <div className="min-h-screen p-8 pt-24 bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white">
        {loading ? (
          <div className="flex items-center justify-center h-[70vh]">
            <div className="w-14 h-14 border-[4px] border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h1 className="text-4xl font-extrabold tracking-tight">Dashboard</h1>
              <div className="flex gap-2">
                <button onClick={() => setShowImportModal(true)}
                  className="rounded-lg bg-white/10 hover:bg-white/20 px-4 py-2 font-semibold text-sm">
                  Importar planilha
                </button>
                <button onClick={() => setShowCreateModal(true)}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 font-semibold">
                  + Novo cliente
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 mb-8 bg-white/5 rounded-xl p-1 w-fit">
              {TABS.map((tab) => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeTab === tab ? "bg-white/20 text-white" : "text-white/50 hover:text-white/80"
                  }`}>
                  {tab}
                </button>
              ))}
            </div>

            {/* ── TAB: Visão Geral ── */}
            {activeTab === "Visão Geral" && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                  <DashboardCards total={stats.total} week={stats.weekly} month={stats.monthly} />
                </div>
                <DashboardQuickStats
                  total={stats.total}
                  customers={stats.customers}
                  active90d={stats.active90d}
                  interactionsTotal={stats.interactionsTotal}
                  birthdays={stats.birthdays.length}
                  recent={stats.recent.length}
                  onBirthdaysClick={() => setActiveTab("Aniversários")}
                  onRecentClick={() =>
                    document.getElementById("recent-clients")?.scrollIntoView({ behavior: "smooth" })
                  }
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                  <BirthdayList clients={stats.birthdays} onUpdated={loadStats} />
                  <div id="recent-clients"><RecentClients clients={stats.recent} /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                  <ClientsByCityChart data={clientsByCity} />
                  <HotLeadsList leads={hotLeads} />
                </div>
              </>
            )}

            {/* ── TAB: Aniversários ── */}
            {activeTab === "Aniversários" && <BirthdayPanel />}

            {/* ── TABS AVANÇADAS ── */}
            {activeTab === "Conversão" && (
              <>
                {advancedLoading ? (
                  <div className="flex items-center justify-center h-[40vh]">
                    <div className="w-10 h-10 border-[3px] border-white/20 border-t-white rounded-full animate-spin" />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <ConversionFunnelChart data={funnel} />
                      <TopSourcesPieChart data={sources} />
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}

        {showCreateModal && (
          <ClientCreateModal onClose={() => setShowCreateModal(false)} onCreated={loadStats} />
        )}
        {showImportModal && (
          <ImportClientsModal onClose={() => setShowImportModal(false)} onImported={loadStats} />
        )}
      </div>
    </Protected>
  );
}
