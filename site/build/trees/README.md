Trees and boats. Run in an empty working folder, with `PYTHONPATH` on this folder and `SITE` pointing at `site`:

1. `ls.py`, `get.py` the open 1 m picture of Rabat with its infrared band (Satellogic EarthView, November and December 2022, CC BY 4.0). It covers two strips: central Rabat with Salé, and the east.
2. `../ovpull.py ov base/land base/water base/land_use base/infrastructure transportation/segment buildings/building` (Overture, OpenStreetMap, ODbL), then `align.py`: how far the picture lies from the mapped buildings.
3. `det.py` single crowns and groves in the infrared. `s2b.py` four Sentinel-2 dates of 2026.
4. `zones.cjs` trees the detailed monuments bring themselves (needs a local server on port 8090).
5. `place.py` writes `trees/*.bin`, copied to `web/data/trees`. Outside the strips the number of trees per 10 m cell is an estimate, learnt where both pictures exist. Trees move off carriageways and are left out on roofs, water, pitches and monuments. Only mapped palms are certain; the avenues Mohammed V and Annakhil and the corniche are drawn with palms, other kinds are guessed. The names of the files go into `FILES` in `web/js/trees.js`.
   `drawn.py` keeps them off the roads as `web/streets` draws them: after a change to the street files run `retouch.py`, which touches only the files concerned, and `groves.py` (the stadium model's own trees); if `retouch.py` names a file, run `mapdata.py list` and raise `TREES` in `web/js/packs.js`.
   `yards.py FROM TO` adds the trees of `yards.json` (Tabriquet, filled in by chance by `yards()` in `build/streets.py`, not mapped). FROM must be tree files that do not have them yet, as `place.py` writes them; then `retouch.py`.
6. `boats.py`, `berths.py` boats lying on the river in that picture, for `DATA` in `web/js/boats.js`. Type, colour and the moving boats are invented.

Never use the Esri photo for this: its terms do not allow deriving data from it.
