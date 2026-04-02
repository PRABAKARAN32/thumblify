#!/bin/sh

echo "Injecting backend runtime env..."

# SESSION_SECRET
if [ -f /etc/secrets/session-secret ]; then
  export SESSION_SECRET=$(cat /etc/secrets/session-secret | tr -d '\n')
  echo "Loaded SESSION_SECRET"
else
  echo "SESSION_SECRET not found"
fi

# MONGODB_URL
if [ -f /etc/secrets/mongodb-url ]; then
  export MONGODB_URI=$(cat /etc/secrets/mongodb-url | tr -d '\n')
  echo "Loaded MONGODB_URL"
else
  echo "MONGODB_URL not found"
fi

# GEMINI_API_KEY
if [ -f /etc/secrets/gemini-api-key ]; then
  export GEMINI_API_KEY=$(cat /etc/secrets/gemini-api-key | tr -d '\n')
  echo "Loaded GEMINI_API_KEY"
else
  echo "GEMINI_API_KEY not found"
fi

# CLOUDINARY_URL
if [ -f /etc/secrets/cloudinary-url ]; then
  export CLOUDINARY_URL=$(cat /etc/secrets/cloudinary-url | tr -d '\n')
  echo "Loaded CLOUDINARY_URL"
else
  echo "CLOUDINARY_URL not found"
fi

echo "All env variables injected 🚀"

# Start your backend 
exec node dist/server.js