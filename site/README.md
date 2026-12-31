# Rabat Live

A 3D map of Rabat and Salé with live aircraft, modelled weather and sea, and calculated trams and trains. Free and non-commercial: some data licences do not allow commercial use.

- `web/` the site. The map data (`web/data`, `web/packs`, `web/fonts`, `web/vendor`) is not in this repository.
- `web/js/closeups.js` detailed monuments shown on zoom; `web/js/stadium.js` is the first one.
- `server/` the Cloudflare Worker. It needs the secrets `ACCESS_KEY` and `ESRI_KEY`.
- `build/` data scripts, `build/dist.sh` bundles the close-ups, `build/func.cjs` runs the browser checks.
