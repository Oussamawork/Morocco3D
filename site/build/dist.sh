# Minify the bigger modules for the live site (needs esbuild).
for f in closeups stadium stadium-site hassan geo guide-data guide i18n main route transit scene vehicles liveries rails; do esbuild web/js/$f.js --minify --format=esm --charset=utf8 --outfile="$1/js/$f.js"; done
cp web/index.html "$1/"
