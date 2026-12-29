FROM node:26-slim AS build
WORKDIR /repo
ENV CI=true NEXT_TELEMETRY_DISABLED=1
RUN npm install --global pnpm@12.31.0
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
ARG APP
RUN pnpm install --frozen-lockfile --offline --filter eshop --filter "@eshop/${APP}..."
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
RUN pnpm exec turbo run build --filter="@eshop/${APP}"
RUN mkdir -p "frontend/${APP}/public" \
  && cp -r "frontend/${APP}/public" "frontend/${APP}/.next/standalone/frontend/${APP}/public" \
  && cp -r "frontend/${APP}/.next/static" "frontend/${APP}/.next/standalone/frontend/${APP}/.next/static" \
  && mv "frontend/${APP}/.next/standalone/frontend/${APP}" "frontend/${APP}/.next/standalone/frontend/app"

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
ARG APP
COPY --from=build --chown=node:node /repo/frontend/${APP}/.next/standalone ./
USER node
CMD ["node", "frontend/app/server.js"]
