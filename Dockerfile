# syntax=docker/dockerfile:1

FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --only=production

FROM node:26-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:26-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV BACKEND_URL=http://127.0.0.1:8080

RUN apk add --no-cache apache2 apache2-proxy && mkdir -p /run/apache2

COPY docker/httpd.conf /usr/local/apache2/conf/httpd.conf
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY docker/apache.conf /etc/apache2/conf.d/lelviv-admin.conf

USER node

EXPOSE 80

CMD ["sh", "-c", "HOSTNAME=127.0.0.1 PORT=3000 node /app/server.js & exec httpd -D FOREGROUND"]
