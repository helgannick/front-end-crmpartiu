"use client";

// Estrutura comum das telas autenticadas: sidebar azul-marinho + topbar + área clara.
//
// A sidebar só lista módulos que funcionam de ponta a ponta (decisão do dono, 2026-11-30):
// Campanhas, Tarefas, Segmentação, Histórico de atividades, Usuários e Integrações ficam de
// fora até existirem de verdade.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, Cake, MessageCircleHeart, BarChart3, Upload, Smartphone, Trash2, History,
  Menu, X, Search, Bell, LogOut, Loader2,
} from "lucide-react";
import apiFetch from "@/lib/api";
import { logout } from "@/lib/auth";
import { useCurrentUser } from "@/lib/protected";
import { notifyDataChanged, useOnDataChanged } from "@/lib/dataEvents";
import ImportClientsModal from "@/components/ImportClientsModal";

export type HotLead = { id: string; name: string; phone?: string; birth_date?: string; contacted_at: string };

// Dados que a estrutura já carrega e as páginas reaproveitam (evita chamadas duplicadas —
// o backend limita 100 requisições / 15 min por IP).
type ShellData = { hotLeads: HotLead[] | null; reloadHotLeads: () => void; openImport: () => void };
const ShellContext = createContext<ShellData>({ hotLeads: null, reloadHotLeads: () => {}, openImport: () => {} });
export const useShell = () => useContext(ShellContext);

type NavItem = { href: string; label: string; icon: ReactNode; badge?: number };
type NavGroup = { title?: string; items: NavItem[] };

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const email = useCurrentUser()?.email ?? null;
  const [hotLeadList, setHotLeadList] = useState<HotLead[] | null>(null);
  const hotLeads = hotLeadList?.length ?? 0;
  const [search, setSearch] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const loadHotLeads = useCallback(() => {
    apiFetch("/dashboard/hot-leads")
      .then((d) => setHotLeadList(Array.isArray(d) ? d : []))
      .catch(() => setHotLeadList([]));
  }, []);

  useEffect(() => { loadHotLeads(); }, [loadHotLeads]);
  useOnDataChanged(loadHotLeads);

  const groups: NavGroup[] = [
    { items: [{ href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> }] },
    {
      title: "Relacionamento",
      items: [
        { href: "/dashboard/clients", label: "Clientes", icon: <Users size={18} /> },
        { href: "/dashboard/aniversarios", label: "Aniversariantes", icon: <Cake size={18} /> },
        { href: "/dashboard/leads", label: "Leads para atender", icon: <MessageCircleHeart size={18} />, badge: hotLeads },
        { href: "/dashboard/historico", label: "Histórico", icon: <History size={18} /> },
      ],
    },
    {
      title: "Comunicação",
      items: [{ href: "/dashboard/whatsapp", label: "WhatsApp", icon: <Smartphone size={18} /> }],
    },
    {
      title: "Gestão",
      items: [{ href: "/dashboard/relatorios", label: "Relatórios", icon: <BarChart3 size={18} /> }],
    },
    {
      title: "Sistema",
      items: [{ href: "/dashboard/lixeira", label: "Lixeira", icon: <Trash2 size={18} /> }],
    },
  ];

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname?.startsWith(href);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/dashboard/clients?search=${encodeURIComponent(q)}` : "/dashboard/clients");
  }

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-navy-900 text-slate-300">
      {/* Marca */}
      <div className="flex items-center gap-3 px-5 py-5">
        <Image src="/Logo-Partiu-Pra-Boa-foguete.svg" width={38} height={38} alt="" className="rounded-full bg-white/5" />
        <div className="leading-tight">
          <p className="text-[17px] font-bold text-white">
            Partiu<span className="text-emerald-400">PraBoa</span>
          </p>
          <p className="text-xs font-medium text-slate-400">CRM</p>
        </div>
      </div>

      {/* Navegação */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Principal">
        {groups.map((g, gi) => (
          <div key={gi}>
            {g.title && (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{g.title}</p>
            )}
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                        active ? "bg-emerald-600 text-white shadow-sm" : "hover:bg-white/5 hover:text-white",
                      )}
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {!!item.badge && (
                        <span className={cx(
                          "rounded-full px-2 py-0.5 text-[11px] font-bold tabular",
                          active ? "bg-white/20 text-white" : "bg-emerald-500 text-white",
                        )}>
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
              {g.title === "Gestão" && (
                <li>
                  <button
                    onClick={() => { setDrawerOpen(false); setImportOpen(true); }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-white/5 hover:text-white"
                  >
                    <Upload size={18} />
                    <span className="flex-1">Importar contatos</span>
                  </button>
                </li>
              )}
            </ul>
          </div>
        ))}
      </nav>

      {/* Usuário */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
            {(email?.[0] ?? "?").toUpperCase()}
          </span>
          <Link href="/dashboard/conta" onClick={() => setDrawerOpen(false)} className="group min-w-0 flex-1" title="Minha conta / trocar senha">
            <p className="truncate text-sm font-medium text-white group-hover:text-emerald-300" title={email ?? undefined}>{email ?? "…"}</p>
            <p className="text-xs text-slate-500 group-hover:text-slate-300">Minha conta</p>
          </Link>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
            aria-label="Sair"
            title="Sair"
          >
            {loggingOut ? <Loader2 size={18} className="animate-spin" /> : <LogOut size={18} />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface">
      {/* Sidebar fixa (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>

      {/* Gaveta (celular/tablet) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl animate-fade-in">
            <button
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-5 z-10 rounded-lg p-1.5 text-slate-400 hover:text-white"
              aria-label="Fechar menu"
            >
              <X size={20} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setDrawerOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Abrir menu"
          >
            <Menu size={22} />
          </button>

          <form onSubmit={submitSearch} className="relative max-w-xl flex-1" role="search">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente por nome, email, telefone ou cidade…"
              aria-label="Buscar clientes"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </form>

          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/dashboard/leads"
              className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100"
              aria-label={`Leads para atender: ${hotLeads}`}
              title="Leads para atender"
            >
              <Bell size={20} />
              {hotLeads > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {hotLeads}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <ShellContext.Provider value={{ hotLeads: hotLeadList, reloadHotLeads: loadHotLeads, openImport: () => setImportOpen(true) }}>
            {children}
          </ShellContext.Provider>
        </main>
      </div>

      {importOpen && (
        <ImportClientsModal
          onClose={() => setImportOpen(false)}
          onImported={notifyDataChanged}
        />
      )}
    </div>
  );
}

