# API

Backend da comunidade: Java 21, Spring Boot 4, PostgreSQL 16 e Flyway. Login só com GitHub (OAuth2), sessão no Postgres (Spring Session JDBC). Plano completo em [`docs/COMMUNITY.md`](../../docs/COMMUNITY.md).

Tudo fica sob `/api`: o Caddy repassa `/api/*` sem cortar o prefixo.

| Rota                                   | Uso                                                      |
| -------------------------------------- | -------------------------------------------------------- |
| `GET /api/oauth2/authorization/github` | Começa o login (o botão "Entrar com GitHub" aponta aqui) |
| `GET /api/login/oauth2/code/github`    | Callback do GitHub                                       |
| `GET /api/me`                          | Conta logada, ou 401                                     |
| `PATCH /api/me`                        | Bio, idioma (`pt-BR` ou `en`) e perfil público           |
| `GET /api/auth/csrf`                   | Escreve o cookie `XSRF-TOKEN`                            |
| `POST /api/auth/logout`                | Encerra a sessão (204)                                   |
| `GET /api/actuator/health`             | Saúde, para o monitoramento                              |

Requisições que alteram dados mandam o cabeçalho `X-XSRF-TOKEN` com o valor do cookie `XSRF-TOKEN`. Erros saem em Problem Details (RFC 9457).

## Rodar localmente

1. Crie um OAuth App de desenvolvimento no GitHub (Settings → Developer settings → OAuth Apps) com callback `http://localhost:8080/api/login/oauth2/code/github`.
2. Suba o banco: `docker compose up -d`.
3. Rode com Java 21:

```bash
GITHUB_CLIENT_ID=... GITHUB_CLIENT_SECRET=... APP_COOKIE_SECURE=false ./mvnw spring-boot:run
```

Sem Java na máquina, os testes rodam num container (usam o Docker da máquina para o Postgres de teste):

```bash
docker run --rm -v "$PWD:/app" -v devstack-m2:/root/.m2 \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -e TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal \
  -w /app maven:3.9-eclipse-temurin-21 mvn -B verify
```

## Variáveis de ambiente

| Variável                                          | Padrão                                               |
| ------------------------------------------------- | ---------------------------------------------------- |
| `SPRING_DATASOURCE_URL`                           | `jdbc:postgresql://localhost:5432/devstack`          |
| `SPRING_DATASOURCE_USERNAME` / `_PASSWORD`        | `devstack` / `devstack`                              |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`       | (obrigatórias para o login funcionar)                |
| `APP_COOKIE_SECURE`                               | `true` (use `false` só em `http://localhost`)        |
| `APP_LOGIN_SUCCESS_URL` / `APP_LOGIN_FAILURE_URL` | `/app/#/comunidade` / `/app/#/comunidade?erro=login` |
