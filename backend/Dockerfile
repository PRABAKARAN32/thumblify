FROM node:22.14.0-alpine

WORKDIR /app

COPY package*.json ./

# This fixes the OS-level vulnerabilities Trivy is finding
RUN apk update && apk upgrade --no-cache

RUN npm install

COPY . .

RUN npm run build
RUN apk add --no-cache curl

EXPOSE 3000

CMD ["node", "dist/server.js"]