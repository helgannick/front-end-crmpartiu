# CRM Partiu Pra Boa — Frontend

## Regras de desenvolvimento

> **TESTAR ANTES DE COMMITAR — OBRIGATÓRIO**
> Antes de qualquer `git commit` ou `git push`:
> 1. Rodar `npm run dev` e confirmar que compila sem erros no log
> 2. Abrir a página modificada no browser e verificar o comportamento
> 3. Corrigir qualquer erro de TypeScript, compilação ou runtime antes de commitar
> Nunca subir código sem validação local.

## Stack
- **Framework:** Next.js 16 (App Router)
- **Linguagem:** TypeScript 5
- **Estilização:** Tailwind CSS 4 + PostCSS
- **Gráficos:** recharts
- **Animações:** framer-motion
- **Ícones:** lucide-react
- **Auth:** Supabase Auth + JWT em localStorage
- **Testes:** Playwright (e2e)
- **Hosting:** Vercel

## Variáveis de ambiente (.env.local)
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_API_BASE_URL=https://backend-crmpartiu.onrender.com
```

## Estrutura de arquivos (redesign Hybrid, 2026-11-30)
```
src/
  app/
    layout.tsx                    # Raiz (Geist, lang pt-BR)
    globals.css                   # Design system: cores navy-*, surface, .tabular
    page.tsx                      # Redireciona para /auth/login
    auth/login/page.tsx           # Login (tema escuro próprio — fora do shell)
    register/page.tsx             # Cadastro público (tema próprio — NÃO usa o shell)
    dashboard/
      layout.tsx                  # Protected + AppShell para TODAS as rotas /dashboard/*
      page.tsx                    # Dashboard: KPIs, crescimento, funil, recentes, aniversário hoje, cidades, leads
      clients/page.tsx            # Lista: busca/mês/página na URL (?search=&month=&page=), tabela + cartões no celular
      aniversarios/page.tsx       # BirthdayPanel (D-7/D-0 da automação) + lista do mês paginada (/clients?month=)
      leads/page.tsx              # Leads para atender (lista vem do AppShell)
      relatorios/page.tsx         # Funil, origens, cidades (top 30)
      whatsapp/page.tsx           # Status da conexão (só leitura) + aviso de envio suspenso
      lixeira/page.tsx            # Clientes excluídos (paginado) + Restaurar
      historico/page.tsx          # Histórico de atividades (audit_logs), filtro por tipo, paginado
      conta/page.tsx              # Minha conta: trocar senha (POST /auth/change-password); link no
                                  #   email do rodapé da sidebar
  components/
    layout/AppShell.tsx           # Sidebar navy + topbar (busca global, sino de leads) + gaveta mobile
                                  #   useShell(): { hotLeads, reloadHotLeads, openImport }
    ui/index.tsx                  # Card, CardHeader, CardLink, KpiCard, Button, Badge, PageHeader,
                                  #   EmptyState, Spinner, Skeleton, Avatar
    dashboard/widgets.tsx         # GrowthChart, FunnelCard, RecentClientsTable, TodayBirthdays, CityBars, HotLeadsCard
    BirthdayPanel.tsx             # Painel da automação (tema claro, sem botões de disparo)
    ClientModal / ClientView / ClientEditForm / ClientMessageHistory   # Ficha (modal navy)
    ClientCreateModal.tsx / ImportClientsModal.tsx                     # Modais navy
    EngagementTrendChart / InactiveClientsList / RetentionCohortHeatmap # OCULTOS (sem dados em interactions)
    CityAutocomplete.tsx / SuccessModal.tsx                            # Usados só em /register
  lib/
    api.ts                        # apiFetch() — erros com .status
    protected.tsx                 # Guarda de rota + useCurrentUser() (mesmo /auth/me, sem chamada extra)
    format.ts                     # formatNumber/Percent/BirthDate/DateTime/Phone, initials, MONTHS
    dataEvents.ts                 # notifyDataChanged() / useOnDataChanged() — recarrega telas abertas
    useClientModal.tsx            # open(client | id) → abre ClientModal (busca ficha completa por id)
    normalizeClients.ts, auth.ts, cities.ts, cityCache.ts, supabaseClient.ts (não importado)
```

## Design system "Hybrid" — regras

- **Navegação e sobreposições escuras** (sidebar, modais, gaveta): `bg-navy-900` / `navy-800`,
  backdrop `bg-navy-950/60`. **Área de trabalho clara**: `bg-surface`, cards brancos `border-slate-200`.
- **Verde = ação principal e item ativo** (`emerald-600`). Badges: `components/ui` → `Badge tone`.
- Cores custom definidas em `@theme` no `globals.css` (`--color-navy-*`, `--color-surface`).
- **Sem dado fictício**: KPIs sem "+12%" nem sparklines (backend não tem série histórica);
  "Atividades recentes" vem de `audit_logs` (`lib/audit.ts` → `describeAudit`), e 503
  `AUDIT_UNAVAILABLE` vira "Histórico ainda não ativado"; `conversion_rate` do funil não é exibido
  (divide estágios não sequenciais — induz leitura errada).
- **Sidebar (2026-12-01):** Dashboard · Relacionamento (Clientes, Aniversariantes, Leads, Histórico) ·
  Comunicação (WhatsApp) · Gestão (Relatórios, Importar contatos) · Sistema (Lixeira).
- **Sidebar só com módulos que funcionam.** Campanhas, Tarefas, Segmentação, Histórico,
  Usuários e Integrações entram quando existirem.
- **Edição de cliente (`ClientEditForm`)**: carrega a ficha completa (`GET /clients/:id`) antes
  de mostrar o form e envia **só os campos alterados** (vazio → null; telefone só dígitos).
  Gêneros vêm de `client_music_genres[].music_genres.id` e só vão no payload se mudaram.
  Antes o form começava com gêneros vazios e **apagava os gêneros** (142 clientes têm) e o
  evento favorito a cada edição. Se a ficha não carregar, gêneros ficam desativados.
  "Último evento" começa com a presença mais recente (`client_events` por `attended_at`);
  trocar registra nova presença. "Outro gênero" adiciona um gênero. Apagar não remove nada.
- **Aniversariantes no dashboard** vêm de `/dashboard/birthdays/summary?month=&day=` (contagens +
  amostra de 20 com poucos campos). Ao abrir a ficha a partir da amostra, usar `open(id)` —
  **nunca** passar o objeto parcial ao `ClientModal`: o `ClientEditForm` reenviaria os campos
  ausentes vazios e apagaria dados.
- **Carregamento progressivo**: dashboard e Relatórios guardam cada resposta numa fatia própria
  (`undefined` = carregando, `null` = falhou) e cada bloco aparece quando a sua chega. **Não**
  voltar a esperar todas as chamadas (`Promise.all/allSettled` + um `setState`): a varredura de
  cidades (~30–60 s com cache frio) seguraria a tela inteira.
- **Orçamento de requisições**: rate limit do backend é 100 req / 15 min por IP. O dashboard faz
  10 chamadas (9 + atividades); o shell faz 1 (hot-leads) por sessão e o `Protected` 1 (`/auth/me`). Antes de
  adicionar chamadas, reaproveitar `useShell()` / `useCurrentUser()`.
- `birth_date` é data de calendário: comparar pelo texto (`slice(5,10)`), nunca via `new Date()`.

## Como fazer chamadas ao backend

Sempre usar `apiFetch()` de `/src/lib/api.ts`:

```typescript
import { apiFetch } from '@/lib/api';

// GET
const data = await apiFetch('/clients?page=1&limit=20');

// POST
await apiFetch('/clients', { method: 'POST', body: { name, phone, ... } });

// PATCH
await apiFetch(`/clients/${id}`, { method: 'PATCH', body: { contacted: true } });

// DELETE
await apiFetch(`/clients/${id}`, { method: 'DELETE' });
```

- Usa `credentials: 'include'` (cookies httpOnly)
- Trata erro 401 com refresh automático
- Se refresh falhar, redireciona para `/auth/login`

## Rotas da aplicação

| Rota | Auth | Descrição |
|------|------|-----------|
| `/` | Pública | Redireciona para `/auth/login` |
| `/auth/login` | Pública | Login email/senha |
| `/register` | Pública | Cadastro público de cliente |
| `/dashboard` | Protegida | Dashboard analytics (4 abas) |
| `/dashboard/clients` | Protegida | Listagem e gestão de clientes |

## Componente ClientView — estado atual

Localizado em `src/components/ClientView.tsx`.

Botões de ação existentes:
- **WhatsApp** — abre `https://wa.me/{phone}` (link direto, sem API)
- **Email** — abre `mailto:{email}`
- **Editar dados** — abre ClientEditForm
- **Excluir** — com confirmação

## Padrão visual

Ver "Design system Hybrid — regras" acima. O tema escuro antigo (`from-gray-900 … to-black`,
glass-morphism) só permanece em `/auth/login`, `/register` e dentro dos modais (agora navy).
Cores de ação nos modais: verde `emerald` (WhatsApp, salvar), azul `blue-600` (editar),
vermelho `red-600` (excluir).

## Tipo Client

```typescript
interface Client {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  city?: string;
  birth_date?: string;
  gender?: 'Masculino' | 'Feminino';
  lead_source?: string;
  favorite_event?: { id: string; name: string } | string;
  bought_with_partiu?: boolean;
  music_genres?: string[];
  contacted?: boolean;
  deleted_at?: string;
}
```

## Endpoints do backend consumidos

| Endpoint | Usado em |
|----------|----------|
| `POST /auth/login` | auth.ts |
| `POST /auth/logout` | auth.ts |
| `POST /auth/refresh` | api.ts |
| `GET /clients` | clients/page.tsx |
| `POST /clients` | ClientCreateModal |
| `PUT /clients/:id` | ClientEditForm |
| `DELETE /clients/:id` | ClientView |
| `PATCH /clients/:id` | ClientView (contacted) |
| `POST /clients/bulk` | ImportClientsModal |
| `GET /dashboard/recent` | RecentClients |
| `GET /dashboard/birthdays` | BirthdayList |
| `GET /dashboard/clients-by-city` | ClientsByCityChart |
| `GET /music-genres` | ClientCreateModal, ClientEditForm |
| `POST /public/register` | usePublicRegister (cadastro público) |

## Componente ClientView — estado atual

Localizado em `src/components/ClientView.tsx`.

Botões de ação existentes:
- **WhatsApp** — abre `https://wa.me/{phone}` (link direto, sem API)
- **Email** — abre `mailto:{email}`
- **Editar dados** — abre ClientEditForm
- **Excluir** — com confirmação
- **Marcar como convertido** — chama `POST /api/birthday/:clientId/convert`, desabilita após conversão, mostra "✓ Já convertido" em verde

## Tipo Client — campos adicionados

```typescript
birthday_converted_year?: number | null; // ano em que converteu pelo aniversário
```

## Cadastro público (`/register`) — redesign Hybrid + consentimento (2026-12-01)

- Visual: painel/faixa da marca em navy + formulário claro em seções (Seus dados, Sobre você,
  Seus rolês), rótulos visíveis, campos de 48 px e texto 16 px (sem zoom no iOS), autocomplete
  do navegador (`name`, `bday`, `tel-national`, `email`). Lógica toda em `usePublicRegister`.
- **Consentimento de WhatsApp (LGPD):** caixa opcional, **desmarcada por padrão**, texto em
  `src/lib/consent.ts` (`WHATSAPP_CONSENT`, versão **v2** desde 2026-12-01 — texto do dono). Envia `marketing_consent` + `consent_version`; o
  backend grava o texto oficial da versão em `contact_consents` (migration 010). Mudar o texto =
  **nova versão nos dois lados** (front `lib/consent.ts` e back `services/consentService.js`).
- Correções: Instagram ia como `Instagram: [..]` e era descartado → agora `instagram`;
  datas impossíveis (31/02) e futuras barradas no front; mensagens de erro em português
  ("e-mail já cadastrado", sem prefixo técnico de campo).
- `CityAutocomplete`/`SuccessModal` no visual claro; o selo técnico "lista local/cache/IBGE"
  saiu da tela (o botão "Atualizar lista" continua).

## Cadastro público (`/register`) — estado anterior

Formulário em `src/app/register/page.tsx`, lógica em `src/hooks/usePublicRegister.ts`.

**Gêneros musicais — lista fixa (não vem de `GET /music-genres`)**

O cadastro público usa uma lista *hardcoded* de 6 opções em `usePublicRegister.ts`.
O campo livre "Outros" foi removido (junto com o state `musicGenreOther` e o envio de
`music_genre_other`).

| Rótulo exibido | Valor enviado (`music_genres[]`) |
|----------------|----------------------------------|
| Samba | `Samba` |
| Pagode | `Pagode` |
| Musica Eletronica | `Eletrônico` |
| Sertanejo | `Sertanejo` |
| Rap / Trap / HipHop | `Rap / Trap / HipHop` |
| Funk | `Funk` |

**Why:** o backend resolve `music_genres` por nome (`ilike` em `music_genres`) e cria a
linha se não existir. Por isso "Musica Eletronica" envia `Eletrônico` — o nome que já
existe no seed — para não duplicar o gênero nas analytics. `Rap / Trap / HipHop` não tem
equivalente no seed e é criado como gênero novo no primeiro cadastro.

**How to apply:** para mudar as opções do formulário público, editar `genresList` no hook —
não o endpoint. As telas autenticadas (ClientCreateModal / ClientEditForm) continuam usando
`GET /music-genres` com a lista completa.

**Gênero**

Opções: Feminino, Masculino, **Não Quero Identificar** — gravadas com o texto literal.

Valores aceitos em `clients.gender`: `Masculino` | `Feminino` | `Outro` | `Não Quero Identificar`
(migration `007_gender_nao_quero_identificar.sql` no backend).

`Outro` é legado — nenhuma tela oferece esse valor. `ClientEditForm` só renderiza a opção
`Outro` quando o cliente carregado já tem esse valor, para que abrir e salvar a ficha de um
cadastro antigo não apague o gênero silenciosamente.

### Dashboard — cards rápidos (`DashboardQuickStats`)

Os antigos "Ativos / Inativos" mostravam sempre 0 (contavam uma coluna `status` que não
existe em produção). Agora, a partir de `GET /dashboard/status`:
- **Clientes (compraram)** = `customers` (`bought_with_partiu = true`)
- **Clientes ativos (90 dias)** = `active_90d` — só quando `interactions_total > 0`;
  senão o card mostra **Clientes cadastrados** = total da base (decisão do dono, 2026-11-30:
  não exibir métrica sem dado que a sustente).

`/dashboard/birthdays` agora traz todos os aniversariantes do mês (~4,7 mil), não uma amostra.

### Dashboard — abas ocultas e WhatsApp suspenso (2026-11-30)

- Abas **Engajamento** e **Retenção** removidas de `TABS` em `dashboard/page.tsx`: dependem
  de `interactions`, que está vazia (gráficos vazios e "100% inativos"). Componentes e
  endpoints continuam no código; reexibir quando houver interações registradas.
- `BirthdayPanel`: botões "Disparar D-7 / D-0" removidos (backend responde 423 — envio de
  WhatsApp suspenso até a Central de Campanhas). A listagem continua.

### Importação Excel/CSV — envio em lotes

`ImportClientsModal.tsx` envia os clientes válidos para `POST /clients/bulk` em lotes de
`IMPORT_BATCH_SIZE = 5000`, em sequência, mostrando `Enviando... X / total`.

**Why:** planilhas reais têm 100k+ linhas. Mandar tudo num request estourava o
`express.json({ limit: '10mb' })` do backend (413 com corpo HTML → "Erro na API" genérico)
e o `.max(5000)` do `clientBulkSchema`. O lote é o máximo do schema porque o rate limiter
`general` permite só 100 req / 15 min por IP — 100k linhas ≈ 21 requests.

**How to apply:**
- Se mudar o `.max()` do `clientBulkSchema` no backend, ajustar `IMPORT_BATCH_SIZE` junto.
- Se um lote falhar (ex.: 429), o estado `progress.sent` guarda até onde foi e o botão vira
  "Continuar importação (X / total)" — retoma do lote que falhou, sem reenviar os anteriores.
  Reenviar seria inofensivo mesmo assim (upsert com `ignoreDuplicates` por email).
- O modal não fecha enquanto `loading` está ativo.
- `apiFetch` agora anexa `status` ao `Error` lançado e usa `Erro na API (<status>)` /
  mensagem específica de 413 quando o corpo não é JSON.

### Importação Excel/CSV — gênero

`normalizeClients.ts` → `normalizeGender` lê as colunas `genero` / `gênero` / `gender` / `sexo`
e mapeia para os valores do CHECK. As listas de comparação são **sem acento** de propósito: a
entrada passa por `normalize("NFD")` + remoção de diacríticos antes de comparar, então
"Não quero informar" chega como "nao quero informar".

| Texto na planilha (qualquer caixa/acento) | Vira |
|-------------------------------------------|------|
| `m`, `masc`, `masculino`, `male`, `man`, `homem` | `Masculino` |
| `f`, `fem`, `feminino`, `female`, `woman`, `mulher` | `Feminino` |
| `nao quero identificar`, `nao quero informar`, `nao quero dizer`, `prefiro nao informar`, `prefiro nao dizer`, `nao informar`, `nao informado`, `nao declarado`, `nao especificado` | `Não Quero Identificar` |
| qualquer outro texto | `undefined` (linha importa sem gênero) |

`Outro` **não** é reconhecido de propósito — mapear "outro" da planilha para
`Não Quero Identificar` seria um chute sobre a intenção da coluna, e `Outro` é um valor
legado distinto no banco.

**Cidade**

Placeholder: `(Escreva a cidade e seleciona na lista)` — em `CityAutocomplete.tsx`
(componente usado só nesta página).

## Próximos passos pendentes

1. **Templates editáveis** — interface para editar prompts de mensagem
