# Minify every module for the live site (needs esbuild). New files in web/js need no entry here.
for f in web/js/*.js; do esbuild "$f" --minify --format=esm --charset=utf8 --outfile="$1/js/${f##*/}"; done
cp web/index.html "$1/"
# Fetched only near the ground and in walk mode.
for f in streets walk; do esbuild web/js/$f.js --minify --format=esm --charset=utf8 --outfile="$1/js/$f.js"; done
