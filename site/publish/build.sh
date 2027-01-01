#!/bin/bash
# Builds the site into dist/: bash publish/build.sh   (needs esbuild; works with and without the map data)
set -e; cd "$(dirname "$0")/.."
E=${ESBUILD_DIR:-/tmp/tools}; export PATH="$PATH:$E/node_modules/.bin"; command -v esbuild >/dev/null || { mkdir -p "$E"; cp publish/tools/package*.json "$E"; npm ci --silent --ignore-scripts --prefix "$E"; }
rm -rf dist; mkdir dist; cp -r server dist/server; cp -r web dist/web; node publish/borrow.mjs dist/web; bash -e build/dist.sh dist/web 2>/tmp/esbuild.log || { cat /tmp/esbuild.log; exit 1; }
