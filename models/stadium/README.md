# Prince Moulay Abdellah Stadium

`stadium.js` builds the model with Three.js (0.180), in metres, y up. `buildStadium(THREE, { near })` returns
`{ group, update({ night, time }) }`. `near: true` is the close-up version (about 100,000 triangles),
`near: false` the distant one (about 39,000).

The facade uses the published 19,200 triangles. Overall size, height and the roof opening are estimated from photos.
`index.html` is a preview: run `npm i three@0.180` here, serve the folder, and open `?v=air`, `close`, `inside`, `ground` or `user` (add `&n=1` for night).
