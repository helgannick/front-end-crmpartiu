import { useMemo, useRef, useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { MAJOR_CITIES } from "@/lib/cities";
import { getCachedCities, setCachedCities, clearCitiesCache } from "@/lib/cityCache";
import { WHATSAPP_CONSENT } from "@/lib/consent";

// `id` é o valor enviado ao backend (resolvido por nome em music_genres),
// `name` é o rótulo exibido no formulário público.
interface Genre { id: string; name: string; }
const currentYear = new Date().getFullYear();

export function usePublicRegister() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [cityValid, setCityValid] = useState(false);
  const [citySuggestions, setCitySuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const allCitiesRef = useRef<string[]>([]);
  const [citySource, setCitySource] = useState<'static' | 'cache' | 'api' | null>(null);
  const [phone, setPhone] = useState("");
  const [birth, setBirth] = useState("");
  const [birthdayDay, setBirthdayDay] = useState("");
  const [birthdayMonth, setBirthdayMonth] = useState("");
  const [birthdayYear, setBirthdayYear] = useState("");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [leadSource, setLeadSource] = useState("");
  const [favoriteEvent, setFavoriteEvent] = useState("");
  const [lastEvent, setLastEvent] = useState("");
  const [boughtWithPartiu, setBoughtWithPartiu] = useState("NAO");
  const [gender, setGender] = useState("");
  const [musicGenres, setMusicGenres] = useState<string[]>([]);
  // Consentimento de WhatsApp (LGPD): opcional e DESMARCADO por padrão
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Lista fixa do cadastro público — não vem de /music-genres de propósito
  const genresList: Genre[] = [
    { id: "Samba",                name: "Samba" },
    { id: "Pagode",               name: "Pagode" },
    { id: "Eletrônico",           name: "Musica Eletronica" },
    { id: "Sertanejo",            name: "Sertanejo" },
    { id: "Rap / Trap / HipHop",  name: "Rap / Trap / HipHop" },
    { id: "Funk",                 name: "Funk" },
  ];

  useEffect(() => {
    const cached = getCachedCities();
    if (cached) {
      allCitiesRef.current = cached;
      return;
    }
    fetch("https://servicodados.ibge.gov.br/api/v1/localidades/municipios?orderBy=nome")
      .then((r) => r.json())
      .then((data: { nome: string }[]) => {
        const names = data.map((m) => m.nome);
        allCitiesRef.current = names;
        setCachedCities(names);
      })
      .catch(console.error);
  }, []);

  const boughtBoolean = useMemo(() => boughtWithPartiu === "SIM", [boughtWithPartiu]);

  function resetForm() {
    setName(""); setEmail(""); setCity(""); setCityValid(false);
    setPhone(""); setBirth(""); setBirthdayDay(""); setBirthdayMonth("");
    setBirthdayYear(""); setInstagramHandle(""); setLeadSource("");
    setFavoriteEvent(""); setLastEvent(""); setBoughtWithPartiu("NAO");
    setGender(""); setMusicGenres([]); setMarketingConsent(false);
  }

  function validateAndNormalizeDate() {
    if (!birthdayDay || !birthdayMonth || !birthdayYear) {
      setErrorMessage("Informe dia, mês e ano do aniversário."); return null;
    }
    const d = Number(birthdayDay), m = Number(birthdayMonth), y = Number(birthdayYear);
    if (d < 1 || d > 31) { setErrorMessage("Dia inválido."); return null; }
    if (m < 1 || m > 12) { setErrorMessage("Mês inválido."); return null; }
    if (y < 1900 || y > currentYear) { setErrorMessage("Ano inválido."); return null; }
    // Data que existe de verdade (ex.: 31/02 não) e que não está no futuro
    const date = new Date(y, m - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
      setErrorMessage("Essa data não existe. Confira o dia e o mês."); return null;
    }
    if (date > new Date()) { setErrorMessage("A data de aniversário não pode estar no futuro."); return null; }
    return {
      day: String(d).padStart(2, "0"),
      month: String(m).padStart(2, "0"),
      year: String(y),
    };
  }

  async function register(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    if (!cityValid) { setErrorMessage("Selecione uma cidade válida da lista."); return; }
    if (phone.length < 10) { setErrorMessage("Informe o WhatsApp com DDD (10 ou 11 dígitos)."); return; }
    const normalized = validateAndNormalizeDate();
    if (!normalized) return;
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        name, email, city, phone,
        birth_date: `${normalized.year}-${normalized.month}-${normalized.day}`,
        bought_with_partiu: boughtBoolean,
        music_genres: musicGenres,
      };
      // Antes ia como "Instagram: [..]" e o backend descartava
      if (instagramHandle.trim()) body.instagram = instagramHandle.trim();
      body.marketing_consent = marketingConsent;
      body.consent_version = WHATSAPP_CONSENT.version;
      if (leadSource) body.lead_source = leadSource;
      if (favoriteEvent) body.favorite_event = favoriteEvent;
      if (lastEvent) body.last_event = lastEvent;
      if (gender) body.gender = gender;

      await apiFetch("/public/register", { method: "POST", body });
      resetForm();
      setShowModal(true);
    } catch (err: unknown) {
      const raw = err && typeof err === "object" && "message" in err
        ? String((err as { message?: unknown }).message)
        : "";
      setErrorMessage(friendlyError(raw));
    } finally {
      setLoading(false);
    }
  }

  function handleBirthChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    const numbers = value.replace(/\D/g, "");
    if (value.length < birth.length) {
      setBirth(value); setBirthdayDay(numbers.slice(0, 2));
      setBirthdayMonth(numbers.slice(2, 4)); setBirthdayYear(numbers.slice(4, 8));
      return;
    }
    const limited = numbers.slice(0, 8);
    const day = limited.slice(0, 2), month = limited.slice(2, 4), year = limited.slice(4, 8);
    let formatted = day;
    if (month) formatted = `${day}/${month}`;
    if (year) formatted = `${day}/${month}/${year}`;
    setBirth(formatted); setBirthdayDay(day); setBirthdayMonth(month); setBirthdayYear(year);
  }

  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>) {
    let value = e.target.value.replace(/\D/g, "");
    if (value.length > 11) value = value.slice(0, 11);
    setPhone(value);
  }

  function toggleGenre(id: string) {
    setMusicGenres((prev) => prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]);
  }

  function normalize(s: string) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function handleCityChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    setCity(value); setCityValid(false);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.length < 2) { setCitySuggestions([]); setShowSuggestions(false); setCitySource(null); return; }

    debounceRef.current = setTimeout(() => {
      const query = normalize(value);

      // 1. Lista estática de cidades principais — retorno instantâneo
      const staticResults = MAJOR_CITIES
        .filter((c) => normalize(c.nome).includes(query))
        .map((c) => c.nome);

      if (staticResults.length > 0) {
        setCitySuggestions(staticResults.slice(0, 8));
        setShowSuggestions(true);
        setCitySource('static');
        return;
      }

      // 2. Cache completo em memória (populado do localStorage ou da API)
      if (allCitiesRef.current.length > 0) {
        const cacheResults = allCitiesRef.current
          .filter((nome) => normalize(nome).includes(query))
          .slice(0, 8);
        setCitySuggestions(cacheResults);
        setShowSuggestions(cacheResults.length > 0);
        setCitySource('cache');
        return;
      }

      // 3. Fallback: API IBGE (só chega aqui se o cache ainda não carregou)
      fetch("https://servicodados.ibge.gov.br/api/v1/localidades/municipios?orderBy=nome")
        .then((r) => r.json())
        .then((data: { nome: string }[]) => {
          const names = data.map((m) => m.nome);
          allCitiesRef.current = names;
          setCachedCities(names);
          const apiResults = names.filter((nome) => normalize(nome).includes(query)).slice(0, 8);
          setCitySuggestions(apiResults);
          setShowSuggestions(apiResults.length > 0);
          setCitySource('api');
        })
        .catch(() => {
          // API falhou: tenta ao menos retornar da lista estática
          const fallback = MAJOR_CITIES.filter((c) => normalize(c.nome).includes(query)).map((c) => c.nome);
          setCitySuggestions(fallback.slice(0, 8));
          setShowSuggestions(fallback.length > 0);
          setCitySource('static');
        });
    }, 300);
  }

  function handleRefreshCityCache() {
    clearCitiesCache();
    allCitiesRef.current = [];
    setCitySource(null);
  }

  function selectCity(nome: string) {
    setCity(nome); setCityValid(true); setCitySuggestions([]); setShowSuggestions(false);
  }

  function handleCityBlur() {
    setTimeout(() => {
      setShowSuggestions(false);
      if (!cityValid) { setCity(""); setCitySuggestions([]); }
    }, 150);
  }

  return {
    name, setName, email, setEmail,
    city, cityValid, citySuggestions, showSuggestions,
    phone, birth, gender, setGender,
    boughtWithPartiu, setBoughtWithPartiu,
    favoriteEvent, setFavoriteEvent, lastEvent, setLastEvent,
    leadSource, setLeadSource, instagramHandle, setInstagramHandle,
    musicGenres, genresList,
    loading, showModal, setShowModal, errorMessage,
    register, handleBirthChange, handlePhoneChange,
    toggleGenre, handleCityChange, selectCity, handleCityBlur,
    citySource, handleRefreshCityCache,
    marketingConsent, setMarketingConsent,
  };
}

// Mensagens do backend → texto para o público (sem nomes de campo técnicos)
function friendlyError(raw: string) {
  if (!raw) return "Ocorreu um erro ao cadastrar. Tente novamente.";
  if (/already registered/i.test(raw)) return "Este e-mail já está cadastrado. Se você já se cadastrou antes, está tudo certo!";
  if (/muitas requisi/i.test(raw)) return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
  // "phone: Telefone deve ter...; email: Email inválido" → sem o prefixo do campo
  return raw.split(";").map((p) => p.replace(/^\s*[\w.]+:\s*/, "").trim()).filter(Boolean).join(" · ");
}