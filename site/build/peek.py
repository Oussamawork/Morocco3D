import rasterio,sys; from PIL import Image; from pyproj import Transformer
T=Transformer.from_crs(4326,32629,always_xy=True); r=rasterio.open('sat1/fused.tif'); im=Image.new('RGB',(1610,1210))
for i,(lo,la,s) in enumerate(((-6.8215,34.0235,700),(-6.8365,34.0310,700),(-6.8225,34.0065,700),(-6.8574,34.0012,900))):
    x,y=T.transform(lo,la); c=int(x-688000);q=int(3776000-y); a=r.read(window=((q-s*3//8,q+s*3//8),(c-s//2,c+s//2))); im.paste(Image.fromarray(a.transpose(1,2,0)).resize((800,600),Image.LANCZOS),((i%2)*805,(i//2)*605))
im.save('data/g.png')
