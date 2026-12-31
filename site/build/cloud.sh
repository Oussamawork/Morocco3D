#!/bin/bash
# Builds and tests the map in a cloud session, with no laptop and no Chrome of anyone's.
#   site/build/cloud.sh BACKUP.tar [port]   build from this repo and the backup, then run the browser checks on the result
#   site/build/cloud.sh live                run the same checks on the published site (needs RABAT_KEY, the site's access key)
# The build leaves the files to publish in site/dist. The build test uses sample weather; the live test uses the real feed.
set -euo pipefail
cd "$(dirname "$0")/.."
checks() { local log; log=$(mktemp); node build/func.cjs "$1" | tee "$log"; grep -q ' 0 failed' "$log"; }
if [ "${1:-}" = live ]; then checks "${RABAT_SITE:-https://morocco3d.pages.dev}/?k=${RABAT_KEY:?set RABAT_KEY}"; exit; fi
tar=$(realpath "$1"); port=${2:-8080}
python3 build/mapdata.py restore "$tar"
export PATH="$PATH:${ESBUILD_DIR:-/tmp/esbuild}/node_modules/.bin"
command -v esbuild >/dev/null || npm install --silent --no-save --prefix "${ESBUILD_DIR:-/tmp/esbuild}" esbuild
rm -rf dist; mkdir dist; cp -r server dist/server; cp -r web dist/web
bash build/dist.sh dist/web
PORT=$port node --import "$PWD/build/sample-weather.mjs" dist/server/local.mjs & pid=$!; trap 'kill $pid' EXIT
for i in $(seq 20); do curl -sf -o /dev/null "http://localhost:$port/" && break; sleep .5; done
checks "http://localhost:$port/"
