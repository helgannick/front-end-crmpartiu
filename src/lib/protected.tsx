"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export type CurrentUser = { id: string; email: string; role?: string };
const UserContext = createContext<CurrentUser | null>(null);

/** Usuário logado (vem do mesmo /auth/me que protege a rota — sem chamada extra). */
export const useCurrentUser = () => useContext(UserContext);

export default function Protected({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/auth/me`, { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) return router.push("/auth/login");
        const data = await res.json().catch(() => null);
        setUser(data?.user ?? null);
        setChecking(false);
      })
      .catch(() => router.push("/auth/login"));
  }, [router]);

  if (checking) return null;

  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}
