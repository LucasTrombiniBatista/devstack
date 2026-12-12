# Comunidade e hospedagem em VPS

Estudo e plano para tirar o DevStack do modo só-local: hospedar numa VPS e criar uma comunidade com login exclusivo via GitHub. Complementa a seção V1 do [`ROADMAP.md`](ROADMAP.md).

## Respostas rápidas

| Pergunta                   | Resposta                                                                                                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preciso de banco de dados? | Sim. Comunidade é dado compartilhado entre pessoas, e o IndexedDB só existe no navegador de cada um. O quadro pessoal continua local-first; o servidor guarda contas e o que é publicado. |
| Qual banco?                | PostgreSQL 16. Seguir, feed e comentários são relações (joins); JSONB guarda o snapshot de uma trilha. Redis não é necessário no começo.                                                  |
| Preciso de CDN?            | Não é obrigatório, mas vale: Cloudflare grátis na frente da VPS dá DNS, cache dos arquivos estáticos e proteção contra DDoS. Avatares já vêm do CDN do GitHub.                            |
| Qual backend?              | Java 21 + Spring Boot + Flyway, como já decidido no roadmap.                                                                                                                              |
| Quanto custa?              | VPS ~€5–8/mês + domínio ~R$40/ano. Cloudflare e Let's Encrypt são grátis.                                                                                                                 |

## Arquitetura

```
Navegador / Tauri ──HTTPS──> Cloudflare ──> VPS (Caddy :443)
                                             ├─ /        → site estático (dist/)
                                             └─ /api/*   → Spring Boot (container)
                                                              └─ PostgreSQL (container, volume)
```

- O app continua funcionando offline e sem conta. A comunidade só aparece para quem entra.
- Um único domínio (ex.: `devstack.app`) serve site e API, então o cookie de sessão é first-party e não precisa de CORS no navegador.
- O desktop (Tauri) chama a mesma API por HTTPS.

## 1. VPS

### Escolha

- 2 vCPU, 4 GB RAM, 40 GB SSD: sobra para Spring Boot (~500 MB), Postgres e Caddy.
- Opções: Hetzner CX22 (melhor custo), Contabo, DigitalOcean, Oracle Cloud Free Tier (grátis, mas instável para criar conta).
- Sistema: Ubuntu 24.04 LTS.

### Preparação (uma vez)

```bash
# como root, logo após criar a VPS
adduser deploy && usermod -aG sudo deploy
mkdir -p /home/deploy/.ssh && cp ~/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh

# SSH só por chave e sem root
sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl restart ssh

# firewall, fail2ban e atualizações automáticas
apt update && apt install -y ufw fail2ban unattended-upgrades
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable
dpkg-reconfigure -plow unattended-upgrades

# Docker
curl -fsSL https://get.docker.com | sh
usermod -aG docker deploy
```

### Domínio e Cloudflare

1. Comprar o domínio (Registro.br para `.com.br`, ou Cloudflare Registrar).
2. Apontar os nameservers para a Cloudflare.
3. Registro `A` do domínio para o IP da VPS, com proxy ligado (nuvem laranja).
4. SSL/TLS em modo **Full (strict)**. Regra de cache: `/assets/*` com cache longo; `/api/*` sem cache.

### `docker-compose.yml` (em `/srv/devstack`)

```yaml
services:
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ['80:80', '443:443']
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - ./site:/srv/site:ro
      - caddy_data:/data
    depends_on: [api]

  api:
    image: ghcr.io/<usuario>/devstack-api:latest
    restart: unless-stopped
    env_file: .env
    depends_on: [db]

  db:
    image: postgres:16
    restart: unless-stopped
    environment:
      POSTGRES_DB: devstack
      POSTGRES_USER: devstack
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    # sem "ports": o banco só é visível dentro da rede do compose

volumes:
  caddy_data:
  pgdata:
```

`.env` (fica só na VPS, nunca no repositório):

```
DB_PASSWORD=...
SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/devstack
SPRING_DATASOURCE_USERNAME=devstack
SPRING_DATASOURCE_PASSWORD=...
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
APP_BASE_URL=https://devstack.app
```

### `Caddyfile`

```
devstack.app {
  encode zstd gzip

  handle /api/* {
    reverse_proxy api:8080
  }

  handle {
    root * /srv/site
    try_files {path} /index.html
    file_server
  }

  header {
    Strict-Transport-Security "max-age=31536000; includeSubDomains"
    X-Content-Type-Options nosniff
    Referrer-Policy strict-origin-when-cross-origin
  }
}
```

Caddy emite e renova o certificado sozinho.

### Deploy pelo GitHub Actions

O build já roda no Actions; o deploy entra como mais um job em `main`:

1. Build do front (`pnpm build`) e upload do `dist/` para `/srv/devstack/site` via `rsync` sobre SSH.
2. Build da imagem do backend, push para o GHCR.
3. SSH na VPS: `docker compose pull api && docker compose up -d`.

Secrets no GitHub: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (chave dedicada só para deploy).

### Backups

- `pg_dump` diário por cron, compactado e enviado para storage externo (Backblaze B2 ou Cloudflare R2, ambos baratos).
- Retenção: 7 diários, 4 semanais, 6 mensais.
- Testar a restauração uma vez por mês num container descartável. Backup que nunca foi restaurado não conta.

```bash
docker compose exec -T db pg_dump -U devstack -Fc devstack > backup-$(date +%F).dump
```

### Monitoramento mínimo

- Uptime: UptimeRobot ou Better Stack (grátis) batendo em `/api/actuator/health`.
- Logs: `docker compose logs`, com rotação do Docker (`max-size: 10m`).

## 2. Login com GitHub

Único método de login. Sem senha para guardar, sem fluxo de "esqueci a senha".

### Configuração

1. GitHub → Settings → Developer settings → **OAuth Apps** → New.
2. Homepage: `https://devstack.app`. Callback: `https://devstack.app/api/login/oauth2/code/github`.
3. Escopo: nenhum extra (o padrão já lê o perfil público). Pedir `user:email` só se o email for realmente usado. Nunca pedir `repo`.
4. Para desenvolvimento, um segundo OAuth App apontando para `http://localhost:8080`.

### Fluxo na web

```
App ──"Entrar com GitHub"──> /api/oauth2/authorization/github
    ──> github.com (usuário autoriza)
    ──> /api/login/oauth2/code/github?code=...
        Spring troca code por token, lê /user, faz upsert do usuário por githubId
    ──> cria sessão, cookie HttpOnly + Secure + SameSite=Lax
    ──> redireciona para /#/comunidade
```

- Spring Security `oauth2Login()` faz quase tudo; o código próprio é só o `OAuth2UserService` que faz o upsert.
- Sessão no servidor (Spring Session JDBC, tabela no Postgres). Simples de revogar e sem JWT no `localStorage`.
- O access token do GitHub é descartado depois de ler o perfil.
- Proteção CSRF do Spring ligada para requisições que alteram dados.

### Fluxo no desktop (Tauri)

O webview do Tauri não deve fazer o OAuth sozinho. O caminho:

1. O app abre o navegador do sistema em `/api/auth/desktop/start?state=<aleatorio>`.
2. Após o login, o servidor redireciona para `devstack://auth?code=<codigo-unico>` (deep link, plugin `deep-link` do Tauri).
3. O app troca esse código (validade de 60 s, uso único) por um par access token curto (15 min) + refresh token.
4. O refresh token fica no cofre do sistema (plugin `stronghold` ou keychain), nunca em arquivo solto. No banco, só o hash dele.

## 3. Dados

Todas as tabelas seguem a convenção do projeto: `id` UUID, `criado_em`, `atualizado_em`, `versao`, `removido_em`.

### O que guardar

| Tabela             | Campos principais                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `usuario`          | `github_id` (único, imutável), `login`, `nome`, `avatar_url`, `bio`, `idioma`, `perfil_publico`, `ultimo_login_em` |
| `token_desktop`    | `usuario_id`, `hash_token`, `dispositivo`, `expira_em`                                                             |
| `trilha_publicada` | `autor_id`, `titulo`, `descricao`, `tags[]`, `snapshot` (JSONB), `visibilidade`, `copias`                          |
| `seguir`           | `seguidor_id`, `seguido_id`                                                                                        |
| `evento_feed`      | `autor_id`, `tipo`, `payload` (JSONB), `publico`                                                                   |
| `comentario`       | `autor_id`, `alvo_tipo`, `alvo_id`, `pai_id`, `texto`, `editado_em`                                                |
| `reacao`           | `usuario_id`, `alvo_tipo`, `alvo_id`, `tipo`                                                                       |
| `denuncia`         | `autor_id`, `alvo_tipo`, `alvo_id`, `motivo`, `status`                                                             |

Por que `github_id` e não `login`: o usuário pode renomear a conta no GitHub; o id numérico nunca muda. O `login` é atualizado a cada entrada.

### O que **não** guardar

- Token de acesso do GitHub.
- Email, a menos que vire funcionalidade (notificação por email).
- O quadro pessoal inteiro: só sai do aparelho o que a pessoa publica. O snapshot de trilha leva títulos, links, estimativas e checklist; nunca notas privadas nem sessões de foco.
- IP: só nos logs do proxy, com retenção curta (14 dias).

### Migração inicial (Flyway `V1__comunidade.sql`)

```sql
create table usuario (
  id uuid primary key,
  github_id bigint not null unique,
  login text not null,
  nome text,
  avatar_url text,
  bio text,
  idioma text not null default 'pt-BR',
  perfil_publico boolean not null default true,
  ultimo_login_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  versao int not null default 1,
  removido_em timestamptz
);
create unique index usuario_login_idx on usuario (lower(login)) where removido_em is null;

create table trilha_publicada (
  id uuid primary key,
  autor_id uuid not null references usuario(id),
  titulo text not null,
  descricao text,
  tags text[] not null default '{}',
  snapshot jsonb not null,
  visibilidade text not null default 'publica', -- publica | nao_listada
  copias int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  versao int not null default 1,
  removido_em timestamptz
);
create index trilha_autor_idx on trilha_publicada (autor_id, criado_em desc);
create index trilha_tags_idx on trilha_publicada using gin (tags);

create table seguir (
  seguidor_id uuid not null references usuario(id),
  seguido_id uuid not null references usuario(id),
  criado_em timestamptz not null default now(),
  primary key (seguidor_id, seguido_id),
  check (seguidor_id <> seguido_id)
);
create index seguir_seguido_idx on seguir (seguido_id);

create table evento_feed (
  id uuid primary key,
  autor_id uuid not null references usuario(id),
  tipo text not null, -- publicou_trilha | concluiu_card | marco_foco
  payload jsonb not null,
  publico boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  versao int not null default 1,
  removido_em timestamptz
);
create index feed_autor_idx on evento_feed (autor_id, criado_em desc);

create table comentario (
  id uuid primary key,
  autor_id uuid not null references usuario(id),
  alvo_tipo text not null, -- trilha | evento
  alvo_id uuid not null,
  pai_id uuid references comentario(id),
  texto text not null check (length(texto) <= 2000),
  editado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  versao int not null default 1,
  removido_em timestamptz
);
create index comentario_alvo_idx on comentario (alvo_tipo, alvo_id, criado_em);

create table reacao (
  usuario_id uuid not null references usuario(id),
  alvo_tipo text not null,
  alvo_id uuid not null,
  tipo text not null, -- curtir | util | inspirou
  criado_em timestamptz not null default now(),
  primary key (usuario_id, alvo_tipo, alvo_id, tipo)
);

create table denuncia (
  id uuid primary key,
  autor_id uuid not null references usuario(id),
  alvo_tipo text not null,
  alvo_id uuid not null,
  motivo text not null,
  status text not null default 'aberta', -- aberta | aceita | rejeitada
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  versao int not null default 1,
  removido_em timestamptz
);
```

`token_desktop` e as tabelas do Spring Session entram em migrações próprias.

### Feed

Começar com **fan-out na leitura**: o feed é uma consulta nos eventos de quem a pessoa segue, paginada por cursor.

```sql
select e.* from evento_feed e
join seguir s on s.seguido_id = e.autor_id
where s.seguidor_id = :eu and e.publico and e.removido_em is null
  and e.criado_em < :cursor
order by e.criado_em desc
limit 30;
```

Com os índices acima isso aguenta milhares de usuários. Fan-out na escrita (tabela de feed por usuário) só se um dia ficar lento.

Eventos são **opt-in**: nas configurações a pessoa escolhe o que vira evento (publicar trilha, concluir card, marcos de foco).

## 4. API

REST com OpenAPI (springdoc). Tudo sob `/api`.

| Método e rota                                    | Uso                                   |
| ------------------------------------------------ | ------------------------------------- |
| `GET /api/me`                                    | Usuário logado (ou 401)               |
| `PATCH /api/me`                                  | Bio, idioma, perfil público, opt-ins  |
| `POST /api/auth/logout`                          | Encerra a sessão                      |
| `GET /api/me/export` · `DELETE /api/me`          | Exportar dados · excluir conta (LGPD) |
| `GET /api/usuarios/{login}`                      | Perfil público                        |
| `POST` / `DELETE /api/usuarios/{login}/seguir`   | Seguir / deixar de seguir             |
| `GET /api/feed?cursor=`                          | Feed de quem eu sigo                  |
| `GET /api/trilhas?tag=&q=&cursor=`               | Explorar trilhas                      |
| `POST /api/trilhas` · `GET /api/trilhas/{id}`    | Publicar · ver trilha                 |
| `POST /api/trilhas/{id}/copiar`                  | Conta a cópia e devolve o snapshot    |
| `GET` / `POST /api/{alvo}/{id}/comentarios`      | Listar / comentar                     |
| `PUT` / `DELETE /api/{alvo}/{id}/reacoes/{tipo}` | Reagir / tirar reação (idempotente)   |
| `POST /api/denuncias`                            | Denunciar conteúdo                    |

Regras:

- Paginação por cursor (`criado_em`), nunca `offset`.
- Rate limit por usuário nas rotas de escrita (Bucket4j): ex. 10 comentários/min.
- CORS liberado só para o domínio e para a origem do Tauri.
- Erros no formato Problem Details (RFC 9457).

## 5. Integração com o front

- Nova feature `src/features/community`: perfil, feed, explorar trilhas, detalhe da trilha com comentários e reações.
- Cliente da API em `src/data/api`, com TanStack Query (já previsto para a V1). O quadro local continua no Dexie, atrás de `src/data/repos`.
- **Publicar trilha:** monta o snapshot a partir da trilha local e envia.
- **Copiar trilha:** recebe o snapshot e reaproveita o importador da Fase 3 para criar trilha e cards locais (mesma regra de não duplicar).
- Rotas no `HashRouter`: `/#/comunidade`, `/#/u/:login`, `/#/trilhas/:id`.
- Todos os textos via i18next (pt-BR e en).
- Sem conta, o app é exatamente o de hoje; a barra lateral ganha "Comunidade" com o botão "Entrar com GitHub".

## 6. Segurança, moderação e LGPD

- Segredos só no `.env` da VPS e nos secrets do GitHub.
- Texto de comentário renderizado como Markdown restrito (sem HTML cru) para evitar XSS.
- Moderação: denúncias, ocultar conteúdo, bloquear usuário. Um papel `admin` no próprio banco basta.
- Bloquear usuário também esconde o conteúdo dele para quem bloqueou.
- LGPD: política de privacidade simples, exportar meus dados, excluir conta (soft delete imediato, purga definitiva em 30 dias), base legal = execução do serviço.
- Backups criptografados no destino.

## Como ficou (fase Auth, parte web)

- `apps/api`: Java 21, Spring Boot 4.2, PostgreSQL 16, Flyway. Tudo sob `/api` (`server.servlet.context-path`), então o callback é `/api/login/oauth2/code/github`, como na configuração do OAuth App acima.
- `V1__usuario_e_sessao.sql`: tabela `usuario` e as tabelas do Spring Session JDBC. O resto do schema entra nas fases seguintes, cada uma com sua migração.
- Login: `oauth2Login()` com escopo `read:user` e PKCE. O `GithubUserService` faz o upsert pelo `github_id` e põe na sessão só o id interno e o login; o token do GitHub é descartado. Conta excluída não volta sozinha ao entrar de novo.
- Sessão no Postgres, cookie `DEVSTACK_SESSION` (HttpOnly, Secure, SameSite=Lax). CSRF no modo SPA: cookie `XSRF-TOKEN` e cabeçalho `X-XSRF-TOKEN`.
- Rotas: `GET`/`PATCH /api/me`, `GET /api/auth/csrf`, `POST /api/auth/logout` e `/api/actuator/health`. Erros em Problem Details.
- `server.forward-headers-strategy: framework`: atrás do Caddy e da Cloudflare, as URLs saem com `https` e o domínio público.
- Testes com JUnit e Testcontainers (Postgres 16); o CI ganhou o job `api`, que também monta a imagem Docker.
- Com o site em Next.js (`docs/NEXTJS.md`), o Caddy passa a ter três destinos: `/api/*` para a API, `/app/*` para o app estático e o resto para o site.

## 7. Fases

1. **VPS base:** servidor endurecido, domínio, Cloudflare, Caddy servindo o site estático, deploy pelo Actions, backups testados.
2. **Auth:** projeto Spring Boot + Postgres + Flyway, login GitHub na web e no desktop, `/api/me`, botão "Entrar".
3. **Perfil público e trilhas compartilhadas:** publicar, explorar, copiar.
4. **Seguir e feed.**
5. **Comentários, reações, denúncias e moderação.**
6. **Depois:** sync do quadro pessoal entre dispositivos (item 2 da V1 no roadmap).

Cada fase termina com testes (JUnit + Testcontainers no backend, Playwright no front) e deploy em produção.
