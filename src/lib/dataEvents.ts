"use client";

// Avisa as telas abertas de que os dados mudaram (ex.: importação de planilha ou cadastro
// feitos a partir da sidebar), para recarregarem sem depender de estado compartilhado.
import { useEffect } from "react";

const EVENT = "crm:data-changed";

export function notifyDataChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export function useOnDataChanged(handler: () => void) {
  useEffect(() => {
    window.addEventListener(EVENT, handler);
    return () => window.removeEventListener(EVENT, handler);
  }, [handler]);
}
