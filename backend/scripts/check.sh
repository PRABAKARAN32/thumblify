#!/bin/sh

# Usage: ./check.sh <CI_PIPELINE_ID>
CI_PIPELINE_ID=$1
CONTAINER_NAME="backend"
MAX_RETRIES=10
SLEEP_SECONDS=3

# Remove old container if exists
docker rm -f $CONTAINER_NAME >/dev/null 2>&1 || true

# Run backend container
docker run -d --name $CONTAINER_NAME thumblify-backend:$CI_PIPELINE_ID

echo "Waiting for backend container to be ready..."

# Retry loop for health check
for i in $(seq 1 $MAX_RETRIES); do
    if docker exec $CONTAINER_NAME curl -f http://localhost:3000/health >/dev/null 2>&1; then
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