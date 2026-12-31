import json,urllib.request
b=json.dumps({"collections":["sentinel-2-c1-l2a"],"bbox":[-7.0,33.9,-6.7,34.1],"datetime":"2026-03-01T00:00:00Z/2026-12-30T00:00:00Z","query":{"eo:cloud_cover":{"lt":2}},"limit":30,"sortby":[{"field":"properties.eo:cloud_cover","direction":"asc"}]}).encode()
r=json.load(urllib.request.urlopen(urllib.request.Request('https://earth-search.aws.element84.com/v1/search',b,{'content-type':'application/json'}),timeout=40))
for f in r['features'][:14]: print(f['id'],f['properties']['datetime'][:10],round(f['properties']['eo:cloud_cover'],2),f['properties'].get('s2:nodata_pixel_percentage'),f['assets']['visual']['href'])
