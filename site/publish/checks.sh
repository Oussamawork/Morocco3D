#!/bin/bash
# All browser checks on the minified build, about 15 minutes:  bash publish/checks.sh [LOGS]
# One command only, on the same build:                           bash publish/checks.sh LOGS node publish/roam.cjs http://localhost:8080/
# Needs the map data (build/mapdata.py restore), esbuild and Playwright with Chromium. Results in LOGS (default /tmp/rabat-checks).
cd "$(dirname "$0")/.." || exit 1
L=${1:-/tmp/rabat-checks}; shift; mkdir -p "$L"; U=http://localhost:8080/
export PATH="$PATH:${ESBUILD_DIR:-/tmp/esbuild}/node_modules/.bin"
command -v esbuild >/dev/null || npm install --silent --no-save --prefix "${ESBUILD_DIR:-/tmp/esbuild}" esbuild
rm -rf dist; mkdir dist; cp -r server dist/server; cp -r web dist/web; bash build/dist.sh dist/web 2>/dev/null || exit 1
PORT=8080 node --import "$PWD/build/sample-weather.mjs" dist/server/local.mjs > "$L/server.log" 2>&1 & P=$!; trap 'kill $P' EXIT; sleep 2
if [ $# -gt 0 ]; then "$@"; exit; fi
rm -f "$L"/check-*.log
t() { local name=$1 most=$2; shift 2; timeout "$most" node "$@" > "$L/check-$name.log" 2>&1; }
# four lanes at a time
(t func 560 build/func.cjs $U; t turn 250 test/turn.cjs $U; t noise 300 test/noise.cjs $U; t memory 200 test/memory.cjs $U; t room 480 test/room.cjs $U) & A=$!
(t desktop 560 test/guide.cjs $U "" desktop; t people 400 test/people.cjs $U "" desktop; t faults 600 test/faults.cjs $U) & B=$!
(t phone 400 test/guide.cjs $U "" phone; t arabic 150 test/guide.cjs $U "" arabic; t walk-consuls 300 test/walk.cjs $U "" phone Consuls; t walk-hassan 300 test/walk.cjs $U "" phone Hassan; t walk-stadium 300 test/walk.cjs $U "" phone stadium) & C=$!
(t back 300 test/back.cjs $U; t share 480 test/share.cjs $U; t search 150 test/search.cjs $U; t secure 250 test/secure.cjs $U; t limits 60 test/limits.mjs; t kept 60 test/kept.mjs; t tour 400 test/tour.cjs $U) & D=$!
wait $A $B $C $D
# these fail on a busy machine, so they run alone
t drag 200 test/drag.cjs $U; t planes-desktop 300 test/planes.cjs $U "" desktop; t planes-phone 300 test/planes.cjs $U "" phone
# a check that stopped early shows as too few lines: compare the numbers with PUBLISHING.md
for f in "$L"/check-*.log; do n=${f##*/check-}; echo "${n%.log}: $(grep -c '^ok' "$f") ok"; grep -vE '^ok| passed 0 failed' "$f" | head -4 | cut -c1-200; done
