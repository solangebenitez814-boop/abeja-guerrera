# Agrega un contorno negro (~2 px, color 22,14,10) alrededor de la silueta de cada PNG (los pisa).
# Regla del juego: todo personaje nuevo lleva este contorno para que no parezca pegado.
# Uso: python tools/arte/contorno.py archivo1.png archivo2.png ...   (GROSOR=2.2 por defecto)
import sys, numpy as np
from PIL import Image, ImageFilter
G=float(__import__('os').environ.get('GROSOR','2.2'))
for f in sys.argv[1:]:
  im=Image.open(f).convert('RGBA'); a=np.array(im).astype(float)
  al=Image.fromarray((a[...,3]>60).astype('uint8')*255)
  r=int(np.ceil(G)); d=al.filter(ImageFilter.MaxFilter(2*r+1)).filter(ImageFilter.GaussianBlur(0.6))
  d=np.array(d).astype(float)/255
  base=np.zeros_like(a); base[...,0]=22; base[...,1]=14; base[...,2]=10; base[...,3]=d*255
  # componer sprite encima del contorno
  sa=a[...,3:4]/255; ba=base[...,3:4]/255
  oa=sa+ba*(1-sa)
  rgb=(a[...,:3]*sa+base[...,:3]*ba*(1-sa))/np.maximum(oa,1e-6)
  out=np.concatenate([rgb,oa*255],-1)
  Image.fromarray(np.clip(out,0,255).astype('uint8')).save(f)
