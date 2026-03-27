# ─── Stage 1: Build ───────────────────────────────────────
FROM node:22.14.0-alpine AS builder

WORKDIR /app

RUN apk update && apk upgrade --no-cache && \
    npm install -g npm@latest

COPY package*.json ./

# Install everything (tsc, eslint, nodemon, etc. all needed here)
RUN npm ci

COPY . .

# tsc is available now, compile TS → dist/
RUN npm run build

# ─── Stage 2: Production ──────────────────────────────────
FROM node:22.14.0-alpine

WORKDIR /app

RUN apk update && apk upgrade --no-cache && \
    apk add --no-cache curl && \
    npm install -g npm@latest

COPY package*.json ./

# Only runtime deps, no dev tools
RUN npm ci --omit=dev

# Copy only the compiled output from builder
COPY --from=builder /app/dist ./dist

USER node

EXPOSE 3000

CMD ["node", "dist/server.js"]