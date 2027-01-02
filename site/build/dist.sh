# Minify every module for the live site (needs esbuild). New files in web/js need no entry here.
for f in web/js/*.js; do esbuild "$f" --minify --format=esm --charset=utf8 --outfile="$1/js/${f##*/}"; done
cp web/index.html "$1/"
node "$(dirname "$0")/preload.mjs" "$1" && node "$(dirname "$0")/first.mjs" "$1"
node "$(dirname "$0")/pages.mjs" "$1" && node "$(dirname "$0")/places.mjs" "$1" && node "$(dirname "$0")/inline.mjs" "$1"
