"use client";

// Relatórios com dado real. Engajamento, retenção e inativos continuam ocultos: dependem de
// `interactions`, que está vazia (decisão do dono, 2026-11-30).
import { useCallback, useEffect, useState } from "react";
import { Megaphone } from "lucide-react";
import apiFetch from "@/lib/api";
import { useOnDataChanged } from "@/lib/dataEvents";
import { formatNumber, formatPercent } from "@/lib/format";
import { Card, CardHeader, PageHeader, EmptyState, Skeleton } from "@/components/ui";
import { FunnelCard, CityBars } from "@/components/dashboard/widgets";

// conversion_rate do backend não é exibido: divide estágios que não são sequenciais
// (ex.: VIP = comprou, em qualquer estágio ÷ recorrentes) e induz a leitura errada.
type Funnel = { novo: number; engajando: number; recorrente: number; vip: number; total: number };
type Source = { source: string; count: number; percentage: number };

function SourcesCard({ data, total }: { data: Source[]; total: number }) {
  const max = data[0]?.count ?? 0;
  const missing = data.find((s) => s.source === "Não informado")?.count ?? 0;
  return (
    <Card className="h-full">
      <CardHeader
        title="Origem dos contatos"
        icon={<Megaphone size={18} />}
        subtitle="Top 5 valores do campo “origem do lead”"
      />
      <div className="space-y-3 px-5 pb-5 pt-1">
        {data.length === 0 ? <EmptyState title="Sem dados de origem" /> : data.map((s) => (
          <div key={s.source} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3">
            <p className="truncate text-sm text-slate-700">{s.source}</p>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${s.source === "Não informado" ? "bg-slate-300" : "bg-blue-500"}`}
                style={{ width: `max(${(s.count / max) * 100}%, 4px)` }} />
            </div>
            <p className="w-24 text-right text-sm font-semibold text-slate-900 tabular">
              {formatNumber(s.count)} <span className="text-xs font-normal text-slate-400">{s.percentage.toLocaleString("pt-BR")}%</span>
            </p>
          </div>
        ))}
        {missing > 0 && total > 0 && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {formatPercent(missing, total)} da base está sem origem informada — este gráfico mostra
            principalmente a falta do dado, não a origem real dos contatos.
          </p>
        )}
      </div>
    </Card>
  );
}

async function fetchReports() {
  const [f, s, c] = await Promise.allSettled([
    apiFetch("/dashboard/conversion-funnel"),
    apiFetch("/dashboard/top-sources"),
    apiFetch("/dashboard/clients-by-city"),
  ]);
  return {
    funnel: f.status === "fulfilled" ? (f.value as Funnel) : null,
    sources: s.status === "fulfilled" && Array.isArray(s.value) ? (s.value as Source[]) : [],
    cities: c.status === "fulfilled" && Array.isArray(c.value) ? (c.value as { city: string; total: number }[]) : [],
  };
}

export default function RelatoriosPage() {
  const [funnel, setFunnel] = useState<Funnel | null>(null);
  const [sources, setSources] = useState<Source[] | null>(null);
  const [cities, setCities] = useState<{ city: string; total: number }[] | null>(null);

  const apply = useCallback((r: Awaited<ReturnType<typeof fetchReports>>) => {
    setFunnel(r.funnel);
    setSources(r.sources);
    setCities(r.cities);
  }, []);

  useEffect(() => {
    let alive = true;
    fetchReports().then((r) => { if (alive) apply(r); });
    return () => { alive = false; };
  }, [apply]);
  const reload = useCallback(() => { fetchReports().then(apply); }, [apply]);
  useOnDataChanged(reload);

  return (
    <>
      <PageHeader title="Relatórios" subtitle="Indicadores calculados sobre a base inteira" />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {funnel || sources ? <FunnelCard data={funnel} showLink={false} /> : <Skeleton className="h-[330px]" />}
        {sources ? <SourcesCard data={sources} total={funnel?.total ?? 0} /> : <Skeleton className="h-[330px]" />}
      </div>

      <div className="mt-6">
        {cities ? <CityBars data={cities} limit={30} /> : <Skeleton className="h-[400px]" />}
      </div>
    </>
  );
}
