# Rabat Live

A 3D map of Rabat and Salé with live aircraft, modelled weather and sea, and calculated trams and trains. Free and non-commercial: some data licences do not allow commercial use.

- `web/` the site. The map data (`web/data`, `web/packs`, `web/fonts`, `web/vendor`) is not in this repository.
- `web/js/closeups.js` detailed monuments shown on zoom; `web/js/stadium.js` is the first one.
- `server/` the Cloudflare Worker. It needs the secrets `ACCESS_KEY` and `ESRI_KEY`.
- `build/` data scripts, `build/dist.sh` bundles the close-ups, `build/func.cjs` runs the browser checks.

Deploying from a cloud session: the live Worker carries a text module `manifest.txt` with every asset's path, size and hash. Change the lines of the files you changed, open an assets upload session with the full list, upload only the files it asks for, then PUT the Worker with `keep_bindings: ["secret_text"]` so the keys stay. The public address is a Pages project, `morocco3d`, that forwards to the Worker.
