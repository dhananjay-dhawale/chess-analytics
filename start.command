#!/bin/bash
set -e
cd "$(dirname "$0")"

if [ ! -x frontend/node_modules/.bin/vite ]; then
  (cd frontend && npm ci)
fi

cd backend
./mvnw -q package
java -jar target/chess-analytics-1.0.0-SNAPSHOT.jar --server.address=127.0.0.1 &
backend_pid=$!
trap 'kill "$backend_pid" 2>/dev/null || true' EXIT

for attempt in {1..60}; do
  kill -0 "$backend_pid" || exit 1
  if curl -fsS http://127.0.0.1:8080/healthz 2>/dev/null | grep -qx ok; then
    cd ../frontend
    ./node_modules/.bin/vite --strictPort --open
    exit
  fi
  sleep 1
done
echo "The backend did not start within 60 seconds." >&2
exit 1
