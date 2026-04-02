FROM nginx:1.29.7-alpine@sha256:84885adffd682b5bfffc4b84f629efc60c4003e2784af5bedb68bece85babc01

# This fixes the OS-level vulnerabilities Trivy is finding
RUN apk update && apk upgrade --no-cache

COPY dist /usr/share/nginx/html

# Copy template + script
COPY public/config.template.js /usr/share/nginx/html/
COPY scripts/entrypoint.sh /entrypoint.sh

RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]

CMD ["nginx", "-g", "daemon off;"]