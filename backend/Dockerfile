FROM node:22.14.0-alpine3.22@sha256:cf38e1f3c28ac9d81cdc0c51d8220320b3b618780e44ef96a39f76f7dbfef023

WORKDIR /app

RUN apk update && apk upgrade --no-cache && \
    apk add --no-cache curl && \
    npm install -g npm@latest

COPY package*.json ./

# Only runtime deps, no dev tools
RUN npm ci --omit=dev

# Copy only the compiled output from builder
COPY dist ./dist

USER node

EXPOSE 3000

COPY scripts/entrypoint.sh /entrypoint.sh

# Change the permissions of the entrypoint script to be executable by the node user
RUN chown node:node /entrypoint.sh && \
    chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]