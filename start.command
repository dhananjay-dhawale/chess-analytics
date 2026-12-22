#!/bin/bash
set -e
cd "$(dirname "$0")/frontend"
if [ ! -x node_modules/.bin/vite ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci
fi
exec ./node_modules/.bin/vite --strictPort --open
