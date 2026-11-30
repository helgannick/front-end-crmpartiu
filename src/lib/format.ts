// Formatação padrão do CRM (pt-BR).

export const formatNumber = (n: number | null | undefined) =>
  typeof n === "number" ? n.toLocaleString("pt-BR") : "—";

export function formatPercent(part: number, total: number, digits = 1) {
  if (!total) return "0%";
  return `${((part / total) * 100).toLocaleString("pt-BR", { maximumFractionDigits: digits })}%`;
}

/** Data de calendário vinda do banco ("YYYY-MM-DD"), sem conversão de fuso. */
export function formatBirthDate(date?: string | null, withYear = false) {
  if (!date) return "—";
  const [y, m, d] = date.slice(0, 10).split("-");
  return withYear ? `${d}/${m}/${y}` : `${d}/${m}`;
}

/** Timestamp (created_at etc.) no fuso do navegador. */
export function formatDateTime(ts?: string | null, withTime = false) {
  if (!ts) return "—";
  return new Date(ts).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function initials(name?: string | null) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Telefone brasileiro legível: (21) 98765-4321. Mantém o original se não reconhecer. */
export function formatPhone(phone?: string | null) {
  if (!phone) return "—";
  const d = phone.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return phone;
}

export const whatsappLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

export const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];
