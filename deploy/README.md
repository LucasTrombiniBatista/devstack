# Deploy na VPS

Site (Next.js), app web (estático), API (Spring Boot) e PostgreSQL num só domínio, atrás do Caddy:

| Caminho  | Destino                       |
| -------- | ----------------------------- |
| `/api/*` | API (`api:8080`)              |
| `/app/*` | App web (`/srv/devstack/app`) |
| resto    | Site (`site:3100`)            |

O workflow `Deploy` (`.github/workflows/deploy.yml`) roda a cada push na `main`: monta as imagens da API e do site no GHCR, compila o app, copia tudo para `/srv/devstack` e sobe a versão nova. No fim, confere `https://<domínio>/api/actuator/health`.

## Configuração (uma vez)

### 1. VPS (Hostinger, Docker já instalado pelo painel)

Pelo terminal do painel ou por SSH como root:

```bash
# Usuário só para o deploy, com acesso ao Docker
adduser --disabled-password --gecos "" deploy
usermod -aG docker deploy
mkdir -p /srv/devstack && chown deploy:deploy /srv/devstack

# Firewall: só SSH, HTTP e HTTPS
ufw allow OpenSSH && ufw allow 80,443/tcp && ufw --force enable
```

Na sua máquina, gere uma chave só para o deploy e instale a pública na VPS:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/devstack_deploy -N "" -C "deploy"
ssh-copy-id -i ~/.ssh/devstack_deploy.pub deploy@<IP-da-VPS>
```

Crie `/srv/devstack/.env` (modelo em `deploy/.env.example`) como usuário `deploy`, com `chmod 600`. Gere a senha do banco com `openssl rand -base64 32`.

### 2. Domínio

- Registro `A` do domínio e de `www` para o IP da VPS.
- Com Cloudflare: deixe o proxy **desligado** (nuvem cinza) até o primeiro deploy, para o Caddy emitir o certificado. Depois ligue (nuvem laranja) e use SSL/TLS **Full (strict)**.

### 3. GitHub

- OAuth App de produção: callback `https://<domínio>/api/login/oauth2/code/github`. Client ID e Secret vão para o `.env` da VPS.
- Repositório → Settings → Secrets and variables → Actions:
  - Secrets: `VPS_HOST` (IP), `VPS_USER` (`deploy`), `VPS_SSH_KEY` (conteúdo de `~/.ssh/devstack_deploy`, a chave privada).
  - Variables: `DOMAIN` (o domínio) e `DEPLOY_VPS` = `true` (liga o workflow).
- Settings → Environments: o workflow usa o ambiente `production`; dá para exigir aprovação manual antes de cada deploy.

### 4. Primeiro deploy

Actions → Deploy → Run workflow. Depois:

- `https://<domínio>` mostra o site;
- `https://<domínio>/app/` abre o app;
- `https://<domínio>/api/actuator/health` responde `{"status":"UP"}`.

## Comandos úteis na VPS

```bash
cd /srv/devstack
docker compose ps
docker compose logs -f api
docker compose exec -T db pg_dump -U devstack -Fc devstack > backup-$(date +%F).dump
```
