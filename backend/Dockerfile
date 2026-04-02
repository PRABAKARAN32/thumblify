FROM node:22.14.0-alpine3.22@sha256:cf38e1f3c28ac9d81cdc0c51d8220320b3b618780e44ef96a39f76f7dbfef023

WORKDIR /app

RUN apk update && apk upgrade --no-cache && \
    apk add --no-cache curl && \
    npm install -g npm@latest

COPY package*.json ./
RUN npm ci --omit=dev

COPY dist ./dist

# Copy entrypoint FIRST (as root)
COPY scripts/entrypoint.sh /entrypoint.sh

# Set permissions as root
RUN chown node:node /entrypoint.sh && \
    chmod +x /entrypoint.sh

# Now switch user
USER node

EXPOSE 3000

ENTRYPOINT ["sh", "/entrypoint.sh"]

CMD ["node", "dist/server.js"]