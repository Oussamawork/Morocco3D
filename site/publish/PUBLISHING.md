# Publishing a release

Release 44 is live (its "Pack release 44" commit, 1,156 files). One person or session publishes, so that two releases never cross.

The map data (`web/data`, `web/packs`, `web/fonts`, `web/vendor`) is kept out of this repository on purpose. Publishing needs a copy: `python3 build/mapdata.py restore BACKUP.tar`, then the newest trees, which are part of the release packs in `live/` of earlier commits.

## Steps, in the folder `site`

1. Merge the change into the default branch. For conflicts: `publish/merge/words.py`, then `publish/merge/pick.py`. If both sides changed streets: `publish/merge/streets-index.py`.
2. `bash publish/checks.sh`, about 15 minutes. Expected: func 45, desktop 37, phone 18, arabic 2, share 30, search 25, tour 29, walk-consuls 6, walk-stadium 6, walk-hassan 8, planes-desktop 21, planes-phone 21, turn 22, people 15, back 8, drag 4, noise 7, memory 6, faults 24, room 45, secure 16, limits 27, kept 17. A single failure on a busy machine may be the machine: run that check again alone. New checks raise these numbers, so change them here.
3. `bash publish/checks.sh /tmp/rabat-checks node publish/roam.cjs http://localhost:8080/`: a round of 12 places without `ERR` lines, and two pictures to look at.
4. `node build/bundle.mjs` packs what differs from `live/manifest.txt` into `live/release-1.txt` and so on, and prints the list of fingerprints. Commit as "Pack release N" and push.
5. Fill in COMMIT, SHAS and BASE in `publish/upload.js` and run it with the `execute` tool of Cloudflare's connector. BASE is the number of files live now; the script stops if it is another number. Afterwards `files` is what bundle.mjs counted, and `bindings` holds ASSETS, BUILD, COUNTS and ESRI_KEY. ADSB_KEY comes on top once it is set; ACCESS_KEY is no longer used and may be there or not.
6. `bash publish/record.sh`, before anything new is merged. Change the first line of this page too.
7. Open the site and look at the places that changed. Also look for messages about "Content Security Policy" in the browser's console: there must be none.

## Going back

Not tried yet. Check out the older release, restore the map data, leave `live/manifest.txt` as it is now, and publish it as a new release. Files that did not exist then go into DROP.

## Rules

- This repository may be public or private, so treat it as public. Keys, tokens, account names and mail addresses never go in. The secrets live only in Cloudflare; `keep_bindings` keeps them without reading them.
- `/api/photo` answers with the key of the photo service: never print it, save it or put it in a picture.
- The live site works with a private repository: the walking network (`web/guide/walk.bin`) ships with it since release 34. `publish/upload.js` does not: it reads the release packs from the public address of the repository, so it needs the repository to be public for those few minutes.
- A file type that `build/bundle.mjs` does not list is never published. Add it there.
