FROM node:22.14.0-alpine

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

CMD ["node", "dist/server.js"]