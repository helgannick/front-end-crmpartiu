"use client";

// Edição de cliente. Regras (correção de 2026-12-01):
// - Carrega a ficha COMPLETA (GET /clients/:id) antes de liberar o formulário: a lista e o
//   dashboard passam linhas sem gêneros/evento favorito. Antes o form começava com gêneros
//   vazios e, ao salvar, APAGAVA os gêneros do cliente (e o evento favorito).
// - Envia SÓ os campos alterados. Campo esvaziado → null (o backend limpa o valor).
//   Valores antigos fora do padrão (ex.: telefone formatado) não bloqueiam outras edições.
// - Gêneros só vão no payload se a seleção mudou.
import { useState, useEffect } from "react";
import apiFetch from "@/lib/api";

type Client = {
  id: string;
  name: string;
  email?: string;
  city?: string;
  phone?: string;
  birth_date?: string;
  lead_source?: string | null;
  favorite_event?: { id: string; name: string } | string | null;
  last_event?: { id: string; name: string } | string | null;
  favorite_event_id?: string | null;
  bought_with_partiu?: boolean | null;
  music_genres?: string[] | null;
  music_genre_other?: string | null;
  gender?: "Masculino" | "Feminino" | string | null;
  contacted?: boolean | null;
  client_music_genres?: { music_genres?: { id: string; name: string } | null }[] | null;
  client_events?: { attended_at?: string | null; events?: { id: string; name: string } | null }[] | null;
};

function toLabel(value: { name: string } | string | null | undefined): string {
  if (!value) return "";
  if (typeof value === "object") return value.name;
  return value;
}

const LEAD_SOURCES = ["Instagram", "Evento", "Cupom", "Grupo WhatsApp", "Outro"];

type Props = {
  client: Client;
  onCancel: () => void;
  onSaved: () => void;
  hideActions?: boolean;
};

// Último evento = presença mais recente em client_events (não há coluna last_event).
const latestEventName = (c: Client) =>
  [...(c.client_events ?? [])]
    .filter((e) => e.events?.name)
    .sort((a, b) => String(b.attended_at ?? "").localeCompare(String(a.attended_at ?? "")))[0]?.events?.name
  ?? toLabel(c.last_event);

const genreIdsOf = (c: Client) =>
  (c.client_music_genres ?? []).map((x) => x.music_genres?.id).filter((id): id is string => !!id);

/** Carrega a ficha completa e só então mostra o formulário. */
export default function ClientEditForm(props: Props) {
  const [full, setFull] = useState<Client | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    apiFetch(`/clients/${props.client.id}`)
      .then((c) => { if (alive) setFull(c); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [props.client.id]);

  if (!full && !failed) {
    return (
      <div className="flex items-center justify-center py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-white" />
      </div>
    );
  }
  // Sem a ficha completa: edita os demais campos, mas não mexe em gêneros (não sabemos os atuais).
  return <EditForm {...props} client={full ?? props.client} genresEditable={!!full} />;
}

const TEXT_FIELDS = [
  "name", "email", "city", "phone", "birth_date", "lead_source",
  "favorite_event", "last_event", "music_genre_other", "gender",
] as const;

function EditForm({
  client,
  onCancel,
  onSaved,
  hideActions = false,
  genresEditable,
}: Props & { genresEditable: boolean }) {
  const [genresList, setGenresList] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialGenres] = useState(() => genreIdsOf(client));

  const [initial] = useState(() => ({
    name: client.name || "",
    email: client.email || "",
    city: client.city || "",
    phone: client.phone || "",
    birth_date: client.birth_date || "",
    lead_source: client.lead_source || "",
    favorite_event: toLabel(client.favorite_event),
    last_event: latestEventName(client),
    bought_with_partiu: !!client.bought_with_partiu,
    music_genre_other: client.music_genre_other || "",
    gender: client.gender || "",
  }));

  const [form, setForm] = useState({
    name: client.name || "",
    email: client.email || "",
    city: client.city || "",
    phone: client.phone || "",
    birth_date: client.birth_date || "",
    lead_source: client.lead_source || "",
    favorite_event: toLabel(client.favorite_event),
    last_event: latestEventName(client),
    bought_with_partiu: !!client.bought_with_partiu,
    music_genres: genreIdsOf(client),
    music_genre_other: client.music_genre_other || "",
    gender: client.gender || "",
  });

  // Carrega gêneros musicais do backend
  useEffect(() => {
    async function loadGenres() {
      try {
        const data = await apiFetch("/music-genres");
        setGenresList(data || []);
      } catch (err) {
        console.error("Erro ao carregar gêneros", err);
      }
    }
    loadGenres();
  }, []);

  function toggleGenre(id: string) {
    setForm((prev) => ({
      ...prev,
      music_genres: prev.music_genres.includes(id)
        ? prev.music_genres.filter((g) => g !== id)
        : [...prev.music_genres, id],
    }));
  }

  const handleSave = async () => {
    // Monta o payload só com o que mudou. Vazio → null (limpa); nome/email vazios seguem como
    // texto para o backend responder com a mensagem de validação certa.
    const clean = (f: (typeof TEXT_FIELDS)[number], v: string) => {
      const t = v.trim();
      if (f === "phone") return t ? t.replace(/\D/g, "") : null;
      if (f === "name" || f === "email") return t;
      return t === "" ? null : t;
    };
    const body: Record<string, unknown> = {};
    for (const f of TEXT_FIELDS) {
      const before = clean(f, initial[f]);
      const after = clean(f, form[f]);
      if (after !== before) body[f] = after;
    }
    if (form.bought_with_partiu !== initial.bought_with_partiu) body.bought_with_partiu = form.bought_with_partiu;
    const sameGenres =
      form.music_genres.length === initialGenres.length &&
      form.music_genres.every((g) => initialGenres.includes(g));
    if (genresEditable && !sameGenres) body.music_genres = form.music_genres;

    if (Object.keys(body).length === 0) {
      onSaved(); // nada mudou
      return;
    }

    try {
      setLoading(true);
      await apiFetch(`/clients/${client.id}`, { method: "PUT", body });
      onSaved();
    } catch (err: unknown) {
      alert((err as Error)?.message || "Erro ao atualizar cliente");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">

      {/* Nome */}
      <input
        placeholder="Nome"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        className="w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
      />

      {/* Email */}
      <input
        placeholder="Email"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
      />

      {/* Cidade */}
      <input
        placeholder="Cidade"
        value={form.city}
        onChange={(e) => setForm({ ...form, city: e.target.value })}
        className="w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
      />

      {/* Telefone */}
      <input
        placeholder="Telefone"
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
        className="w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
      />

      {/* Data de Aniversário */}
      <div>
        <label className="text-xs text-white/50 mb-1 block">Data de aniversário</label>
        <input
          type="date"
          value={form.birth_date || ""}
          onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
          className="w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
        />
      </div>

      {/* Gênero */}
      <select
        value={form.gender}
        onChange={(e) => setForm({ ...form, gender: e.target.value })}
        className="w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
      >
        <option value="">Gênero (opcional)</option>
        <option value="Feminino">Feminino</option>
        <option value="Masculino">Masculino</option>
        <option value="Não Quero Identificar">Não Quero Identificar</option>
        {/* legado: cadastros anteriores à migration 007 gravavam 'Outro' */}
        {form.gender === "Outro" && <option value="Outro">Outro</option>}
      </select>

      {/* Origem do lead */}
      <select
        value={form.lead_source}
        onChange={(e) => setForm({ ...form, lead_source: e.target.value })}
        className="w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
      >
        <option value="">Origem do lead (opcional)</option>
        {LEAD_SOURCES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      {/* Evento favorito — texto livre, backend resolve o ID */}
      <input
        placeholder="Evento favorito (opcional)"
        value={form.favorite_event}
        onChange={(e) => setForm({ ...form, favorite_event: e.target.value })}
        className="w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
      />

      {/* Último evento — registra presença (client_events); apagar não remove histórico */}
      <div>
        <input
          placeholder="Último evento que foi (opcional)"
          value={form.last_event}
          onChange={(e) => setForm({ ...form, last_event: e.target.value })}
          className="w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
        />
        <p className="mt-1 text-xs text-white/40">
          Ao trocar, registra a presença do cliente nesse evento (data de hoje). Apagar o texto não remove presenças anteriores.
        </p>
      </div>

      {/* Comprou com PARTIU */}
      <label className="flex items-center gap-2 text-sm text-white/90">
        <input
          type="checkbox"
          checked={form.bought_with_partiu}
          onChange={(e) =>
            setForm({ ...form, bought_with_partiu: e.target.checked })
          }
        />
        Já comprou com a PARTIU?
      </label>

      {/* Gêneros musicais */}
      <div className="rounded-lg bg-black/20 border border-white/10 p-3">
        <p className="text-sm font-semibold mb-2 text-white">Gêneros musicais</p>
        {!genresEditable && (
          <p className="mb-2 text-xs text-amber-300">
            Não foi possível carregar os gêneros atuais — eles não serão alterados nesta edição.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {genresList.map((g) => {
            const active = form.music_genres.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                disabled={!genresEditable}
                onClick={() => toggleGenre(g.id)}
                className={`px-3 py-1 rounded-full text-xs border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                  active
                    ? "bg-blue-600 border-blue-500 text-white"
                    : "bg-transparent border-white/20 hover:bg-white/10 text-white"
                }`}
              >
                {g.name}
              </button>
            );
          })}
        </div>

        <input
          placeholder="Outro gênero (opcional)"
          value={form.music_genre_other}
          onChange={(e) =>
            setForm({ ...form, music_genre_other: e.target.value })
          }
          className="mt-3 w-full rounded-lg bg-black/30 border border-white/10 p-2 text-white"
        />
        <p className="mt-1 text-xs text-white/40">
          Gênero que não está na lista: é criado e adicionado aos gêneros do cliente.
        </p>
      </div>

      {/* Botão hidden para submit externo */}
      <button
        id="client-edit-submit"
        type="button"
        onClick={handleSave}
        disabled={loading}
        className="hidden"
      />

      {/* Ações */}
      {!hideActions && (
        <div className="flex gap-3 mt-6">
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 py-2 text-sm font-semibold disabled:opacity-50 text-white"
          >
            {loading ? "Salvando..." : "Salvar"}
          </button>

          <button
            onClick={onCancel}
            className="flex-1 rounded-lg bg-white/10 hover:bg-white/20 py-2 text-sm font-semibold text-white"
          >
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}