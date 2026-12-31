#!/bin/bash
# Builds and tests the map in a cloud session, from this repo and the backup alone. Usage: site/build/cloud.sh BACKUP.tar [port]
# Leaves the files to publish in site/dist and runs the browser checks (func.cjs) against exactly those files.
set -euo pipefail
cd "$(dirname "$0")/.."; tar=$(realpath "$1"); port=${2:-8080}
python3 build/mapdata.py restore "$tar"
export PATH="$PATH:${ESBUILD_DIR:-/tmp/esbuild}/node_modules/.bin"
command -v esbuild >/dev/null || npm install --silent --no-save --prefix "${ESBUILD_DIR:-/tmp/esbuild}" esbuild
rm -rf dist; mkdir dist; cp -r server dist/server; cp -r web dist/web
bash build/dist.sh dist/web
PORT=$port node dist/server/local.mjs & pid=$!; trap 'kill $pid' EXIT
for i in $(seq 20); do curl -sf -o /dev/null "http://localhost:$port/" && break; sleep .5; done
node build/func.cjs "http://localhost:$port/" | tee /tmp/rabat-func.txt
grep -q ' 0 failed' /tmp/rabat-func.txt
