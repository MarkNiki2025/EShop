FROM node:26-slim AS build
WORKDIR /repo
ENV CI=true
RUN npm install --global pnpm@12.31.0
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
ARG SERVICE
RUN pnpm install --frozen-lockfile --offline --filter eshop --filter "@eshop/${SERVICE}..."
RUN pnpm exec turbo run build --filter="@eshop/${SERVICE}"
RUN pnpm --filter "@eshop/${SERVICE}" --prod --config.inject-workspace-packages=true deploy /app

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
USER node
CMD ["node", "dist/main.js"]
