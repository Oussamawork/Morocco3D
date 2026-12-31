# Rabat Live

A 3D map of Rabat and Salé with live aircraft, modelled weather and sea, and calculated trams and trains. Free and non-commercial: some data licences do not allow commercial use.

- `web/` the site. The map data (`web/data`, `web/packs`, `web/fonts`, `web/vendor`) is not in this repository.
- `web/js/closeups.js` detailed monuments shown on zoom; `web/js/stadium.js` is the first one.
- `web/js/oudayas.js` the Kasbah of the Oudayas in detail, fetched only when someone comes near; `web/js/kasbah.js` is the small part that is always loaded: plain walls from far, corrected house heights, and the house outlines handed to the detailed version.
- `server/` the Cloudflare Worker. It needs the secrets `ACCESS_KEY` and `ESRI_KEY`.
- `build/` data scripts, `build/dist.sh` bundles the close-ups, `build/func.cjs` runs the browser checks.

Deploying from a cloud session: the live Worker carries a text module `manifest.txt` with every asset's path, size and hash. Change the lines of the files you changed, open an assets upload session with the full list, upload only the files it asks for, then PUT the Worker with `keep_bindings: ["secret_text"]` so the keys stay. The public address is a Pages project, `morocco3d`, that forwards to the Worker.

## The visitor's guide

- `web/js/guide.js` the Guide tab, the extra lines on cards and the route on the map; `web/js/guide-data.js` places, opening times, prices and all texts in three languages; `web/js/route.js` the route finder, which runs in the browser.
- `web/guide/walk.bin` the walking network, made by `build/walknet.py` from Overture data that `build/ovpull.py` downloads. Run both again when new streets or stations open. The Worker can serve it from this repository when a release leaves it out: then update the commit and fingerprint in `server/worker.js`.
- Tram stops, frequencies and hours are at the top of `web/js/transit.js`; train stations and the airport bus at the top of `web/js/route.js`.
- `node test/guide.cjs URL [pictures folder] [desktop|phone|arabic]` checks it.
- Opening times and prices were checked in December 2026. Change the date in the texts whenever they are checked again.

## Trams and trains

- `web/js/vehicles.js` the detailed trams and trains shown on zoom, `web/js/liveries.js` their paint, `web/js/rails.js` tracks, wires, stops and platforms. From far away `scene.js` draws simple blocks.
- `web/js/tracks.js` the mapped tracks, made by `build/tracks.py` from Overture data (OpenStreetMap, ODbL) that `build/ovpull.py` downloads. Run it again when a line is extended.
- The map data gives no running side: trains are drawn on the right-hand track, which is an assumption. Positions are calculated from timetables.
- `node test/vehicles.cjs URL FOLDER [night] [car ...]` takes a picture of every car.
