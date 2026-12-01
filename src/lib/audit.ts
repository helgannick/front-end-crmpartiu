// Tradução dos registros de audit_logs (histórico de atividades) para texto legível.
// O backend guarda só o mínimo (ver backend src/services/auditService.js):
//   INSERT → { name } | { restored: true } · UPDATE → campos alterados · DELETE → { name }
import apiFetch from "@/lib/api";
import { formatBirthDate, formatPhone } from "@/lib/format";
import type { BadgeTone } from "@/components/ui";

export type AuditLog = {
  id: string;
  table_name: string;
  record_id: string | null;
  action: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  user_email: string | null;
  created_at: string;
  record_name?: string | null;
  record_deleted?: boolean;
};

export type AuditPage = { total: number; page: number; limit: number; data: AuditLog[] };

/** Erro 503 AUDIT_UNAVAILABLE = tabela ainda não criada (migration 006). */
export const isAuditUnavailable = (e: unknown) => (e as { status?: number })?.status === 503;

export function fetchAuditLogs(params: { page?: number; limit?: number; action?: string }) {
  const q = new URLSearchParams({ table: "clients" });
  if (params.page) q.set("page", String(params.page));
  if (params.limit) q.set("limit", String(params.limit));
  if (params.action) q.set("action", params.action);
  return apiFetch(`/audit/logs?${q}`) as Promise<AuditPage>;
}

const FIELD_LABELS: Record<string, string> = {
  name: "Nome", email: "Email", phone: "Telefone", city: "Cidade", gender: "Gênero",
  birth_date: "Nascimento", instagram: "Instagram", lead_source: "Origem",
  bought_with_partiu: "Comprou com a Partiu", contacted: "Contactado",
  favorite_event_id: "Evento favorito", birthday_converted_year: "Conversão de aniversário",
  deleted_at: "Exclusão",
  last_event: "Último evento registrado",
  genre_added: "Gênero adicionado",
};

function formatValue(field: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "vazio";
  if (typeof v === "boolean") return v ? "sim" : "não";
  if (field === "phone") return formatPhone(String(v));
  if (field === "birth_date") return formatBirthDate(String(v), true);
  if (field === "favorite_event_id") return "alterado";
  return String(v);
}

export type AuditChange = { field: string; label: string; from: string; to: string };

export function describeAudit(log: AuditLog): { title: string; tone: BadgeTone; changes: AuditChange[] } {
  if (log.action === "INSERT" && log.new_values?.restored) return { title: "Restaurado da lixeira", tone: "violet", changes: [] };
  if (log.action === "INSERT") return { title: "Cliente cadastrado", tone: "emerald", changes: [] };
  if (log.action === "DELETE") return { title: "Cliente excluído", tone: "red", changes: [] };
  if (log.action === "UPDATE") {
    const changes = Object.keys(log.new_values ?? {}).map((field) => ({
      field,
      label: FIELD_LABELS[field] ?? field,
      from: formatValue(field, log.old_values?.[field]),
      to: formatValue(field, log.new_values?.[field]),
    }));
    return { title: changes.length ? "Dados alterados" : "Ficha salva sem alterações", tone: "blue", changes };
  }
  return { title: log.action, tone: "slate", changes: [] };
}

export const actorLabel = (log: AuditLog) => log.user_email ?? "Cadastro público / sistema";
