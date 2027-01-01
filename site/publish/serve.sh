#!/bin/bash
# Runs one command against the built site on port 8080: bash publish/serve.sh node publish/smoke.cjs http://localhost:8080/
# Map data that is not here comes from the live site. The weather is a sample.
cd "$(dirname "$0")/.." || exit 1
PORT=8080 node --import "$PWD/build/sample-weather.mjs" dist/server/local.mjs live > /tmp/server.log 2>&1 & P=$!; trap 'kill $P' EXIT; sleep 2
"$@"
