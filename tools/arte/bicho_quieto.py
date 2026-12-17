"""Pasa el dibujo quieto de Gemini de un bicho nuevo al juego.

Uso:  python tools/arte/bicho_quieto.py IMAGEN monstruo_NN.png|jefe_NN.png

Saca el fondo blanco, recorta, lo pone en el lienzo (280 bichos menores, 400 jefes) centrado y con los pies abajo de todo,
le pone el contorno negro y lo guarda en gdevelop/arte/. El bicho tiene que mirar a la IZQUIERDA.
"""
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grilla_bicho import ARTE, caja, contorno, masc, quitar_fondo  # noqa: E402

src, nombre = sys.argv[1:3]
lado = 400 if nombre.startswith("jefe") else 280
im = Image.fromarray(quitar_fondo(np.array(Image.open(src).convert("RGB"))))
x0, x1, y0, y1 = caja(masc(im))
im = im.crop((x0, y0, x1 + 1, y1 + 1))
s = min((lado - 10) / im.width, (lado - 6) / im.height)
im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
c = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
c.paste(im, ((lado - im.width) // 2, lado - 2 - im.height), im)
contorno(c, lado).save(os.path.join(ARTE, nombre))
print(nombre, im.size)
