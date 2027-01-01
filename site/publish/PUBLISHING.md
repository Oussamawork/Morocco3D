# Publishing

**A merge into `main` goes live on rabat3d.com by itself.** The workflow is `.github/workflows/live.yml`; its runs are under Actions on GitHub.

1. Open a pull request into `main`. Every push to it is built and gets the short check (the map on a computer and on a phone, with pictures to download), about 6 minutes.
2. Before the merge, run all checks on your own machine: `bash publish/checks.sh && bash publish/expected.sh`, about 15 minutes. GitHub does not run them: on its machines (tried on 1 January 2027) `func`, `share`, `people` and both `planes` ran out of time, `planes` even alone. In a private repository the free minutes are limited too, and releases need them: when they are used up, nothing goes live until the next month. So push finished work rather than every small step.
   Merge when everything is green. For conflicts: `publish/merge/words.py`, then `publish/merge/pick.py`. If both sides changed streets: `publish/merge/streets-index.py`.
3. The merge is built and checked once more, then `publish/deploy.mjs` sends what differs from the live site as a new version that gets no visitors yet, and reads it on rabat3d.com. Only when it is right everyone gets it, and it is read once more. After any failure, also when the run is stopped half way, the version from before is put back and the run turns red. Releases wait for each other; when several wait, only the newest runs, and it holds them all. A release that is older than the live one, such as an old run started again, is refused.

What is live: the last green run of "Publish on rabat3d.com". https://rabat3d.com/release.txt shows the commit and the time. The live Worker also carries the commit in the first line of its `manifest.txt`.

## Going back

On GitHub, open the merged pull request, press Revert and merge the new pull request: the older state goes live like any other change. In a hurry: Cloudflare, Workers, `rabat-live`, Deployments, roll back to the version before. Then revert on GitHub too, otherwise the next merge brings the fault back.

If the change had new map data, a revert alone is refused, because the live map data is newer than the list in the repository. Keep this order:

1. In Cloudflare, roll back to the last version before the new map data. That brings the old map files back too.
2. Right after that, merge the revert on GitHub. It is checked against the version that is live now, so it goes through, and it brings back everything else merged since.

If that version is no longer offered in Cloudflare, send the old map files from your copy (next section) with `--map-data` from the reverted state instead.

## Changed map data

The map data (`web/data`, `web/packs`, `web/fonts`, `web/vendor`) is kept out of this repository on purpose; only `web/packs/heads.json` is in it. The workflow leaves those files on the live site as they are. If a change needs new ones, such as `data/trees`:

1. Keep a copy of the files you are about to replace, and make a new backup part with the new ones. The repository has neither, so this is the only way to restore them.
2. In `web/js/packs.js` raise `TREES` for `data/trees`, `EDITION` for everything else. Otherwise browsers keep the old files; the script refuses to publish then.
3. `python3 build/mapdata.py list web` rewrites `build/mapdata.txt`. Commit that with the change. From then on the workflow refuses to publish until the files are live.
4. Send them first, from the computer that has all map data: `bash publish/build.sh`, then `node publish/deploy.mjs dist --map-data` with the two Cloudflare values below in the environment (add `--plan` to see what would change). This publishes that whole working copy, so do it from the finished pull request, right before the merge. In between, every other merge is refused, so merge it at once.

## Keys

The workflow needs two repository secrets in GitHub (Settings, Secrets and variables, Actions). A free private repository has neither protected branches nor protected environments, so everyone with write access could push to `main` or read these secrets with a changed workflow: give write access only to people you trust, and never push to `main` directly.

- `CLOUDFLARE_API_TOKEN`: an account API token for the Worker `rabat-live` alone, role Editor, with an end date, such as one year from now. Nothing else: no zones, no database. Put the end date in your calendar: afterwards releases fail (the site stays as it is) until there is a new one. Cloudflare's own description does not say clearly whether this role may upload files. If the first release stops with "may not upload files", nothing was published: make a token with the permission Workers Scripts, Edit instead. That one reaches every Worker in the account.
- `CLOUDFLARE_ACCOUNT_ID`

Only the job that publishes gets them. The keys of the site itself stay in Cloudflare; `keep_bindings` keeps them without reading them, and the script stops before the release if one is missing. To replace the token, roll it in Cloudflare and save the new one in GitHub.

## By hand, only while the workflow is down

First switch the workflow off (Actions, Live, the "..." menu, Disable workflow). In the folder `site`:

1. Merge the change into `main`. For conflicts: `publish/merge/words.py`, then `publish/merge/pick.py`. If both sides changed streets: `publish/merge/streets-index.py`.
2. `bash publish/checks.sh`, about 15 minutes. The expected numbers are in `publish/expected.txt`; `bash publish/expected.sh` compares them. A single failure on a busy machine may be the machine: run that check again alone.
3. `bash publish/checks.sh /tmp/rabat-checks node publish/roam.cjs http://localhost:8080/`: a round of 12 places without `ERR` lines, and two pictures to look at.
4. `node build/bundle.mjs` packs what differs from `live/manifest.txt` into `live/release-1.txt` and so on, and prints the list of fingerprints. Commit as "Pack release N" and push.
5. Fill in COMMIT, SHAS and BASE in `publish/upload.js` and run it with the `execute` tool of Cloudflare's connector. BASE is the number of files live now; the script stops if it is another number. Afterwards `files` is what bundle.mjs counted, and `bindings` holds ASSETS, BUILD, COUNTS and ESRI_KEY.
6. `bash publish/record.sh`, before anything new is merged.
7. Open the site and look at the places that changed.

## Rules

- This repository may be public or private, so treat it as public. Keys, tokens, account names and mail addresses never go in. The secrets live only in Cloudflare; `keep_bindings` keeps them without reading them.
- `/api/photo` answers with the key of the photo service: never print it, save it or put it in a picture.
- The live site works with a private repository: the walking network (`web/guide/walk.bin`) ships with it since release 34. `publish/upload.js` does not: it reads the release packs from the public address of the repository, so it needs the repository to be public for those few minutes.
- The settings of the Worker are in `publish/worker.json`. It is not called `wrangler.jsonc` on purpose: a plain `wrangler deploy` would publish the site without its map data.
- The tools that build the site are pinned with checksums in `publish/tools/package-lock.json`. Change a version there, never with `npm install` in the workflow.
- A file type that `publish/deploy.mjs` does not know stops the release. Add it there. (`build/bundle.mjs`, for publishing by hand, leaves it out without a word.)
