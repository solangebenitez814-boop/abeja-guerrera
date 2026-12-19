"""Arma la fuente de letras blancas (dibujos de Gemini que pasó Agustin, 19-dic) para los textos blancos del juego.

Usa gdevelop/arte/letra_a..z.png (abecedario) y num_blanco_0..9.png (números) y dibuja con el mismo estilo
(relleno blanco y borde azul oscuro) los signos que la hoja no trae (. , : ! ? / - + % ( ) ...), la Ñ y la tilde.
Salida: gdevelop/arte/fuente/fuente_blanca.png (atlas) y gdevelop/arte/fuente/fuente_blanca.fnt (formato BMFont de texto).

    python tools/arte/fuente_bitmap.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw

RAIZ = os.path.join(os.path.dirname(__file__), "..", "..", "gdevelop", "arte")
SALIDA = os.path.join(RAIZ, "fuente")
ALTO = 64          # alto de cada celda (como los dibujos de las letras)
BASE = 56          # línea de abajo de las mayúsculas (las letras van de y 4 a 56)
JUNTA = 6          # los bordes de dos letras seguidas se pisan un poco (como el cartel NORMAL 1-1)
ESPACIO = 16
BLANCO = (246, 248, 251, 255)
BORDE = (12, 22, 42, 255)
TRAZO, CONTORNO = 11, 4.5  # grosor del trazo blanco y del borde (medidos en la letra L)
SS = 4             # dibujo a 4x y después se achica (bordes suaves)


def recortar(im):
    a = np.asarray(im)[:, :, 3]
    cols = np.where(a.max(axis=0) > 8)[0]
    if not len(cols):
        return im
    return im.crop((max(0, cols.min() - 1), 0, min(im.width, cols.max() + 2), im.height))


def dibujar(trazos, ancho=40):
    """trazos: lista de polilíneas en coordenadas de la celda de 64 (un solo punto = puntito)."""
    W, H = ancho * SS, ALTO * SS
    capas = []
    for color, grosor in ((BORDE, TRAZO + 2 * CONTORNO), (BLANCO, TRAZO)):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        g = grosor * SS
        for pts in trazos:
            p = [(x * SS, y * SS) for x, y in pts]
            if len(p) > 1:
                d.line(p, fill=color, width=round(g), joint="curve")
            for x, y in p:  # puntas redondas
                d.ellipse((x - g / 2, y - g / 2, x + g / 2, y + g / 2), fill=color)
        capas.append(im)
    out = capas[0]
    out.alpha_composite(capas[1])
    return recortar(out.resize((ancho, ALTO), Image.LANCZOS))


def girar(im):
    return im.rotate(180)


def signos():
    s = {}
    s["."] = dibujar([[(10, 50)]], 22)
    s[","] = dibujar([[(10, 48), (6, 60)]], 22)
    s[":"] = dibujar([[(10, 24)], [(10, 50)]], 22)
    s[";"] = dibujar([[(10, 24)], [(10, 48), (6, 60)]], 22)
    s["!"] = dibujar([[(10, 8), (10, 34)], [(10, 50)]], 22)
    s["¡"] = girar(s["!"])
    s["?"] = dibujar([[(7, 15), (12, 8), (22, 7), (29, 13), (28, 22), (19, 28), (18, 35)], [(18, 50)]], 38)
    s["¿"] = girar(s["?"])
    s["/"] = dibujar([[(28, 7), (8, 54)]], 38)
    s["-"] = dibujar([[(8, 33), (26, 33)]], 36)
    s["+"] = dibujar([[(7, 32), (31, 32)], [(19, 20), (19, 44)]], 40)
    s["="] = dibujar([[(8, 25), (28, 25)], [(8, 41), (28, 41)]], 38)
    s["%"] = dibujar([[(11, 15)], [(35, 47)], [(36, 9), (10, 53)]], 48)
    s["("] = dibujar([[(20, 5), (12, 16), (10, 30), (12, 44), (20, 56)]], 30)
    s[")"] = girar(s["("])
    s["'"] = dibujar([[(9, 8), (9, 18)]], 20)
    s['"'] = dibujar([[(9, 8), (9, 18)], [(21, 8), (21, 18)]], 32)
    s["·"] = dibujar([[(10, 32)]], 22)
    s["×"] = dibujar([[(9, 22), (29, 44)], [(29, 22), (9, 44)]], 40)
    s["<"] = dibujar([[(28, 18), (9, 32), (28, 46)]], 38)
    s[">"] = girar(s["<"])
    s["_"] = dibujar([[(7, 56), (31, 56)]], 40)
    s["*"] = dibujar([[(16, 9), (16, 29)], [(7, 13), (25, 25)], [(25, 13), (7, 25)]], 34)
    s["✓"] = dibujar([[(8, 33), (18, 45), (36, 17)]], 46)
    s["‹"] = dibujar([[(24, 20), (10, 32), (24, 44)]], 34)
    s["›"] = girar(s["‹"])
    s["«"] = dibujar([[(22, 20), (8, 32), (22, 44)], [(36, 20), (22, 32), (36, 44)]], 46)
    s["»"] = girar(s["«"])
    s["→"] = dibujar([[(7, 32), (36, 32)], [(26, 22), (37, 32), (26, 42)]], 46)
    s["▾"] = dibujar([[(8, 24), (28, 24), (18, 40), (8, 24)]], 38)
    s["°"] = dibujar([[(10, 12)]], 22)
    s["…"] = dibujar([[(10, 50)], [(26, 50)], [(42, 50)]], 54)
    return s


def letra(c):
    return Image.open(os.path.join(RAIZ, f"letra_{c}.png")).convert("RGBA")


def numero(d):
    """Los números del dibujo son más altos (y 1 a 62): se achican al alto de las letras y se apoyan en la misma línea."""
    im = Image.open(os.path.join(RAIZ, f"num_blanco_{d}.png")).convert("RGBA")
    k = 52 / 61
    chico = im.resize((max(1, round(im.width * k)), round(im.height * k)), Image.LANCZOS)
    celda = Image.new("RGBA", (chico.width, ALTO), (0, 0, 0, 0))
    celda.alpha_composite(chico, (0, round(BASE - 62 * k)))
    return celda


def enie():
    """Ñ: la N un poco más baja con la tilde arriba."""
    n = letra("n")
    chica = n.resize((n.width, round(ALTO * 0.84)), Image.LANCZOS)
    celda = Image.new("RGBA", (n.width, ALTO), (0, 0, 0, 0))
    celda.alpha_composite(chica, (0, round(BASE - BASE * 0.84)))  # misma línea de abajo
    w = n.width
    tilde = dibujar([[(10, 9), (18, 4), (w - 18, 9), (w - 10, 4)]], w)
    capa = Image.new("RGBA", (w, ALTO), (0, 0, 0, 0))
    capa.alpha_composite(celda)
    capa.alpha_composite(tilde, ((w - tilde.width) // 2, 0))
    return capa


def main():
    glifos = {}
    for c in "abcdefghijklmnopqrstuvwxyz":
        glifos[c.upper()] = letra(c)
    for d in range(10):
        glifos[str(d)] = numero(d)
    glifos["Ñ"] = enie()
    glifos.update(signos())
    # atlas: filas de 64 de alto, 1024 de ancho
    ANCHO_ATLAS, x, y, lugares = 1024, 1, 1, {}
    for ch, im in glifos.items():
        if x + im.width + 1 > ANCHO_ATLAS:
            x, y = 1, y + ALTO + 2
        lugares[ch] = (x, y, im.width)
        x += im.width + 2
    atlas = Image.new("RGBA", (ANCHO_ATLAS, y + ALTO + 1), (0, 0, 0, 0))
    for ch, (gx, gy, _) in lugares.items():
        atlas.alpha_composite(glifos[ch], (gx, gy))
    os.makedirs(SALIDA, exist_ok=True)
    atlas.save(os.path.join(SALIDA, "fuente_blanca.png"))
    # minúsculas y letras con tilde usan el dibujo de la mayúscula (todo en MAYÚSCULAS, pedido de Agustin)
    alias = {c: c.upper() for c in "abcdefghijklmnopqrstuvwxyz"}
    alias.update({"ñ": "Ñ", "á": "A", "é": "E", "í": "I", "ó": "O", "ú": "U", "ü": "U",
                  "Á": "A", "É": "E", "Í": "I", "Ó": "O", "Ú": "U", "Ü": "U", "x": "X",
                  "−": "-", "–": "-", "—": "-", "─": "-", "•": "·", "º": "°", "ª": "°", "≈": "="})
    filas = []
    for ch, (gx, gy, w) in list(lugares.items()) + [(a, lugares[b]) for a, b in alias.items() if b in lugares]:
        filas.append(f"char id={ord(ch)} x={gx} y={gy} width={w} height={ALTO} xoffset=0 yoffset=0 xadvance={w - JUNTA} page=0 chnl=15")
    filas.append(f"char id=32 x=0 y=0 width=0 height=0 xoffset=0 yoffset=0 xadvance={ESPACIO} page=0 chnl=15")
    fnt = [
        f'info face="BeeWarrior" size={ALTO} bold=0 italic=0 charset="" unicode=1 stretchH=100 smooth=1 aa=1 padding=0,0,0,0 spacing=0,0',
        f"common lineHeight={ALTO + 6} base={BASE} scaleW={atlas.width} scaleH={atlas.height} pages=1 packed=0",
        'page id=0 file="fuente_blanca.png"',
        f"chars count={len(filas)}",
    ] + filas
    with open(os.path.join(SALIDA, "fuente_blanca.fnt"), "w", encoding="utf-8") as f:
        f.write("\n".join(fnt) + "\n")
    print("glifos:", len(glifos), "atlas:", atlas.size)


if __name__ == "__main__":
    main()
