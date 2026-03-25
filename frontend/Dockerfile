# Build stage
FROM node:22.14.0-alpine AS build

WORKDIR /app
COPY . .

# This fixes the OS-level vulnerabilities Trivy is finding
RUN apk update && apk upgrade --no-cache

RUN npm install
RUN npm run build

# Production stage
FROM nginx:alpine

# This fixes the OS-level vulnerabilities Trivy is finding
RUN apk update && apk upgrade --no-cache

COPY --from=build /app/dist /usr/share/nginx/html

# Copy template + script
COPY public/config.template.js /usr/share/nginx/html/
COPY scripts/entrypoint.sh /entrypoint.sh

RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]


