import json,urllib.request,collections
b=json.dumps({"collections":["sentinel-2-c1-l2a"],"bbox":[-6.95,33.92,-6.74,34.09],"datetime":"2025-02-15T00:00:00Z/2026-06-10T00:00:00Z","query":{"eo:cloud_cover":{"lt":6}},"limit":100}).encode()
r=json.load(urllib.request.urlopen(urllib.request.Request('https://earth-search.aws.element84.com/v1/search',b,{'content-type':'application/json'}),timeout=40))
d=collections.defaultdict(dict)
for f in r['features']: d[f['properties']['datetime'][:10]][f['id'][7:12]]=(round(f['properties']['eo:cloud_cover'],2),f['assets']['red']['href'],round(f['properties'].get('view:sun_elevation',0)))
for k in sorted(d): print(k,{a:(v[0],v[2]) for a,v in d[k].items()})
json.dump(d,open('data/dates.json','w')); print(list(r['features'][0]['assets'])[:16])
