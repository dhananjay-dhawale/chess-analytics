#!/bin/bash
set -e
cd "$(dirname "$0")/frontend"
if [ ! -x node_modules/.bin/vite ]; then
  npm ci
fi
exec ./node_modules/.bin/vite --strictPort --open
