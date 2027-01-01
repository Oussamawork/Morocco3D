#!/bin/bash
# After a release is live: bash publish/record.sh   writes live/manifest.txt and commits it. Run it before anything new is merged: the next release is packed against this list.
cd "$(dirname "$0")/.." || exit 1
node build/bundle.mjs --done && git add live/manifest.txt && git commit -qm "Record what is live" && git push -q origin HEAD && git log -1 --format='%h %s'
