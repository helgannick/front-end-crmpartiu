import type { ReactNode } from "react";
import Protected from "@/lib/protected";
import AppShell from "@/components/layout/AppShell";

// Todas as telas em /dashboard/* compartilham autenticação e a estrutura Hybrid.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Protected>
      <AppShell>{children}</AppShell>
    </Protected>
  );
}
