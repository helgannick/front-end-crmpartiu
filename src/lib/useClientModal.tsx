"use client";

// Abre a ficha do cliente (ClientModal) a partir de qualquer lista. Listas que só têm
// id/nome (ex.: /dashboard/recent) passam o id e a ficha completa é buscada aqui.
import { useCallback, useState } from "react";
import ClientModal, { type Client } from "@/components/ClientModal";
import apiFetch from "@/lib/api";

export function useClientModal(onUpdated?: () => void) {
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(false);

  const open = useCallback(async (c: Client | string) => {
    if (typeof c !== "string") return setClient(c);
    setLoading(true);
    try {
      setClient(await apiFetch(`/clients/${c}`));
    } catch (err) {
      console.error("Erro ao carregar cliente", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const modal = (
    <>
      <ClientModal client={client} onClose={() => setClient(null)} onUpdated={onUpdated} />
      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/30">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/30 border-t-white" />
        </div>
      )}
    </>
  );

  return { open, modal };
}
