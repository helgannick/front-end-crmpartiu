"use client";

// Cadastro público (/register) — visual Hybrid (2026-12-01): marca em azul-marinho, formulário
// claro, verde nas ações. Lógica intacta em usePublicRegister (campos, máscaras, cidade via
// lista/IBGE, lista fixa de gêneros). Novidade: caixa OPCIONAL de consentimento de WhatsApp,
// desmarcada por padrão (texto/versão em src/lib/consent.ts).
import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Cake, PartyPopper, ShieldCheck, Loader2, ChevronDown } from "lucide-react";
import { usePublicRegister } from "@/hooks/usePublicRegister";
import { SuccessModal } from "@/components/SuccessModal";
import { CityAutocomplete } from "@/components/CityAutocomplete";
import { WHATSAPP_CONSENT } from "@/lib/consent";

const INPUT =
  "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30";
const SELECT = `${INPUT} appearance-none pr-10`;

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={SELECT} />
      <ChevronDown size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
    </div>
  );
}

function Field({
  label, htmlFor, required, noTag, hint, children,
}: { label: string; htmlFor: string; required?: boolean; noTag?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}{" "}
        {noTag ? null : required
          ? <span className="text-emerald-600" aria-hidden>*</span>
          : <span className="font-normal text-slate-400">(opcional)</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</legend>
      {children}
    </fieldset>
  );
}

const PERKS = [
  { icon: <PartyPopper size={18} />, text: "Novidades e eventos em primeira mão" },
  { icon: <Cake size={18} />, text: "Seu aniversário vira motivo de surpresa" },
  { icon: <ShieldCheck size={18} />, text: "Ajuda a identificar quem está nos nossos grupos e evitar golpes" },
];

export default function PublicRegister() {
  const f = usePublicRegister();

  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <SuccessModal show={f.showModal} onClose={() => f.setShowModal(false)} />

      {/* Marca — faixa no celular, painel lateral no desktop */}
      <aside className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-700 px-6 pb-16 pt-10 text-white lg:flex lg:flex-col lg:justify-center lg:px-14 lg:py-16">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" aria-hidden />
        <div className="relative mx-auto max-w-md lg:mx-0">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.35 }}
            className="flex items-center gap-3">
            <Image src="/Logo-Partiu-Pra-Boa-foguete.svg" alt="Partiu Pra Boa" width={64} height={64} priority
              className="rounded-full bg-white/10 p-1" />
            <p className="text-xl font-bold">Partiu<span className="text-emerald-400">PraBoa</span></p>
          </motion.div>
          <h1 className="mt-6 text-3xl font-bold leading-tight sm:text-4xl">Faça seu cadastro</h1>
          <p className="mt-2 text-base text-white/75">Leva menos de um minuto.</p>
          <ul className="mt-6 hidden space-y-3 sm:block">
            {PERKS.map((p) => (
              <li key={p.text} className="flex items-start gap-3 text-sm text-white/85">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-emerald-300">{p.icon}</span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Formulário */}
      <main className="relative -mt-10 px-4 pb-10 lg:mt-0 lg:flex lg:items-center lg:px-10 lg:py-12">
        <motion.form
          onSubmit={f.register}
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: "easeOut" }}
          className="mx-auto w-full max-w-xl space-y-8 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-navy-900/5 sm:p-8"
        >
          {f.errorMessage && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {f.errorMessage}
            </div>
          )}

          <Section title="Seus dados">
            <Field label="Como devo te chamar?" htmlFor="name" required>
              <input id="name" name="name" autoComplete="name" className={INPUT} value={f.name}
                onChange={(e) => f.setName(e.target.value)} required />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Aniversário" htmlFor="birth" required>
                <input id="birth" name="bday" autoComplete="bday" className={INPUT} type="text" value={f.birth}
                  onChange={f.handleBirthChange} placeholder="DD/MM/AAAA" maxLength={10} inputMode="numeric" required />
              </Field>
              <Field label="WhatsApp" htmlFor="phone" required hint="Com DDD, só números">
                <input id="phone" name="tel" autoComplete="tel-national" className={INPUT} type="tel" inputMode="tel"
                  value={f.phone} onChange={f.handlePhoneChange} placeholder="21999999999" required />
              </Field>
            </div>

            <Field label="E-mail" htmlFor="email" required>
              <input id="email" name="email" autoComplete="email" className={INPUT} type="email" inputMode="email"
                value={f.email} onChange={(e) => f.setEmail(e.target.value)} required />
            </Field>

            <Field label="Cidade" htmlFor="city" required hint="Digite e escolha uma cidade da lista">
              <CityAutocomplete value={f.city} valid={f.cityValid} suggestions={f.citySuggestions}
                showSuggestions={f.showSuggestions} onChange={f.handleCityChange}
                onBlur={f.handleCityBlur} onSelect={f.selectCity}
                cacheSource={f.citySource} onRefreshCache={f.handleRefreshCityCache} />
            </Field>
          </Section>

          <Section title="Sobre você">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Gênero" htmlFor="gender">
                <Select id="gender" value={f.gender} onChange={(e) => f.setGender(e.target.value)}>
                  <option value="">Selecione</option>
                  <option value="Feminino">Feminino</option>
                  <option value="Masculino">Masculino</option>
                  <option value="Não Quero Identificar">Não Quero Identificar</option>
                </Select>
              </Field>
              <Field label="Já comprou com a PARTIU?" htmlFor="bought" noTag>
                <Select id="bought" value={f.boughtWithPartiu} onChange={(e) => f.setBoughtWithPartiu(e.target.value)}>
                  <option value="NAO">Não</option>
                  <option value="SIM">Sim</option>
                </Select>
              </Field>
            </div>
          </Section>

          <Section title="Seus rolês">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Evento favorito" htmlFor="favorite">
                <input id="favorite" className={INPUT} value={f.favoriteEvent} onChange={(e) => f.setFavoriteEvent(e.target.value)} />
              </Field>
              <Field label="Último evento que foi" htmlFor="last">
                <input id="last" className={INPUT} value={f.lastEvent} onChange={(e) => f.setLastEvent(e.target.value)} />
              </Field>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">
                Gêneros musicais <span className="font-normal text-slate-400">(opcional)</span>
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Gêneros musicais">
                {f.genresList.map((g) => {
                  const active = f.musicGenres.includes(g.id);
                  return (
                    <button type="button" key={g.id} onClick={() => f.toggleGenre(g.id)} aria-pressed={active}
                      className={`min-h-11 rounded-full border px-4 text-sm font-medium transition ${
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                          : "border-slate-300 bg-white text-slate-600 hover:border-emerald-400 hover:text-emerald-700"
                      }`}>
                      {g.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <Field label="Instagram" htmlFor="instagram">
              <input id="instagram" className={INPUT} value={f.instagramHandle} autoCapitalize="none" autoCorrect="off"
                onChange={(e) => f.setInstagramHandle(e.target.value)} placeholder="@seuperfil" />
            </Field>
          </Section>

          {/* Consentimento (LGPD) — opcional e desmarcado por padrão */}
          <label htmlFor="consent"
            className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-emerald-300">
            <input id="consent" type="checkbox" checked={f.marketingConsent}
              onChange={(e) => f.setMarketingConsent(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-emerald-600" />
            <span className="text-sm leading-relaxed text-slate-700">{WHATSAPP_CONSENT.text}</span>
          </label>

          <motion.button whileTap={{ scale: 0.98 }} type="submit" disabled={f.loading}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60">
            {f.loading ? <><Loader2 size={18} className="animate-spin" /> Enviando…</> : "Cadastrar"}
          </motion.button>
        </motion.form>
      </main>
    </div>
  );
}
