"use client";

// Autocompletar de cidade do cadastro público (visual claro, 2026-12-01). Comportamento
// inalterado: sugestões vêm do hook (lista local → cache → IBGE); só vale cidade escolhida.
import { Check, AlertTriangle } from "lucide-react";

interface Props {
  id?: string;
  value: string; valid: boolean;
  suggestions: string[]; showSuggestions: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void; onSelect: (nome: string) => void;
  cacheSource?: 'static' | 'cache' | 'api' | null;
  onRefreshCache?: () => void;
}

export function CityAutocomplete({ id = "city", value, valid, suggestions, showSuggestions, onChange, onBlur, onSelect, cacheSource, onRefreshCache }: Props) {
  const open = showSuggestions && suggestions.length > 0;
  return (
    <div className="relative">
      <input
        id={id}
        className={`h-12 w-full rounded-xl border bg-white px-4 pr-11 text-base text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
          valid ? "border-emerald-500 focus:ring-emerald-500/30" : "border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/30"
        }`}
        placeholder="Ex.: Rio de Janeiro"
        type="text" value={value} onChange={onChange} onBlur={onBlur}
        required autoComplete="off" aria-autocomplete="list" aria-expanded={open}
        aria-controls={`${id}-list`} role="combobox"
      />
      {value.length > 0 && (
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden>
          {valid
            ? <Check size={18} className="text-emerald-600" />
            : <AlertTriangle size={18} className="text-amber-500" />}
        </span>
      )}
      {open && (
        <ul id={`${id}-list`} role="listbox"
          className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
          {suggestions.map((nome) => (
            <li key={nome} role="option" aria-selected={false} onMouseDown={() => onSelect(nome)}
              className="cursor-pointer px-4 py-3 text-base text-slate-800 transition hover:bg-emerald-50">
              {nome}
            </li>
          ))}
          {onRefreshCache && cacheSource === 'cache' && (
            <li className="border-t border-slate-100 px-4 py-2">
              <button type="button" onMouseDown={onRefreshCache}
                className="text-xs text-slate-400 transition-colors hover:text-slate-600">
                Não achou sua cidade? Atualizar lista
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
