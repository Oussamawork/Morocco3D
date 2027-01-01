# Suggesting a new design

The live map is at https://rabat3d.com. You can run it on your own computer and change how it looks. Nothing you do there changes the live site.

Designs are made in a private copy of the project, [Morocco3D-design](https://github.com/Oussamawork/Morocco3D-design). It cannot publish anything. Accepted designs are carried into the main repository, and go live from there.

## Start it

You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22 or newer, and an internet connection. Nothing else has to be installed, and you need no key or account besides GitHub.

Accept the invitation from GitHub first and sign in when Git asks. [GitHub Desktop](https://desktop.github.com) does the signing in and the copying for you.

```
git clone https://github.com/Oussamawork/Morocco3D-design.git
cd Morocco3D-design
git switch -c design/my-idea
node site/server/local.mjs live
```

Open http://localhost:8080. After a change, reload the page. `Ctrl+C` stops it.

The word `live` matters. The prepared map data is not in this repository, so your local copy reads it from the live site while you look at it, as any visitor's browser does. Please do not commit that data.

The sharp aerial photo you see close to the ground on the live site is missing locally: it needs a key that only the live site has. Live planes may be missing at times too.

## Where the design lives

- `site/web/app.css` colours (the variables in `:root`), type, spacing, panels, phone layout
- `site/web/index.html` the parts of the page: title, search, languages, tabs, panel, weather, card, time bar
- `site/web/js/main.js` fills the tabs, panel, cards and time bar
- `site/web/js/i18n.js` the texts in English, French and Arabic
- `site/web/js/guide.js`, `tour.js`, `share.js`, `walk.js`, `loading.js` the guide, tours, sharing, walk mode and loading screen
- `site/web/js/scene.js`, `city.js`, `night.js` the 3D city and its light

`site/README.md` explains the rest. There is no build step while you design.

## What to keep in mind

- Most visitors use a phone. Look at it at about 390 pixels wide too, and keep buttons at least 40 pixels high. Turn the phone on its side as well (about 844 by 390): that layout is the last block of `site/web/app.css`.
- Arabic runs from right to left. Use `inset-inline`, `margin-inline` and `text-align: start` instead of left and right.
- Keep the map smooth and the first load small: no frameworks, no large fonts or pictures.
- Keep the source line at the bottom of the map. The licences ask for it.
- Treat this repository as public: no keys, passwords or private details.

## Send it

Work on your own branch, not on `main`.

```
git add -A
git commit -m "What changed, in a few words"
git push -u origin design/my-idea
```

Then open a pull request on GitHub into `main`, with pictures of the old and the new look on a computer and on a phone. A draft pull request is fine for an early idea. GitHub builds and checks every pull request by itself and keeps pictures of the map on a computer and on a phone (Checks, Short check, Artifacts). Oussama decides which designs go live.
