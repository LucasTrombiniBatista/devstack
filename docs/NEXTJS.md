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
- [ ] `useActionState` e `useOptimistic` nos formulários do card e no arrastar (adiado para depois da V1)
- [ ] TanStack Query entrando por `src/data/api` (adiado para depois da V1)

Como ficou:

- React Compiler (via Babel, o caminho estável) medido com o teste de 1.000 cards, 3 rodadas de cada: o arrasto ficou igual (p95 16,7 ms, que é o teto de 60 Hz), a abertura piorou (média de 214 ms para 274 ms) e o pacote principal cresceu de 510 kB para 565 kB. Sem ganho, ficou de fora. Vale medir de novo quando o compilador em Rust (`oxc`) sair do experimental.
- `useOptimistic`, `useActionState` e TanStack Query só ajudam quando gravar ou ler demora. Hoje tudo é local no Dexie e a tela já reage na hora; entram junto com o sync e a API da V1.
- `RouteErrorBoundary` em volta de cada tela (dentro da casca e no modo foco): um erro mostra o aviso no lugar da tela, a navegação continua e há "Tentar de novo" e "Recarregar". Trocar de rota limpa o erro.

### N1: Monorepo

- [x] `pnpm-workspace.yaml` com `apps/*` e `packages/*`
- [x] `packages/core`: tipos, parser do `DevStack.md`, `stats.ts`, `appearance.ts`
- [x] `packages/ui`: tokens do tema (feito na N2, junto do site)
- [x] `packages/i18n`: locales pt-BR e en
- [x] CI por workspace

Como ficou:

- O app mudou para `apps/app` (com `src-tauri`, `e2e` e as configs). `DevStack.md`, `CHANGELOG.md`, docs e as configs de lint e Prettier ficam na raiz.
- Os comandos da raiz rodam em todos os pacotes (`pnpm -r`); os testes vão um pacote por vez, porque em paralelo a carga derrubava testes de interface por tempo.
- `@devstack/core` reúne tipos, nome do produto, formatação, leitura de links, parser, agregações do Lobby e aparência, com os testes deles. Os pacotes exportam o TypeScript direto, sem build.
- `@devstack/i18n` guarda os JSON de pt-BR e en e o teste de paridade das chaves.
- Os workflows (CI, Site e Release) apontam para `apps/app`; o Release passa `projectPath` ao `tauri-action`.
- `packages/ui` ficou para a N2: extrair agora seria abstração sem segundo consumidor.

### N2: Site público (`apps/site`)

- [x] Landing, download com a release mais recente (ISR) e changelog a partir do `CHANGELOG.md`
- [x] Site bilíngue (`/pt-BR` e `/en`)
- [x] `generateMetadata` com idiomas alternativos
- [x] Imagens OG com `next/og`
- [ ] Deploy `standalone` na VPS, atrás do Caddy; o app web em `/app` (depende da VPS da V1)

Como ficou:

- `apps/site` em Next.js 16 com App Router, `cacheComponents` e Partial Prefetching. As seis páginas (início, baixar e novidades, nos dois idiomas) saem estáticas no build.
- Idiomas pelo caminho nativo do Next.js (`app/[lang]` com dicionários), sem `next-intl`: uma dependência a menos. O `proxy.ts` manda `/` e páginas sem idioma para `/pt-BR` ou `/en` conforme o navegador. Os textos ficam em `packages/i18n/locales/site`, com o mesmo teste de paridade do app.
- Baixar lê a última release da API do GitHub com `'use cache'` e `cacheLife('hours')`: uma release nova aparece sem novo deploy. Sem resposta do GitHub, a página mostra um aviso e o link das releases.
- Novidades renderiza o `CHANGELOG.md` da raiz no build (só em português; a versão em inglês avisa).
- `packages/ui/theme.css` tem o tema "Carmim" (tokens, modo escuro, fontes e estilos base). O app importa o mesmo arquivo e o CSS gerado ficou idêntico byte a byte. O site segue o tema do sistema.
- O link "Abrir o app" aponta para `/app/` (ou `NEXT_PUBLIC_APP_URL`), que só existe depois do deploy na VPS.
- Imagem de compartilhamento (`opengraph-image.tsx`) por idioma: nome, título e o screenshot do quadro, com a Nunito em woff guardada em `apps/site/assets/fonts` (licença OFL), porque o pacote `standalone` não leva o `node_modules` do site. A imagem é gerada na primeira visita e fica em cache. Em produção, `SITE_URL` precisa ter o domínio público, que entra no endereço absoluto da imagem.
- `apps/site/e2e`: redirecionamento por idioma, troca de idioma, baixar e novidades, e axe (WCAG A e AA) nos dois temas. O axe pegou um quadro com cor de card creme no tema escuro, já corrigido.

### N3: Comunidade

- [ ] `/u/[login]` e `/t/[id]` renderizados no servidor
- [ ] "Importar esta trilha" por deep link, usando o parser do `packages/core`
- [ ] Feed, seguir e reações com Server Actions chamando a API Spring (cookie first-party)
- [ ] Cliente tipado gerado do OpenAPI (`openapi-typescript`)

### N4 (opcional): progresso entre dispositivos

- [ ] Depois do sync da V1, painel de progresso no Next.js com dados do servidor
