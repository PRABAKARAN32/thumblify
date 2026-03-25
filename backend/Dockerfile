FROM node:22.14.0-alpine

# This fixes the OS-level vulnerabilities Trivy is finding
RUN apk update && apk upgrade --no-cache

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build
RUN apk add --no-cache curl

EXPOSE 3000

CMD ["node", "dist/server.js"]