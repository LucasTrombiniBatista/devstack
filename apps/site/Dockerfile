# Imagem do site (Next.js standalone). O contexto do build é a raiz do monorepo:
#   docker build -f apps/site/Dockerfile .
FROM node:24-slim AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter @devstack/site...
RUN pnpm --filter @devstack/site build

FROM node:24-slim
ENV NODE_ENV=production PORT=3100 HOSTNAME=0.0.0.0
WORKDIR /app
# O standalone já traz o servidor, as dependências usadas e os arquivos lidos em tempo de execução.
COPY --from=build --chown=node:node /repo/apps/site/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/site/.next/static ./apps/site/.next/static
# O servidor lê caminhos relativos à pasta do site (fontes da imagem OG, screenshots).
WORKDIR /app/apps/site
USER node
EXPOSE 3100
CMD ["node", "server.js"]
