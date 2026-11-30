"use client";

import { PageHeader } from "@/components/ui";
import { HotLeadsCard } from "@/components/dashboard/widgets";
import { useShell } from "@/components/layout/AppShell";

export default function LeadsPage() {
  const { hotLeads } = useShell();
  return (
    <>
      <PageHeader
        title="Leads para atender"
        subtitle="Clientes que responderam à mensagem de aniversário deste ano e ainda não converteram"
      />
      <HotLeadsCard leads={hotLeads} limit={Number.MAX_SAFE_INTEGER} />
    </>
  );
}
