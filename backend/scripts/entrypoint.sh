#!/bin/sh

echo "Injecting backend runtime env..."

# SESSION_SECRET
if [ -f /etc/secrets/session-secret ]; then
  export SESSION_SECRET=$(cat /etc/secrets/session-secret | tr -d '\n')
  echo "Loaded SESSION_SECRET"
else
  echo "SESSION_SECRET not found"
fi

# MONGODB_URI
if [ -f /etc/secrets/mongodb-uri ]; then
  export MONGODB_URI=$(cat /etc/secrets/mongodb-uri | tr -d '\n')
  echo "Loaded MONGODB_URI"
else
  echo "MONGODB_URI not found"
fi

# CLOUDFLARE_API_TOKEN
if [ -f /etc/secrets/cloudflare-api-token ]; then
  export CLOUDFLARE_API_TOKEN=$(cat /etc/secrets/cloudflare-api-token | tr -d '\n')
  echo "Loaded CLOUDFLARE_API_TOKEN"
else
  echo "CLOUDFLARE_API_TOKEN not found"
fi

# CLOUDFLARE_ACCOUNT_ID
if [ -f /etc/secrets/cloudflare-account-id ]; then
  export CLOUDFLARE_ACCOUNT_ID=$(cat /etc/secrets/cloudflare-account-id | tr -d '\n')
  echo "Loaded CLOUDFLARE_ACCOUNT_ID"
else
  echo "CLOUDFLARE_ACCOUNT_ID not found"
fi

# CLOUDINARY_URL
if [ -f /etc/secrets/cloudinary-url ]; then
  export CLOUDINARY_URL=$(cat /etc/secrets/cloudinary-url | tr -d '\n')
  echo "Loaded CLOUDINARY_URL"
else
  echo "CLOUDINARY_URL not found"
fi

# ALLOWED_ORIGINS

if [ -f /etc/secrets/allowed-origins ]; then
  export ALLOWED_ORIGINS=$(cat /etc/secrets/allowed-origins | tr -d '\n')
  echo "Loaded ALLOWED_ORIGINS"
else
  echo "ALLOWED_ORIGINS not found"
fi

echo "All env variables injected 🚀"

exec "$@"