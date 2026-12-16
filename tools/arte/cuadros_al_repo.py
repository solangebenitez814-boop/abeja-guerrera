"""Pasa los cuadros de animación de una skin al repo.

Uso:  python tools/arte/cuadros_al_repo.py CARPETA_CON_LOS_CUADROS

- En CARPETA van los PNG de 320x320 (pies abajo, igual que la skin), ya sin fondo y con contorno negro
  (tools/arte/contorno.py): abeja_<skin>_quieto_NN.png, abeja_<skin>_golpe_0..7.png, abeja_<skin>_caminar_0..7.png.
- Se copian achicados a 224 px y con paleta de 256 colores (pesan ~1/4) a gdevelop/arte/animacion/video/.
- Si en CARPETA hay un manos.json ({"<skin>": {"quieto": [[x,y],...], "golpe": [...], "caminar": [...]}}, px del 320),
  se reescribe la constante MANOS de src/pantalla.js (el arma y el tiro siguen al puño cuadro por cuadro).
Después: python tools/build_project.py  y las pruebas.
"""
import glob
import json
import os
import re
import sys

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
SRC = sys.argv[1]
DST = os.path.join(ROOT, "gdevelop", "arte", "animacion", "video")
os.makedirs(DST, exist_ok=True)
n = 0
for f in sorted(glob.glob(os.path.join(SRC, "abeja_*_*.png"))):
    im = Image.open(f).convert("RGBA")
    assert im.size == (320, 320), (f, im.size)
    im = im.resize((224, 224), Image.LANCZOS)
    im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(
        os.path.join(DST, os.path.basename(f)), optimize=True)
    n += 1
print(n, "cuadros copiados")

mj = os.path.join(SRC, "manos.json")
if os.path.exists(mj):
    p = os.path.join(ROOT, "src", "pantalla.js")
    s = open(p, encoding="utf-8").read()
    actual = json.loads(re.search(r"const MANOS = (\{.*?\});", s, flags=re.S).group(1))
    nuevas = {k: v for k, v in json.load(open(mj, encoding="utf-8")).items() if k != "explicacion"}
    actual.update(nuevas)  # suma las skins nuevas sin borrar las que ya estaban
    s2 = re.sub(r"const MANOS = \{.*?\};", "const MANOS = " + json.dumps(actual, separators=(",", ":")) + ";", s, count=1, flags=re.S)
    open(p, "w", encoding="utf-8").write(s2)
    print("MANOS:", sorted(actual))
