#!/bin/sh

# Usage: ./check.sh <CI_PIPELINE_ID> <MONGODB_URI> <SESSION_SECRET> <GEMINI_API_KEY>

CI_PIPELINE_ID=$1
MONGODB_URI=$2
SESSION_SECRET=$3
GEMINI_API_KEY=$4
DOCKER_USERNAME=$5

CONTAINER_NAME="backend"
PORT=3000
MAX_RETRIES=10
SLEEP_SECONDS=3

# Check that all required arguments are provided
if [ -z "$CI_PIPELINE_ID" ] || [ -z "$MONGODB_URI" ] || [ -z "$SESSION_SECRET" ] || [ -z "$GEMINI_API_KEY" ]; then
    echo "❌ Missing required arguments."
    echo "Usage: ./check.sh <CI_PIPELINE_ID> <MONGODB_URI> <SESSION_SECRET> <GEMINI_API_KEY>"
    exit 1
fi

# Install curl
apk update
apk add curl

# Check curl is avilabel
apk info


# Remove old container if exists
docker rm -f $CONTAINER_NAME >/dev/null 2>&1 || true

# List docker Images
docker images -a

# Run backend container with provided environment variables
docker run -d \
  --name $CONTAINER_NAME \
  -p $PORT:$PORT \
  -e PORT=$PORT \
  -e MONGODB_URI="$MONGODB_URI" \
  -e SESSION_SECRET="$SESSION_SECRET" \
  -e GEMINI_API_KEY="$GEMINI_API_KEY" \
  $DOCKER_USERNAME/thumblify-backend-test:$CI_PIPELINE_ID

echo "Waiting for backend container to be ready on port $PORT..."

# Retry loop for health check
for i in $(seq 1 $MAX_RETRIES); do
    if docker exec $CONTAINER_NAME curl -f http://localhost:$PORT/health >/dev/null 2>&1; then
        echo "✅ Backend is healthy!"
        exit 0
    else
        echo "Attempt $i/$MAX_RETRIES: backend not ready yet..."
        sleep $SLEEP_SECONDS
    fi
done

echo "❌ Backend failed to start or health check failed after $MAX_RETRIES attempts."
docker logs $CONTAINER_NAME
exit 1