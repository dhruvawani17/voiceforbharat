#!/bin/bash

# Load backend environment variables if present
if [ -f backend/.env.local ]; then
  export $(grep -v '^#' backend/.env.local | xargs)
fi

# Start local livekit-server only if configured for localhost/127.0.0.1
if [[ "$LIVEKIT_URL" == *"localhost"* || "$LIVEKIT_URL" == *"127.0.0.1"* ]]; then
  if command -v livekit-server >/dev/null 2>&1; then
    echo "Starting local LiveKit server..."
    livekit-server --dev &
  fi
fi

(cd backend && uv run python src/agent.py dev) &
(cd frontend && pnpm dev) &

# Wait for all background jobs
wait
