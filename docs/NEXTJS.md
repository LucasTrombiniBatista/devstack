# React moderno e Next.js

Plano para aprofundar o uso de React no app e trazer o Next.js para a parte pública (site e comunidade). Complementa a V1 do [`ROADMAP.md`](ROADMAP.md) e o [`COMMUNITY.md`](COMMUNITY.md).

## Decisão

O app continua em Vite + React Router (`HashRouter`) + Dexie, rodando igual na web estática e no Tauri. O Next.js entra num app separado, num monorepo, para o que precisa de servidor e SEO: landing, download, docs, perfis públicos, trilhas compartilhadas e feed.

Descartado:

- Migrar o app inteiro para Next.js: local-first e Tauri obrigam export estático, e aí sobram só as desvantagens.
- Next.js como backend no lugar do Spring Boot: vai contra a decisão da V1, que também é objetivo de estudo.

Regras:

- Nada do Next.js entra no Tauri; o desktop continua estático e offline.
- O nome do produto continua num único `constants.ts` (vai para `packages/core` na N1).

## Fases

### N0: React moderno no app atual

- [x] React Compiler no `@vitejs/plugin-react`, medindo o quadro com 1.000 cards antes e depois (avaliado e descartado, ver abaixo)
- [x] Error Boundaries por rota, junto do `Suspense` que já existe
- [ ] `useActionState` e `useOptimistic` nos formulários do card e no arrastar
- [ ] TanStack Query entrando por `src/data/api` (previsto para a V1)

Como ficou:

- React Compiler (via Babel, o caminho estável) medido com o teste de 1.000 cards, 3 rodadas de cada: o arrasto ficou igual (p95 16,7 ms, que é o teto de 60 Hz), a abertura piorou (média de 214 ms para 274 ms) e o pacote principal cresceu de 510 kB para 565 kB. Sem ganho, ficou de fora. Vale medir de novo quando o compilador em Rust (`oxc`) sair do experimental.
- `RouteErrorBoundary` em volta de cada tela (dentro da casca e no modo foco): um erro mostra o aviso no lugar da tela, a navegação continua e há "Tentar de novo" e "Recarregar". Trocar de rota limpa o erro.

### N1: Monorepo

- [ ] `pnpm-workspace.yaml` com `apps/*` e `packages/*`
- [ ] `packages/core`: tipos, parser do `DevStack.md`, `stats.ts`, `appearance.ts`
- [ ] `packages/ui`: componentes shadcn e tokens do tema
- [ ] `packages/i18n`: locales pt-BR e en
- [ ] CI por workspace

### N2: Site público (`apps/site`)

- [ ] Landing, download com a release mais recente (ISR) e changelog a partir do `CHANGELOG.md`
- [ ] Docs bilíngues (`next-intl`, `/pt-BR` e `/en`)
- [ ] `generateMetadata` e imagens OG com `next/og`
- [ ] Deploy `standalone` na VPS, atrás do Caddy; o app web em `/app`

### N3: Comunidade

- [ ] `/u/[login]` e `/t/[id]` renderizados no servidor
- [ ] "Importar esta trilha" por deep link, usando o parser do `packages/core`
- [ ] Feed, seguir e reações com Server Actions chamando a API Spring (cookie first-party)
- [ ] Cliente tipado gerado do OpenAPI (`openapi-typescript`)

### N4 (opcional): progresso entre dispositivos

- [ ] Depois do sync da V1, painel de progresso no Next.js com dados do servidor
