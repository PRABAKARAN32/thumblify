#!/bin/sh

echo "Injecting runtime env..."

if [ -f /etc/secrets/backend-url ]; then
  export BASE_URL=$(cat /etc/secrets/backend-url | tr -d '\n' | sed 's|/$||') # Remove trailing slash if present
  echo "Loaded BASE_URL from secret"
else
  echo "Secret not found, using default BASE_URL"
  export BASE_URL=http://localhost:3000
fi

envsubst < /usr/share/nginx/html/config.template.js > /usr/share/nginx/html/config.js

exec "$@"