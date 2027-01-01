# Minify the bigger modules for the live site (needs esbuild).
for f in dock share me closeups shapes towers theatre bridges stadium stadium-site hassan geo guide-data guide i18n loading main route transit scene vehicles liveries rails kasbah oudayas chellah bus gates roofs fronts city trees boats; do esbuild web/js/$f.js --minify --format=esm --charset=utf8 --outfile="$1/js/$f.js"; done
cp web/index.html "$1/"
# Fetched only near the ground and in walk mode.
for f in streets walk; do esbuild web/js/$f.js --minify --format=esm --charset=utf8 --outfile="$1/js/$f.js"; done
