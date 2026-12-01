"use client";

// Status do WhatsApp (GET /api/whatsapp/status): só LÊ o estado da instância na Evolution —
// não reconecta nem envia nada. sending_enabled vem da trava do backend (src/config/whatsapp.js).
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Smartphone, PauseCircle, PlayCircle, RefreshCw, Cake, MessageCircleHeart, ShieldCheck } from "lucide-react";
import apiFetch from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { Card, CardHeader, PageHeader, Button, Badge, Spinner } from "@/components/ui";

type Status = { connected: boolean; state?: string; instance?: string; error?: string; sending_enabled?: boolean };

const STATE_LABEL: Record<string, string> = {
  open: "Conectado",
  close: "Desconectado",
  connecting: "Conectando…",
};

export default function WhatsappPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = useCallback(() => apiFetch("/api/whatsapp/status") as Promise<Status>, []);

  useEffect(() => {
    let alive = true;
    fetchStatus()
      .then((s) => { if (alive) { setStatus(s); setCheckedAt(new Date().toISOString()); } })
      .catch((e) => { if (alive) setStatus({ connected: false, error: e.message }); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [fetchStatus]);

  function refresh() {
    setLoading(true);
    fetchStatus()
      .then((s) => { setStatus(s); setCheckedAt(new Date().toISOString()); })
      .catch((e) => setStatus({ connected: false, error: e.message }))
      .finally(() => setLoading(false));
  }

  const stateLabel = status?.error && !status.state
    ? "Sem resposta da Evolution API"
    : STATE_LABEL[status?.state ?? ""] ?? status?.state ?? "—";

  return (
    <>
      <PageHeader
        title="WhatsApp"
        subtitle="Situação da integração com a Evolution API"
        actions={
          <Button variant="secondary" onClick={refresh} disabled={loading}>
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Verificar agora
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Conexão do número" icon={<Smartphone size={18} />}
            subtitle={checkedAt ? `Verificado em ${formatDateTime(checkedAt, true)}` : undefined} />
          <div className="px-5 pb-5">
            {!status ? <Spinner /> : (
              <div className="flex items-center gap-4">
                <span className={`h-3 w-3 shrink-0 rounded-full ${status.connected ? "bg-emerald-500" : "bg-rose-500"}`} aria-hidden />
                <div>
                  <p className="text-xl font-bold text-slate-900">{stateLabel}</p>
                  <p className="text-sm text-slate-500">
                    Instância {status.instance ?? "—"}
                    {status.state && <> · estado <code className="rounded bg-slate-100 px-1 text-xs">{status.state}</code></>}
                  </p>
                </div>
              </div>
            )}
            {status && !status.connected && (
              <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Para conectar é preciso escanear o QR code no painel da Evolution API. A reconexão
                está adiada por decisão da gestão até a Central de Campanhas.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Envios automáticos" icon={status?.sending_enabled ? <PlayCircle size={18} /> : <PauseCircle size={18} />} />
          <div className="px-5 pb-5">
            {!status ? <Spinner /> : status.sending_enabled ? (
              <Badge tone="emerald">Ativos</Badge>
            ) : (
              <>
                <Badge tone="amber">Suspensos</Badge>
                <p className="mt-3 text-sm text-slate-600">
                  Nenhuma mensagem é enviada pelo sistema — nem aniversários, nem respostas
                  automáticas — mesmo que o número seja reconectado. Os envios voltarão pela
                  futura <b>Central de Campanhas</b>, com fila, limites, proteção contra duplicidade
                  e respeito a descadastramentos.
                </p>
                <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck size={14} className="text-emerald-600" /> Trava no código do servidor: religar exige alteração revisada.
                </p>
              </>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="O que continua funcionando" />
        <ul className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-2">
          <li>
            <Link href="/dashboard/aniversarios" className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40">
              <Cake size={20} className="text-emerald-600" />
              <span><b className="block text-sm text-slate-800">Aniversariantes</b><span className="text-xs text-slate-500">Identificação diária e lista por mês</span></span>
            </Link>
          </li>
          <li>
            <Link href="/dashboard/leads" className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40">
              <MessageCircleHeart size={20} className="text-emerald-600" />
              <span><b className="block text-sm text-slate-800">Leads para atender</b><span className="text-xs text-slate-500">Contato manual pelo botão “Atender”</span></span>
            </Link>
          </li>
        </ul>
      </Card>
    </>
  );
}
