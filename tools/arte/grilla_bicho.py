"""Pasa las 2 grillas 4x2 de Gemini de un bicho o jefe (caminar y golpe) a cuadros del juego.

Uso:  python tools/arte/grilla_bicho.py CARPETA NOMBRE [--vuela]

- CARPETA tiene caminar.(webp|png|jpg) y golpe.(webp|png|jpg): grillas de 4 columnas x 2 filas, fondo blanco, bicho mirando
  a la IZQUIERDA (como monstruo_NN.png / jefe_NN.png).
- NOMBRE: m01..m10 (bichos menores, como monstruo_NN.png de 280) o j01..j10 (jefes, como jefe_NN.png de 400). El lienzo de los
  cuadros es 1,3 veces más grande (364 / 520), con el bicho centrado y los pies abajo, para que el golpe no se corte.
- --caminar=X: la caminata tiene otra pose que el dibujo quieto (el ciempiés se estira): usa la escala del golpe por X.
- --vuela: el bicho vuela (mosquito, polilla, mosca...): se alinea por el centro del cuerpo y no por los pies.
Saca el fondo, alinea cada cuadro al dibujo quieto del bicho (pies abajo, mismo tamaño), le pone el contorno negro y guarda
gdevelop/arte/animacion/bichos/<NOMBRE>_<caminar|golpe>_<0..7>.png (con paleta, pesan poco).
Después: python tools/build_project.py  y las pruebas.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
ARTE = os.path.join(ROOT, "gdevelop", "arte")
CONTORNO = (22, 14, 10)
RELATIVA = None
DESVANECE = 60  # px de la celda en que se desvanece lo que toca el borde izquierdo
MARGEN = 1.3  # tiene que coincidir con BICHO_MARGEN de src/pantalla.js


def quitar_fondo(rgb):
    """Fondo claro conectado al borde → transparente. Los huecos blancos encerrados (entre patas) también, salvo ojos y dientes."""
    a = rgb.astype(np.int16)
    borde = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    dist = np.abs(a - np.median(borde, 0)).max(-1)
    mn, mx = a.min(-1), a.max(-1)
    claro = (dist < 30) | ((mn > 222) & (mx - mn < 28))
    claro = ndimage.median_filter(claro.astype(np.uint8), 3).astype(bool)
    lab, _ = ndimage.label(claro)
    ids = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(ids))
    # huecos casi blancos encerrados: grandes (entre patas) se sacan; chicos se quedan (brillo de los ojos, dientes)
    casi = (dist < 14) & ~bg
    l3, n3 = ndimage.label(casi)
    if n3:
        tam = ndimage.sum(casi, l3, range(1, n3 + 1))
        for k in np.nonzero(tam > 220)[0]:
            bg |= l3 == k + 1
    fg = ~bg
    fg = ndimage.binary_opening(fg, structure=np.ones((3, 3)))
    fg = ndimage.binary_erosion(fg)
    lab2, n = ndimage.label(fg)
    if n:  # sin motitas sueltas (y sin la estrellita de Gemini en la esquina)
        tam = ndimage.sum(fg, lab2, range(1, n + 1))
        fg = np.isin(lab2, 1 + np.nonzero(tam > max(400, 0.02 * tam.max()))[0])
    al = np.where(fg, np.clip(ndimage.gaussian_filter(fg.astype(float), 0.6) * 1.6, 0, 1), 0)
    return np.dstack([rgb, (al * 255).astype(np.uint8)])


def celdas(ruta):
    rgb = np.array(Image.open(ruta).convert("RGB"))
    H, W = rgb.shape[:2]
    out = []
    for i in range(8):
        f, c = divmod(i, 4)
        a = quitar_fondo(rgb[f * H // 2:(f + 1) * H // 2, c * W // 4:(c + 1) * W // 4])
        im = Image.fromarray(a)
        im.cortado = int((a[:, :3, 3] > 0).any(1).sum()) > 40  # Gemini lo dibujó cortado en el borde izquierdo (la llamarada del golpe)
        out.append(im)
    return out


def masc(im):
    return np.array(im)[..., 3] > 60


def caja(m):
    ys, xs = np.nonzero(m)
    return xs.min(), xs.max(), ys.min(), ys.max()


def centro(m):
    ys, xs = np.nonzero(m)
    return xs.mean(), ys.mean()


def cola_x(m):
    """La parte de atrás del bicho (mira a la izquierda: lo de más a la derecha), sin contar puntas sueltas."""
    return float(np.percentile(np.nonzero(m)[1], 97))


def contorno(im, lado):
    a = np.array(im).astype(float)
    al = a[..., 3]
    rgb = a[..., :3]
    lum = rgb @ [0.3, 0.59, 0.11]
    sat = rgb.max(-1) - rgb.min(-1)
    for _ in range(2):  # come el blanco pegado al borde ("parece pegado")
        sol = al > 20
        b = sol & ~ndimage.binary_erosion(sol)
        al[b & (lum > 215) & (sat < 35)] = 0
    a[..., 3] = al
    g = 2.2 * lado / 320.0
    r = int(np.ceil(g))
    m = Image.fromarray(((al > 60) * 255).astype(np.uint8))
    d = np.array(m.filter(ImageFilter.MaxFilter(2 * r + 1)).filter(ImageFilter.GaussianBlur(0.6))).astype(float) / 255
    sa, ba = a[..., 3:4] / 255, d[..., None]
    oa = sa + ba * (1 - sa)
    col = (a[..., :3] * sa + np.array(CONTORNO) * ba * (1 - sa)) / np.maximum(oa, 1e-6)
    return Image.fromarray(np.clip(np.concatenate([col, oa * 255], -1), 0, 255).astype(np.uint8))


def poner(im, s, ax, ay, tx, ty, lado):
    """Escala s y mueve el punto (ax, ay) de la celda a (tx, ty) del lienzo."""
    w, h = im.size
    im2 = im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    c = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    c.paste(im2, (round(tx - ax * s), round(ty - ay * s)), im2)
    return c


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    vuela = "--vuela" in sys.argv
    global RELATIVA
    RELATIVA = next((float(a.split("=")[1]) for a in sys.argv if a.startswith("--caminar=")), None)
    carpeta, nombre = args
    jefe = nombre[0] == "j"
    ref = os.path.join(ARTE, ("jefe_" if jefe else "monstruo_") + nombre[1:] + ".png")
    if not os.path.exists(ref):  # jrey / jsol = Rey y Soldado Termita (jefe_rey_termita.png, jefe_soldado_termita.png)
        ref = os.path.join(ARTE, {"jrey": "jefe_rey_termita.png", "jsol": "jefe_soldado_termita.png"}.get(nombre, ""))
    base = 400 if jefe else 280
    lado = round(base * MARGEN)  # lienzo más grande que el dibujo quieto: lugar para el golpe estirado, la cola, las alas
    R = masc(Image.open(ref).convert("RGBA"))
    rx0, rx1, ry0, ry1 = caja(R)
    rcx, rcy = centro(R)
    dx, dy = (lado - base) / 2, lado - base  # el dibujo quieto va centrado y con los pies abajo de todo
    rx0, rx1, rcx = rx0 + dx, rx1 + dx, rcx + dx
    ry0, ry1, rcy = ry0 + dy, ry1 + dy, rcy + dy
    rh = ry1 - ry0
    dst = os.path.join(ARTE, "animacion", "bichos")
    os.makedirs(dst, exist_ok=True)
    datos = {}
    for tipo in ("golpe", "caminar"):
        ruta = [f for f in glob.glob(os.path.join(carpeta, tipo + ".*"))][0]
        ims = celdas(ruta)
        ms = [masc(i) for i in ims]
        alturas = [caja(m)[3] - caja(m)[2] for m in ms]
        if tipo == "caminar" and RELATIVA:  # caminata con otra pose (ej. el ciempiés estirado): misma escala que el golpe
            s = datos["golpe"]["s"] * RELATIVA
        else:
            s = rh / float(np.median(alturas))
        datos[tipo] = {"ims": ims, "ms": ms, "s": s}

    def anclas(tipo, s):
        ms = datos[tipo]["ms"]
        m0 = ms[0]
        c0x, c0y = centro(m0)
        cola0 = cola_x(m0)
        # si vuela, se alinea por el centro del cuerpo, con las patas más bajas a la altura de las del dibujo quieto
        if tipo == "caminar":
            ty_vuela = ry1 - max((caja(m)[3] - centro(m)[1]) * s for m in ms)
        else:
            ty_vuela = ry1 - max((caja(m)[3] - c0y) * s for m in ms)
        out = []
        for m in ms:
            cx, cy = centro(m)
            if tipo == "caminar":  # cada cuadro centrado en el bicho quieto: pies abajo (o centro, si vuela)
                out.append((cx, cy if vuela else caja(m)[3], rcx, ty_vuela if vuela else ry1))
            else:  # golpe: la parte de atrás queda fija y lo de adelante se estira hacia la abeja
                out.append((cola_x(m), c0y if vuela else caja(m)[3], rcx + (cola0 - c0x) * s, ty_vuela if vuela else ry1))
        return out

    def sale(tipo, s):
        for m, (ax, ay, tx, ty) in zip(datos[tipo]["ms"], anclas(tipo, s)):
            x0, x1, y0, y1 = caja(m)
            if tx + (x0 - ax) * s < 3 or tx + (x1 - ax) * s > lado - 4 or ty + (y0 - ay) * s < 3 or ty + (y1 - ay) * s > lado - 1:
                return True
        return False

    # si algún cuadro se sale del lienzo (cola, pinzas, golpe estirado), se achican los dos por igual (que no cambie de tamaño)
    f = 1.0
    while f > 0.3 and any(sale(t, datos[t]["s"] * f) for t in datos):
        f *= 0.97
    for tipo in ("caminar", "golpe"):
        s = datos[tipo]["s"] * f
        for k, (im, (ax, ay, tx, ty)) in enumerate(zip(datos[tipo]["ims"], anclas(tipo, s))):
            c = contorno(poner(im, s, ax, ay, tx, ty, lado), lado)
            if getattr(im, "cortado", False):  # lo cortado se desvanece (con contorno y todo): no queda un corte recto
                a = np.array(c)
                x0, n = max(0, round(tx - ax * s)), round(DESVANECE * s)
                rampa = np.clip((np.arange(lado) - x0) / n, 0, 1) ** 1.5
                a[..., 3] = (a[..., 3] * rampa[None, :]).astype(np.uint8)
                c = Image.fromarray(a)
            c.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(
                os.path.join(dst, f"{nombre}_{tipo}_{k}.png"), optimize=True)
        print(nombre, tipo, "escala", round(s, 3))


if __name__ == "__main__":
    main()
