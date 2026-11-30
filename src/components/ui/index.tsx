"use client";

// Componentes base do design system "Hybrid". Área de trabalho clara.
import Link from "next/link";
import type { ReactNode, ButtonHTMLAttributes } from "react";
import { initials } from "@/lib/format";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ── Card ─────────────────────────────────────────────────── */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-2xl bg-white border border-slate-200/80 shadow-sm", className)}>
      {children}
    </section>
  );
}

export function CardHeader({
  title, icon, subtitle, action,
}: { title: string; icon?: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
          {icon && <span className="text-emerald-600">{icon}</span>}
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-sm font-semibold text-emerald-600 hover:text-emerald-700 whitespace-nowrap">
      {children} →
    </Link>
  );
}

/* ── KPI ──────────────────────────────────────────────────── */
const KPI_TONES = {
  navy: "from-navy-800 to-navy-600",
  emerald: "from-emerald-700 to-emerald-500",
  violet: "from-violet-800 to-violet-500",
  amber: "from-amber-600 to-amber-400",
  teal: "from-slate-800 to-teal-600",
} as const;

export function KpiCard({
  label, value, hint, icon, tone, href,
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  icon: ReactNode;
  tone: keyof typeof KPI_TONES;
  href?: string;
}) {
  const body = (
    <div className={cx(
      "relative h-full overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-sm",
      KPI_TONES[tone],
      href && "transition hover:shadow-md hover:-translate-y-0.5",
    )}>
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" aria-hidden />
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">{icon}</div>
      <p className="relative mt-4 text-3xl font-bold tracking-tight tabular">{value}</p>
      <p className="relative mt-1 text-sm font-medium text-white/85">{label}</p>
      {hint && <p className="relative mt-2 text-xs text-white/70">{hint}</p>}
    </div>
  );
  return href ? <Link href={href} className="block h-full">{body}</Link> : body;
}

/* ── Button ───────────────────────────────────────────────── */
const BUTTON_VARIANTS = {
  primary: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
  secondary: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50",
  ghost: "text-slate-600 hover:bg-slate-100",
} as const;

export function Button({
  variant = "primary", className, children, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON_VARIANTS }) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition",
        "disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50",
        BUTTON_VARIANTS[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ── Badge ────────────────────────────────────────────────── */
const BADGE_TONES = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  blue: "bg-blue-50 text-blue-700 ring-blue-600/20",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/20",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
} as const;
export type BadgeTone = keyof typeof BADGE_TONES;

export function Badge({ tone = "slate", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap", BADGE_TONES[tone])}>
      {children}
    </span>
  );
}

/* ── Página ───────────────────────────────────────────────── */
export function PageHeader({
  title, subtitle, actions,
}: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description }: { icon?: ReactNode; title: string; description?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {icon && <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">{icon}</div>}
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cx("flex items-center justify-center py-10", className)}>
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-emerald-600" />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-xl bg-slate-200/70", className)} />;
}

/* ── Avatar ───────────────────────────────────────────────── */
const AVATAR_COLORS = ["bg-emerald-600", "bg-blue-600", "bg-violet-600", "bg-amber-500", "bg-rose-500", "bg-teal-600", "bg-navy-700"];

export function Avatar({ name, size = "md" }: { name?: string | null; size?: "sm" | "md" }) {
  const n = name ?? "";
  const color = AVATAR_COLORS[[...n].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <span className={cx(
      "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
      size === "sm" ? "h-7 w-7 text-[11px]" : "h-9 w-9 text-xs",
      color,
    )}>
      {initials(n)}
    </span>
  );
}
