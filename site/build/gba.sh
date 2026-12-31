cd /tmp/claude-0/s/499395239058/scratchpad/rabat-live/data
B=https://huggingface.co/datasets/zhu-xlab
curl -sSL -m 1500 -o gba_lod1.json $B/GBA.LoD1/resolve/main/LoD1/africa/w010_n35_w005_n30.json &
curl -sSL -m 1500 -o gba_poly.geojson $B/GBA.LoD1/resolve/main/Polygon/africa/w010_n35_w005_n30.geojson &
curl -sSL -m 1500 -o gba_odbl.geojson $B/GBA.ODbLPolygon/resolve/main/africa/w010_n35_w005_n30.geojson &
wait; ls -la gba_*
