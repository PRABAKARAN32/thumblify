FROM node:22.14.0-alpine

WORKDIR /app

# Upgrade OS packages (fixes Alpine-level CVEs)
RUN apk update && apk upgrade --no-cache && \
    apk add --no-cache curl && \
    npm install -g npm@latest

COPY package*.json ./

# Use npm ci for reproducible installs, omit dev deps in production
RUN npm ci --omit=dev

COPY . .

RUN npm run build

# Run as non-root user (built into node image)
USER node

EXPOSE 3000

CMD ["node", "dist/server.js"]