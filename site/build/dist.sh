# Bundle the close-up models into one small file for the live site (needs esbuild).
esbuild web/js/closeups.js --bundle --minify --format=esm --charset=utf8 --external:three --external:./scene.js --external:./models.js --external:./city.js --outfile="$1/js/closeups.js"
cp web/index.html "$1/"
