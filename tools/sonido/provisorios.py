"""Sonidos PROVISORIOS del juego, hechos con código (estilo sfxr/jsfxr: ondas simples con envolvente).

Sirven para escuchar el juego ya mismo. Cuando Agustin genere el sonido "de verdad" (lista y prompts en
docs/sonido/lista_sonidos.md), el archivo nuevo va en gdevelop/sonido/ con el MISMO nombre y reemplaza a este.

Uso:  python tools/sonido/provisorios.py            (escribe los que falten en gdevelop/sonido/)
      python tools/sonido/provisorios.py --todos    (los pisa todos, también los que ya se reemplazaron)
Necesita numpy y ffmpeg (para pasar a .mp3, que suena en todos los celulares).
"""
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(HERE, "..", "..", "gdevelop", "sonido")
rng = np.random.default_rng(7)


def t_(dur):
    return np.arange(int(SR * dur)) / SR


def onda(tipo, f0, f1, dur, curva=1.0):
    """Onda con la frecuencia que va de f0 a f1 (curva > 1: baja rápido al principio)."""
    t = t_(dur)
    k = (t / dur) ** (1 / curva)
    f = f0 + (f1 - f0) * k
    fase = 2 * np.pi * np.cumsum(f) / SR
    if tipo == "seno":
        return np.sin(fase)
    if tipo == "cuadrada":
        return np.sign(np.sin(fase)) * 0.6
    if tipo == "sierra":
        return ((fase / (2 * np.pi)) % 1.0) * 2 - 1
    if tipo == "triangulo":
        return 2 * np.abs(((fase / (2 * np.pi)) % 1.0) * 2 - 1) - 1
    raise ValueError(tipo)


def ruido(dur, suave=1):
    r = rng.uniform(-1, 1, int(SR * dur))
    if suave > 1:  # pasa-bajos simple: promedio móvil
        r = np.convolve(r, np.ones(suave) / suave, mode="same") * np.sqrt(suave) * 0.7
    return r


def env(n, ataque=0.005, caida=None, sostener=0.0):
    """Envolvente: sube en 'ataque' s y cae exponencial."""
    t = np.arange(n) / SR
    dur = n / SR
    a = np.clip(t / max(ataque, 1e-4), 0, 1)
    caida = caida or dur
    d = np.where(t < sostener, 1.0, np.exp(-(t - sostener) / (caida / 5)))
    fin = np.clip((dur - t) / 0.01, 0, 1)  # sin clic al final
    return a * d * fin


def mezcla(*partes):
    n = max(len(p) for p, _ in partes)
    out = np.zeros(n)
    for p, ini in partes:
        i = int(ini * SR)
        out[i:i + len(p)] += p[: max(0, n - i)]
    return out


def nota(semitono_desde_la4):
    return 440 * 2 ** (semitono_desde_la4 / 12)


def tono(tipo, semi, dur, vol=1.0, caida=None):
    x = onda(tipo, nota(semi), nota(semi), dur)
    return x * env(len(x), 0.004, caida or dur * 0.8) * vol


SONIDOS = {}


def sonido(nombre):
    def deco(fn):
        SONIDOS[nombre] = fn
        return fn
    return deco


@sonido("boton")
def _():
    x = onda("seno", 1100, 500, 0.07, 2)
    return x * env(len(x), 0.002, 0.06) * 0.6


@sonido("disparo")
def _():
    x = onda("cuadrada", 1500, 420, 0.11, 2.5)
    return x * env(len(x), 0.002, 0.1) * 0.35


@sonido("golpe")
def _():
    r = ruido(0.09, 6) * env(int(SR * 0.09), 0.001, 0.06)
    b = onda("seno", 180, 60, 0.09) * env(int(SR * 0.09), 0.001, 0.08)
    return (r * 0.5 + b * 0.8) * 0.8


@sonido("critico")
def _():
    r = ruido(0.16, 4) * env(int(SR * 0.16), 0.001, 0.1)
    b = onda("seno", 220, 50, 0.16) * env(int(SR * 0.16), 0.001, 0.14)
    p = onda("triangulo", 1800, 1400, 0.18) * env(int(SR * 0.18), 0.002, 0.15)
    return mezcla((r * 0.6, 0), (b * 0.9, 0), (p * 0.35, 0.01)) * 0.85


@sonido("abeja_recibe")
def _():
    b = onda("seno", 140, 55, 0.14) * env(int(SR * 0.14), 0.001, 0.12)
    r = ruido(0.08, 10) * env(int(SR * 0.08), 0.001, 0.05)
    return mezcla((b, 0), (r * 0.5, 0)) * 0.8


@sonido("bicho_muere")
def _():
    pof = ruido(0.3, 14) * env(int(SR * 0.3), 0.005, 0.25)
    chillido = onda("cuadrada", 900, 250, 0.18, 1.5) * env(int(SR * 0.18), 0.002, 0.16)
    return mezcla((pof * 0.7, 0), (chillido * 0.25, 0)) * 0.8


@sonido("monedas")
def _():
    a = tono("cuadrada", 14, 0.07, 0.35)  # si5
    b = tono("cuadrada", 19, 0.22, 0.35, 0.2)  # mi6
    return mezcla((a, 0), (b, 0.06))


@sonido("colmena_abre")
def _():
    # sacudida (zumbido) + "puf" de humo + chispitas que suben
    zumbido = onda("sierra", 180, 220, 0.35) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * t_(0.35)))
    zumbido *= env(len(zumbido), 0.02, 0.3) * 0.25
    puf = ruido(0.35, 20) * env(int(SR * 0.35), 0.03, 0.3) * 0.6
    chispas = [(tono("seno", s, 0.18, 0.3, 0.15), 0.25 + i * 0.06) for i, s in enumerate([12, 16, 19, 24])]
    return mezcla((zumbido, 0), (puf, 0.2), *chispas)


@sonido("item_raro")
def _():
    partes = [(tono("triangulo", s, 0.35, 0.45, 0.3), i * 0.07) for i, s in enumerate([15, 19, 22, 27, 31])]
    brillo = onda("seno", 3000, 3600, 0.5) * env(int(SR * 0.5), 0.05, 0.4) * 0.12
    return mezcla(*partes, (brillo, 0.3))


@sonido("equipar")
def _():
    clink = onda("triangulo", 2200, 2100, 0.2) * env(int(SR * 0.2), 0.001, 0.15)
    clank = onda("cuadrada", 600, 560, 0.08) * env(int(SR * 0.08), 0.001, 0.06)
    return mezcla((clank * 0.3, 0), (clink * 0.45, 0.03))


@sonido("vender")
def _():
    return mezcla((tono("cuadrada", 19, 0.06, 0.3), 0), (tono("cuadrada", 14, 0.06, 0.3), 0.05),
                  (tono("cuadrada", 24, 0.25, 0.3, 0.2), 0.1))


@sonido("nivel_sube")
def _():
    notas = [3, 7, 10, 15]  # do, mi, sol, do
    partes = [(tono("cuadrada", s, 0.16, 0.3), i * 0.09) for i, s in enumerate(notas)]
    final = tono("triangulo", 22, 0.5, 0.45, 0.45)
    return mezcla(*partes, (final, 0.36), (tono("cuadrada", 15, 0.5, 0.2, 0.45), 0.36))


@sonido("jefe_vs")
def _():
    boom = onda("seno", 90, 32, 0.9, 1.5) * env(int(SR * 0.9), 0.003, 0.8)
    r = ruido(0.6, 30) * env(int(SR * 0.6), 0.002, 0.5)
    golpe = onda("cuadrada", 300, 120, 0.15) * env(int(SR * 0.15), 0.001, 0.12)
    return mezcla((boom, 0), (r * 0.7, 0), (golpe * 0.4, 0))


@sonido("victoria")
def _():
    m = [(3, 0.12), (3, 0.12), (3, 0.12), (7, 0.4), (5, 0.15), (10, 0.6)]
    partes, t = [], 0.0
    for s, d in m:
        partes.append((tono("cuadrada", s + 12, d, 0.28, d * 0.9), t))
        partes.append((tono("triangulo", s, d, 0.3, d * 0.9), t))
        t += d * 0.9
    return mezcla(*partes)


@sonido("derrota")
def _():
    m = [(7, 0.3), (6, 0.3), (5, 0.3), (4, 0.8)]
    partes, t = [], 0.0
    for s, d in m:
        x = onda("triangulo", nota(s), nota(s) * (0.94 if d > 0.5 else 1), d)
        partes.append((x * env(len(x), 0.01, d * 0.9) * 0.45, t))
        t += d
    return mezcla(*partes)


def guardar(nombre, x):
    x = np.asarray(x, dtype=float)
    pico = np.max(np.abs(x)) or 1
    x = x / pico * 0.85
    pcm = (x * 32767).astype("<i2")
    destino = os.path.join(SALIDA, nombre + ".mp3")
    with tempfile.TemporaryDirectory() as tmp:
        w = os.path.join(tmp, nombre + ".wav")
        with wave.open(w, "wb") as f:
            f.setnchannels(1)
            f.setsampwidth(2)
            f.setframerate(SR)
            f.writeframes(pcm.tobytes())
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", w, "-codec:a", "libmp3lame", "-b:a", "96k", destino], check=True)
    print("ok", os.path.normpath(destino))


def main():
    os.makedirs(SALIDA, exist_ok=True)
    todos = "--todos" in sys.argv
    for nombre, fn in SONIDOS.items():
        if todos or not os.path.exists(os.path.join(SALIDA, nombre + ".mp3")):
            guardar(nombre, fn())


if __name__ == "__main__":
    main()
