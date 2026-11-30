"use client";

// Painel da automação de aniversários (GET /api/birthday/panel).
// D-7 e D-0 aqui são o PÚBLICO DA AUTOMAÇÃO: clientes do Rio de Janeiro com telefone.
// Envio automático suspenso (backend: src/config/whatsapp.js) — os botões de disparo foram
// removidos; os envios voltarão pela futura Central de Campanhas.
import { useCallback, useEffect, useState } from "react";
import { PauseCircle, RefreshCw, PartyPopper, CalendarClock } from "lucide-react";
import apiFetch from "@/lib/api";
import { formatNumber, formatPhone, whatsappLink } from "@/lib/format";
import { Card, CardHeader, Badge, EmptyState, Spinner, Button, Avatar, type BadgeTone } from "@/components/ui";

type MessageStatus = {
  status: "pending_reply" | "sending" | "sent" | "failed" | "expired";
  campaign: string;
} | null;

type PanelClient = {
  id: string;
  name: string;
  phone?: string;
  birth_date?: string;
  bought_with_partiu?: boolean;
  birthday_converted_year?: number;
  messageStatus: MessageStatus;
};

type PanelData = {
  d7: { count: number; clients: PanelClient[] };
  d0: { count: number; clients: PanelClient[] };
  stats: { sentThisYear: number; convertedThisYear: number; year: number };
};

function statusOf(ms: MessageStatus, convertedYear: number | undefined, currentYear: number): [BadgeTone, string] {
  if (convertedYear === currentYear || ms?.campaign === "birthday_converted") return ["violet", "Convertido"];
  if (!ms) return ["slate", "Não enviado"];
  if (ms.status === "pending_reply") return ["amber", "Aguardando resposta"];
  if (ms.status === "sent") return ["blue", "Enviado"];
  if (ms.status === "failed") return ["red", "Falhou"];
  if (ms.status === "expired") return ["slate", "Expirado"];
  return ["slate", ms.status];
}

function Section({
  title, icon, clients, currentYear,
}: { title: string; icon: React.ReactNode; clients: PanelClient[]; currentYear: number }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader title={`${title} (${formatNumber(clients.length)})`} icon={icon} />
      {clients.length === 0 ? (
        <EmptyState title={`Nenhum aniversariante ${title.toLowerCase()}`} />
      ) : (
        <ul className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
          {clients.map((c) => {
            const [tone, label] = statusOf(c.messageStatus, c.birthday_converted_year, currentYear);
            return (
              <li key={c.id} className="flex items-center gap-3 px-5 py-2.5">
                <Avatar name={c.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{c.name}</p>
                  {c.phone && (
                    <a href={whatsappLink(c.phone)} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-slate-500 hover:text-emerald-600 tabular">
                      {formatPhone(c.phone)}
                    </a>
                  )}
                </div>
                <Badge tone={tone}>{label}</Badge>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export default function BirthdayPanel() {
  const [data, setData] = useState<PanelData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await apiFetch("/api/birthday/panel"));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading && !data) return <Card><Spinner /></Card>;
  if (!data) return <Card><EmptyState title="Erro ao carregar o painel de aniversários" /></Card>;

  const { d7, d0, stats } = data;
  const tiles = [
    { label: "Aniversário hoje", value: d0.count, tone: "text-rose-600" },
    { label: "Aniversário em 7 dias", value: d7.count, tone: "text-amber-600" },
    { label: `Mensagens enviadas em ${stats.year}`, value: stats.sentThisYear, tone: "text-blue-600" },
    { label: `Convertidos em ${stats.year}`, value: stats.convertedThisYear, tone: "text-violet-600" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center">
        <PauseCircle size={20} className="shrink-0 text-amber-600" />
        <p className="flex-1 text-sm text-amber-900">
          <b>Envios automáticos de WhatsApp suspensos.</b> A identificação de aniversariantes continua
          atualizada; os envios voltarão pela Central de Campanhas.
        </p>
        <Button variant="secondary" onClick={load} disabled={loading} className="shrink-0">
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Atualizar
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <Card key={t.label} className="p-5">
            <p className={`text-3xl font-bold tabular ${t.tone}`}>{formatNumber(t.value)}</p>
            <p className="mt-1 text-xs font-medium text-slate-500">{t.label}</p>
          </Card>
        ))}
      </div>
      <p className="-mt-3 text-xs text-slate-500">
        Público da automação: clientes do Rio de Janeiro com telefone cadastrado.
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Hoje" icon={<PartyPopper size={18} />} clients={d0.clients} currentYear={stats.year} />
        <Section title="Em 7 dias" icon={<CalendarClock size={18} />} clients={d7.clients} currentYear={stats.year} />
      </div>
    </div>
  );
}
