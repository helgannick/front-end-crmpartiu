"use client";

// Minha conta → trocar senha (POST /auth/change-password). O backend confirma a senha atual,
// troca e encerra as sessões em outros dispositivos (esta continua ativa).
import { useState } from "react";
import { KeyRound, Eye, EyeOff, Check, X, ShieldCheck, UserCircle2 } from "lucide-react";
import apiFetch from "@/lib/api";
import { useCurrentUser } from "@/lib/protected";
import { Card, CardHeader, PageHeader, Button } from "@/components/ui";

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30";

function PasswordInput({
  id, label, value, onChange, autoComplete,
}: { id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <input id={id} type={show ? "text" : "password"} value={value} autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)} className={inputCls} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Ocultar senha" : "Mostrar senha"}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-700">
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

export default function ContaPage() {
  const user = useCurrentUser();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Mesmas regras do backend (schemas/authSchema.js)
  const rules = [
    { ok: next.length >= 10, label: "Pelo menos 10 caracteres" },
    { ok: /[A-Za-z]/.test(next), label: "Pelo menos uma letra" },
    { ok: /[0-9]/.test(next), label: "Pelo menos um número" },
    { ok: next.length > 0 && next !== current, label: "Diferente da senha atual" },
    { ok: next.length > 0 && next === confirm, label: "Confirmação igual à nova senha" },
  ];
  const valid = current.length > 0 && rules.every((r) => r.ok) && next.length <= 72;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/auth/change-password", {
        method: "POST",
        body: { current_password: current, new_password: next },
      });
      setDone(true);
      setCurrent(""); setNext(""); setConfirm("");
    } catch (err: unknown) {
      setError((err as Error)?.message || "Não foi possível trocar a senha");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="Minha conta" subtitle="Dados de acesso ao CRM" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Usuário" icon={<UserCircle2 size={18} />} />
          <div className="px-5 pb-5">
            <p className="text-xs text-slate-500">Email de acesso</p>
            <p className="break-all text-sm font-medium text-slate-900">{user?.email ?? "—"}</p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Trocar senha" icon={<KeyRound size={18} />}
            subtitle="Use uma senha que você não usa em nenhum outro site" />
          <form onSubmit={submit} className="space-y-4 px-5 pb-5">
            {done && (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                <p><b>Senha alterada.</b> Os outros dispositivos conectados com a senha antiga foram desconectados; este continua ativo.</p>
              </div>
            )}
            <PasswordInput id="current" label="Senha atual" value={current} onChange={(v) => { setCurrent(v); setDone(false); }} autoComplete="current-password" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <PasswordInput id="next" label="Nova senha" value={next} onChange={(v) => { setNext(v); setDone(false); }} autoComplete="new-password" />
              <PasswordInput id="confirm" label="Confirmar nova senha" value={confirm} onChange={(v) => { setConfirm(v); setDone(false); }} autoComplete="new-password" />
            </div>
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {rules.map((r) => (
                <li key={r.label} className={`flex items-center gap-2 text-xs ${r.ok ? "text-emerald-700" : "text-slate-500"}`}>
                  {r.ok ? <Check size={14} /> : <X size={14} className="text-slate-300" />} {r.label}
                </li>
              ))}
            </ul>
            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>
            )}
            <div className="flex justify-end">
              <Button type="submit" disabled={!valid || saving}>
                <KeyRound size={16} /> {saving ? "Salvando…" : "Trocar senha"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
