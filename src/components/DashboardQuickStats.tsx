"use client";

import { motion } from "framer-motion";
import { Users, BadgeCheck, Cake, Clock } from "lucide-react";
import Link from "next/link";

type StatProps = {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  onClick?: () => void;
  href?: string;
};

function StatCard({ label, value, icon, color, onClick, href }: StatProps) {
  const inner = (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`p-4 rounded-xl bg-zinc-900/40 border border-zinc-700
        flex items-center gap-3 hover:bg-zinc-900/70 transition
        ${onClick || href ? "cursor-pointer" : ""}`}
    >
      <div className={`p-2 rounded-lg bg-${color}/20 text-${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-zinc-400">{label}</p>
        <p className="text-xl font-semibold">{value}</p>
      </div>
    </motion.div>
  );

  if (href) return <Link href={href}>{inner}</Link>;
  if (onClick) return <button className="text-left w-full" onClick={onClick}>{inner}</button>;
  return inner;
}

// "Clientes ativos" = interação registrada nos últimos 90 dias. Enquanto a tabela de
// interações estiver vazia (não há tela para registrá-las), o número não tem base e o card
// mostra "Clientes cadastrados" — decisão do dono do produto em 2026-11-30.
export default function DashboardQuickStats({
  total,
  customers,
  active90d,
  interactionsTotal,
  birthdays,
  recent,
  onBirthdaysClick,
  onRecentClick,
}: {
  total: number;
  customers: number;
  active90d: number;
  interactionsTotal: number;
  birthdays: number;
  recent: number;
  onBirthdaysClick?: () => void;
  onRecentClick?: () => void;
}) {
  const hasInteractions = interactionsTotal > 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-8">

      <StatCard
        label="Clientes (compraram)"
        value={customers}
        icon={<BadgeCheck size={22} />}
        color="green-400"
      />

      <StatCard
        label={hasInteractions ? "Clientes ativos (90 dias)" : "Clientes cadastrados"}
        value={hasInteractions ? active90d : total}
        icon={<Users size={22} />}
        color="blue-400"
        href="/dashboard/clients"
      />

      <StatCard
        label="Aniversariantes"
        value={birthdays}
        icon={<Cake size={22} />}
        color="pink-400"
        onClick={onBirthdaysClick}
      />

      <StatCard
        label="Recentes"
        value={recent}
        icon={<Clock size={22} />}
        color="purple-400"
        onClick={onRecentClick}
      />

    </div>
  );
}
