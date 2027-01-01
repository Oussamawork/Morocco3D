# Rabat Live

A 3D map of Rabat and Salé with live aircraft, modelled weather and sea, and calculated trams and trains. Free and non-commercial: some data licences do not allow commercial use.

- `web/` the site. The map data (`web/data`, `web/packs`, `web/fonts`, `web/vendor`) is not in this repository.
- `web/js/closeups.js` detailed monuments shown on zoom; `web/js/stadium.js` is the first one.
- `web/js/agdal-far.js` and `web/js/agdal.js` Rabat Agdal station, in the same two steps.
- `web/js/gare-far.js` and `web/js/gare.js` the intercity bus station of 2022, in the same two steps. Its coaches and taxis are decoration. `web/js/bus-trees.js` plants the ground around it.
- `web/js/marina-far.js`, `web/js/marina.js` and `web/js/marina-round.js` (car park, lawns, pool club, skate park around it) Bouregreg Marina: quays, apartment blocks, restaurants, boatyard and harbour mouth, in the same two steps. The boats and pontoons are in `boats.js`. What is assumed is named at the top of `marina.js`; restaurants carry no names, and the boats ashore are decoration.
- `web/js/kamra-far.js` and `web/js/kamra.js` Al Kamra, the bus station until 2022, as it stands today with its garden, in the same two steps.
- `web/js/telecom-far.js` and `web/js/telecom.js` the Maroc Telecom tower with its auditorium and square, in the same two steps. No free photograph was found: the shape follows the builders' published description and the mapped outline.
- `web/js/zoo-far.js` and `web/js/zoo.js` Rabat Zoo. Far away the map's own houses stay; `foldAway` in `closeups.js` removes them once the detailed zoo is there. `web/js/zoo-data.js` is made by `build/zoo.py` from OpenStreetMap, `web/js/animals.js` builds the animals, `web/js/zoo-names.js` the names seen from close by.
- `web/js/nouzhat-far.js` and `web/js/nouzhat.js` the Nouzhat Hassan garden, with `web/js/nouzhat-data.js` from `build/nouzhat.py`. `web/js/plots.js` holds the tools for places drawn from outlines on sloping ground; `replant` in `trees.js` clears trees out of their way.
- `web/js/plages-far.js` and `web/js/plages.js` Rabat beach with its promenade building and jetties, and Salé beach, in the same two steps. The first lines say what is mapped and what is a guess. `spots` holds the parasols, for anything that must keep out of their way.
- `web/js/station-far.js` the plain Rabat Ville station everyone loads; `web/js/station.js` the detailed one, fetched when zoomed in. Its first lines name the photos used and the parts that are guesses.
- `web/js/parliament-far.js` and `web/js/parliament.js` the Parliament in the same two steps, outside only, with its garden, fence and gate in `web/js/parliament-garden.js`; `web/js/officers.js` the police cars and the emblem that both places share; `web/js/crew.js` the officers as figures with uniforms, poses and small movements. The police cars and officers at both places are an illustration. Nothing about how a place is really guarded belongs in these files.
- `web/js/sale-far.js` old Salé from far away; `web/js/medersa.js` the Marinid Medersa and `web/js/mosque-sale.js` the Great Mosque in detail, the mosque from outside and above only. `web/js/sale-kit.js` holds the shapes and painted surfaces they share. Every ornament is drawn in code; no photograph is copied.
- `web/js/assounna-far.js` and `web/js/assounna.js` Assounna Mosque with its forecourt in the same two steps. Outline from OpenStreetMap, heights scaled from photographs; the first lines of `assounna.js` name what is assumed. Inside, only the open courtyard is drawn.
- `web/js/salesights-far.js` and `web/js/salesights.js` Sidi Ben Achir, the aqueduct and the clock tower of Salé, in the same two steps. The far one also takes the aqueduct out of the list of ramparts. The first lines of `salesights.js` say what is assumed.
- `web/js/theatremv-far.js` and `web/js/theatremv.js` Théâtre Mohammed V in the same two steps. Its first lines say what was seen and what is a guess.
- `web/js/library-far.js` and `web/js/library.js` the National Library in the same two steps.
- `web/js/essais-far.js`, `web/js/essais.js` and `web/js/essais-trees.js` Jardin d'Essais: far view, detailed garden, and its own trees (with those of the library's plaza).
- `web/js/bankmaroc-far.js` and `web/js/bankmaroc.js` the street front of Bank Al-Maghrib in the same two steps, only what a passer-by sees. Nothing about the inside or how the place is guarded belongs in it.
- `web/js/poste-far.js` and `web/js/poste.js` the central post office in the same two steps. Its clock shows the map's time.
- `web/js/police-far.js` and `web/js/police.js` the police headquarters in Hay Riad in the same two steps, outside only; `web/js/police-edge.js` the wall, the corner and the streets around it; `web/js/police-gate.js` the entrance at the street corner and the emblem fountain, after the Le360 film. Its police cars and officers come from `officers.js` and are an illustration. Nothing about how the place is really guarded belongs in it.
- `web/js/arribat-far.js` and `web/js/arribat.js` Arribat Center with the Marriott in the same two steps. The shops carry no names; the gardens and the inside of the streets are partly assumed.
- `web/js/stades-far.js` and `web/js/stades.js` Moulay El Hassan and Al Medina stadiums, one building kit with two sets of measures. Moulay El Hassan follows a photo of its south-west side. Al Medina follows written descriptions and its map outline; its height, seat colours and light colours are assumed.
- `web/js/stades-site.js` the ground round both: paving, lawns, fence, lamps, trees and the Ibn Yassine sports hall. Its first lines say what was seen and what is assumed. The outlines in `GROUNDS` and the `STADES` outlines in `build/streets.py` must stay the same shape.
- `web/js/medina-far.js`, `web/js/market.js` and `web/js/mosques.js` the medina's central market, Moulay Slimane Mosque and the Great Mosque of Rabat in the same two steps. The mosques are outside only. The far file also removes the stretch of city wall that the map draws in front of the market, and the plain minarets.
- `web/js/medina-life.js` what stands around the central market (stalls, benches, trees, tricycles, people, the kerb towards the tram) and the ground behind the Great Mosque (paved yards, planting, running track and pitches with outlines from OpenStreetMap). Loaded only from close by. Ground layers of the map that come after the 3D city (`guide.js`, `me.js`) stay hidden while empty, because each group of them makes the map draw the whole ground again.
- `web/js/faculties.js` the university campuses, outside only, with their outlines in `web/js/faculties-plan.js`. Nothing of them is in the first view: the plain boxes stay until someone comes near (`SCHOOLS` in `closeups.js`), then `takeOver` folds the boxes with the same outlines away. The first lines name the photos used and the parts that are guesses. To add one: its outlines in `PLAN`, a builder in `CAMPUS`, its place in `SCHOOLS`.
- `web/js/faculties.js` the university campuses, outside only, with their outlines in `web/js/faculties-plan.js`. Nothing of them is in the first view: the plain boxes stay until someone comes near (`SCHOOLS` in `closeups.js`), then `takeOver` folds the boxes with the same outlines away. The first lines name the photos used and the parts that are guesses. To add one: its outlines in `PLAN`, a builder in `CAMPUS`, its place in `SCHOOLS`. Roof equipment is invented, and so are the fronts, storeys and entrances of the campuses made by `plain`.
- `web/js/campus-ground.js` the lawns, paths, drives, pitches and car parks of those campuses, painted into one picture per campus and laid on the real relief; fetched by `faculties.js` when someone is within about a kilometre. Its data, `web/js/campus-plan.js`, is written by `build/campusground.py` from OpenStreetMap and from the colours of the ground photo.
- `web/js/park.js` Hassan II Park on its real slope, `web/js/promenade.js` the promenade on the Rabat bank, `web/js/park-kit.js` what both share. Both are fetched only when someone comes near. Their plans, `park-plan.js` and `promenade-plan.js`, come from `build/park.py` and `build/promenade.py` (OpenStreetMap); `park-far.js` is the rough outline inside which `streets.js` draws nothing.
- `web/js/cathedral-far.js` and `web/js/cathedral.js` Saint-Pierre Cathedral in the same two steps, outside only. The plan is from OpenStreetMap and the heights were worked out from six Wikimedia Commons photos, good to about a metre. The low church buildings, the court and the night lighting are partly assumed.
- `web/js/phare-far.js` and `web/js/phare.js` the lighthouse on Borj Sirat, `web/js/rottembourg-far.js` and `web/js/rottembourg.js` Fort Rottembourg, both in the same two steps. The light blinks as in the light list: twice dark every six seconds.
- `web/js/kasralbahr-far.js` and `web/js/kasralbahr.js` the Four Seasons at Kasr Al Bahr. Outlines are mapped, but no recent photo could be looked at: façades, domes, pools and gardens are assumed and the first lines say so. Correct them when photos are at hand.
- `web/js/malls.js` and `web/js/malls-plan.js` Le Carrousel with the Story hotel, Mega Mall, the Sofitel and the Ritz-Carlton: no model is loaded until someone comes near, the map's plain boxes stand there till then (as with `faculties.js`, whose tools it uses). Outlines, pools, garden beds and sun shelters are mapped; what is assumed is named in its first lines. The ground round them is in `build/streets.py`.
- `web/js/coast.js` loose rocks, lanterns and the furniture of the lighthouse square, fetched near the shore; `web/js/coast-ground.js` the ground there as one mesh: cliffs, shelf, heath, the sandy cove, foam, the square's paving; `web/js/coast-plots.js` the outlines of the square, its beds and the empty plots round the fort and the hotel. `web/js/coast-far.js` is always loaded: the line of the shore, the palms and trees for `trees.js`, the lamps for `night.js`, and `CUT`, which takes the sloping height data away in front of the real shore (a `pad` whose `z` also gets the old height). What is seen and what is assumed stands at the top of `coast-ground.js`.
- `web/js/gone.js` houses near the fort that OpenStreetMap marks as demolished in 2026. The older building data still holds them, so they are folded away. Delete the file's use when the building data is renewed.
- `web/js/airport-far.js` and `web/js/airport.js` Rabat-Salé Airport in the same two steps: today's terminal, the new one (built, not yet open when checked in November 2026) and the old one. Civil side only, and its parked planes are decoration. `web/js/airport-ground.js` comes with them and lays the ground between the terminals: access roads, car parks, woods, the civil apron and the detailed old terminal. It takes its heights from the map and leaves fences and gates out. When the new terminal opens, put planes at its bridges and move the landmark, the bus stop in `route.js` and the text in `i18n.js`.
- `web/js/hospitals-far.js` and `web/js/hospitals.js` the hospitals in the same two steps, outside only, all detailed ones in one file. What is assumed is named at the top of `hospitals.js`. The five older ones have no plain version of their own: the map's buildings stay and `hospitals.js` puts walls in front of them. Emergency entrances and phone numbers go on a card only when they come from the hospital or the ministry.
- `web/js/grounds.js` furnishes the ground round the hospitals: trees, shrubs, lamps, benches, railings, barriers, bus shelters, ambulances, and a picture of the tidy ground for views from far away. The places come from `web/js/hospitals-things.js`, made by `build/things.py FOLDER` from the OpenStreetMap folder after `build/streets.py`. Paths, drives, barriers, bus stops and plots are mapped; lawns, trees, railings, lamps, benches, ambulances and bays are assumed. `CAMPUS` in `build/streets.py` lists the planted plots.
- `web/js/archeo-far.js` and `web/js/archeo.js` the History and Civilizations Museum in the same two steps. The first lines name what is assumed.
- `web/js/mmvi-far.js` and `web/js/mmvi.js` the Mohammed VI Museum of modern art in the same two steps. The pictures behind its arches and the sculptures are invented; the first lines name what else is assumed.
- `web/js/oudayas.js` the Kasbah of the Oudayas in detail, fetched only when someone comes near; `web/js/kasbah.js` is the small part that is always loaded: plain walls from far, corrected house heights, and the house outlines handed to the detailed version. It also holds the kasbah's own ground (`stand`, `hill`), which `streets.js` uses on foot and where it leaves out its paving, and the lamp spots for `night.js`.
- `web/js/city.js` all ordinary buildings: walls and roofs are drawn in the shaders, one clean colour per roof. Ribbed metal is only for long low buildings on land that OpenStreetMap maps as industrial (`WORKS` in `city.js`); in the palace quarter such buildings stay plain volumes. `roofing()` in `web/js/shapes.js` gives the same roof finish to detailed models. `web/js/roofs.js` puts tanks, dishes, washing lines, low walls and courtyards on them; it is fetched only near buildings and everything in it is invented. `web/js/fronts.js` adds balconies, awnings and cornices on the bays that the wall shader draws: `plan()` in `city.js` repeats the shader's sums, so change both together. `AREAS` in `city.js` says which district gets which style. No facade is copied from a real one.
- `web/js/people.js` small walking crowds at seven busy places, fetched only near them and never on weak devices; `web/js/people-far.js` says where the places are and how full. Everyone is invented: keep them under Illustration in the About text, never place them by real observation, and never let them show who guards a place. They walk on a picture of the open ground that is drawn from the street data. A model that brings its own ground or puts things in the way adds to `DECKS` or `KEEP`. `node test/people.cjs URL [pictures folder] [phone|desktop|light] [place ...]` checks them.
- `web/js/flag.js` the flag of Morocco for every pole: `flags(THREE, S, [[x, top, z, w, foot, r]], { lite })`, one draw call per model. The cloth moves on the graphics card, in the direction and strength of the modelled wind (`state.wind`, `state.windDir`), and never hangs still. Use it for every new flag instead of drawing one.
- `web/js/theatre.js` the Théâtre Royal de Rabat (formerly Grand Théâtre) and its grounds. The plan is traced from a scaled top view; heights are estimates read from photographs.
- `web/js/theatre-park.js` the plots between that theatre, the road and the Moulay Youssef bridge. Outlines, strips of grass and the walks round the theatre are mapped; that the building site and the empty plots are a park, its paths, trees, lamps and fence are assumed. Its first lines say so too.
- `web/js/trees.js` and `web/js/boats.js` trees and boats, fetched after the first view; `build/trees/` makes their data.
- `server/` the Cloudflare Worker. It needs the secrets `ACCESS_KEY` and `ESRI_KEY`.
- `build/` data scripts, `build/dist.sh` bundles the close-ups, `build/func.cjs` runs the browser checks.

Deploying from a cloud session: the live Worker carries a text module `manifest.txt` with every asset's path, size and hash. Change the lines of the files you changed, open an assets upload session with the full list, upload only the files it asks for, then PUT the Worker with `keep_bindings: ["secret_text"]` so the keys stay. The public address is a Pages project, `morocco3d`, that forwards to the Worker.

## Around the city

- `web/js/shade.js` darkens the photo slowly with the distance from Rabat and Salé, in the overview only: from zoom 12.5 it fades out and at 14 it is gone, so it costs nothing close up. It is one sheet drawn by Three.js, not a map layer, because every extra MapLibre source costs 4 to 6 ms a frame on a Mac. Oussama rejected a flat grey tone with a border line: keep the photo visible and the edge soft.
- `web/js/outline.js` is the outline, made by `build/outside.py`. `style.js` uses it for the smaller names outside.

## The city at night

- `web/js/night.js`, fetched when it gets dark or someone comes close: places the street lamps, draws them into two light maps seen from above, lights the ground, and draws posts and glows. `street()` in `web/js/city.js` reads the light maps, so any shader that includes `LIGHT` can use `colour*street(w,n)`. `windowlight()` decides which windows are lit.
- Another module can place its own lamps for an area: `city.nightly.setLamps(id, outline, rows)`, seven numbers per lamp (x, y, z of the head, direction from the pole to the road, kind, white 1 or warm 0).
- `web/guide/lanes.txt` small streets near buildings, made by `build/lanes.mjs` from the OpenStreetMap tiles (ODbL). Run it again when the map data changes.
- `web/guide/medina.txt` houses for the gaps in the medina, made by `build/medina.py` from the lanes, the mapped outlines and the photo. Run it after `lanes.mjs`.
- `web/guide/sale.txt` and `web/guide/sale-ground.txt` the same for the gaps around the Great Mosque of Salé and the Medersa, with yards, paving, walls, benches, trees and lamps, made by `build/sale.py`. Run it after `streets.py` and `trees.py`: it leaves out what the street files already pave.
- Lamp places, their colours and the floodlights on walls and minarets are made up, not surveyed.

## The visitor's guide

- `web/js/guide.js` the Guide tab, the extra lines on cards and the route on the map; `web/js/guide-data.js` places, opening times, prices and all texts in three languages; `web/js/route.js` the route finder, which runs in the browser.
- `web/guide/walk.bin` the walking network, made by `build/walknet.py` from Overture data that `build/ovpull.py` downloads. Run both again when new streets or stations open. The Worker can serve it from this repository when a release leaves it out: then update the commit and fingerprint in `server/worker.js`.
- Share and follow me: `web/js/share.js` makes and reads the links (everything after `#`, so it never reaches the server), `web/js/me.js` shows the position (memory only, never sent), `web/js/dock.js` holds the round buttons and their texts. `node test/share.cjs URL [folder] [link|walk|refused]` checks them.
- Guided tours: `web/js/tour.js`, fetched when a tour starts. Every stop lists its sources; keep that when you add one, and give a new tour a name in `SCENES` (i18n.js) and in `server/stats.js`. Reading aloud uses only voices on the visitor's device. `node test/tour.cjs URL [folder] [phone|desktop|voice|see-old|see-new] [language]` checks them.
- `web/preview.jpg` is the picture messengers show for a link. It is made from the built-in ground photo, without Esri's.
- City bus lines: `web/js/bus.js` and `web/guide/bus.json`, made by `build/buslines.py` from OpenStreetMap line relations (ODbL). They have no times and were not compared with ALSA's network. Never add times that nobody published.
- Tram stops, frequencies and hours are at the top of `web/js/transit.js`; train stations and the airport bus at the top of `web/js/route.js`.
- `node test/guide.cjs URL [pictures folder] [desktop|phone|arabic]` checks it.
- Opening times and prices were checked in December 2026. Change the date in the texts whenever they are checked again.

## Looking around on a computer

- `web/js/turn.js` the dial with + and -, the sideways two-finger swipe, the arrow keys without a click on the map first, and the hint on the first visit. It is fetched only where there is a mouse or trackpad; phones turn with two fingers as before. It does nothing in walk mode.
- What you push to the right moves to the right: dial, its arrows and the swipe follow the right mouse button. Shift and the arrow keys are MapLibre's own.
- `node test/turn.cjs URL` checks it.

## Streets and walk mode

- `web/js/streets.js` draws streets, kerbs, crossings, parked cars, medina shop fronts and name signs near the ground. It is fetched only below zoom 15.6 and loads squares of 320 m from `web/streets/` around the eye. Up to 180 m above the ground they reach 620 m (380 m on weak devices); higher up they reach up to three times as far, in the direction one looks only.
- `web/js/squares.js` lays Place Bab El Had (with the garden inside the wall) and Place Al Joulane over the street ground: paving, lawns, steps, fountains, lamps, benches, palms. Plans come from OpenStreetMap, furniture and steps are illustration (see the head of the file). It is fetched within 1100 m of either square, once the streets are there. Its floor is drawn before rails, shadows and the night light (renderOrder -.85); `streets.surface()` and `city.soil` give the raised height.
- `web/streets/` is made by `build/osmpull.py FOLDER` (OpenStreetMap, ODbL; add areas in `AREAS`) and `python3 build/streets.py FOLDER`. It needs the map data. Parked cars, paving, lane lines, shop fronts, the roofs over medina lanes, villa gardens and the earth and walls of empty plots are drawn in, not mapped: keep them under Illustration in the About text.
- In `build/streets.py`, `PLOTS` holds empty plots drawn by hand, `KEEP_` the ground that models bring themselves, and `SHUT` barracks, embassies and other guarded grounds, where nothing is drawn. `yards()` turns the wide ground between the houses of Tabriquet into lawn, earth and small car parks, with trees; that is invented. `ONLY=3_2,4_2` makes just those squares; run `build/trees/retouch.py` afterwards.
- `web/js/walk.js` is walk mode: `rabat.goWalk([lng, lat], bearing)` starts it, `rabat.walk.leave()` ends it, `rabat.walking` says if it is on.
- `node test/walk.cjs URL [pictures folder] [phone]` checks it: walls, height, thumb stick, coming back.

## Trams and trains

- `web/js/vehicles.js` the detailed trams and trains shown on zoom, `web/js/liveries.js` their paint, `web/js/rails.js` tracks, wires, stops and platforms. From far away `scene.js` draws simple blocks.
- `web/js/tracks.js` the mapped tracks, made by `build/tracks.py` from Overture data (OpenStreetMap, ODbL) that `build/ovpull.py` downloads. Run it again when a line is extended.
- The map data gives no running side: trains are drawn on the right-hand track, which is an assumption. Positions are calculated from timetables.
- `node test/vehicles.cjs URL FOLDER [night] [car ...]` takes a picture of every car.

## Live planes

- `web/js/jets.js`, fetched with the first live plane: shapes by aircraft type (`TYPES`: length, span, cabin, family), paint by the airline code in the call sign (`AIR`), lights, tracks and shadows. The paint is a simple likeness, not a copy, and a real aircraft can look different. `shape(type)` and `paintwork(airline, type)` can be used for parked planes too: metres, nose along +x, wheels on z = 0.
- `web/js/ride.js`, fetched when a plane is tapped: the six views, the card and the usual route. `web/js/feeds.js` keeps planes moving between two reports and hides one that would have reached the ground.
- `/api/route/CALLSIGN` in `server/api.js` asks the public Virtual Radar Server schedule data at adsb.lol, by call sign only, and keeps the answer for 12 hours. It is a usual route, never today's: `legOf()` hides it when position and direction do not fit. Keep the words "usual" and "not confirmed".
- `node test/planes.cjs URL [pictures folder] [phone|desktop]` checks it with made-up planes. Never show made-up planes on the site.

## Visitor numbers

- `web/js/count.js` and two short lines in `index.html` report what happened (a visit, a place opened, a loading problem); `server/stats.js` adds it to a total per day and shows the private page `/stats`. The tables are in `server/stats.sql`.
- Only totals are kept: no IP address, browser text, link or visitor number, and countries are not joined with devices or places. Keep it that way, and keep the note under About true.
- The Worker needs the D1 binding `COUNTS` (database `rabat-visitors`, stored in the EU). List it in the metadata of every release. Without it the map works, but nothing is counted.
- `/stats` has its own key. The database holds only its SHA-256 fingerprint, in the table `settings`. To change the key, replace the fingerprint.
- Automated browsers are not counted, so the checks do not change the numbers. A new place or tour needs a name in `server/stats.js`; without one its id is shown.

## Publishing

1. `bash build/dist.sh dist/web` on a fresh copy of `web` and `server`, run the checks, then `node build/bundle.mjs`: it packs what changed into `live/release.txt`. Commit and push.
2. The publishing step reads that file at the pushed commit, checks its fingerprint and every file's fingerprint, uploads the assets and then the Worker (bindings: ASSETS, BUILD, COUNTS; the two secrets are kept).
3. `node build/bundle.mjs --done` and commit, so that the next release starts from what is live.
