import sys; from PIL import Image
n=sys.argv[1:]; w,h=Image.open(f'data/{n[0]}.png').size; k=1000/w; c=2 if w>h else 4; k=2000/c/w
im=Image.new('RGB',(2000,int(h*k)*((len(n)+c-1)//c)))
for i,a in enumerate(n): im.paste(Image.open(f'data/{a}.png').convert('RGB').resize((int(w*k),int(h*k))),((i%c)*int(w*k),(i//c)*int(h*k)))
im.save('data/g.png')
