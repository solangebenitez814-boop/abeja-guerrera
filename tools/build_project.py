"""Arma el proyecto de GDevelop (gdevelop/game.json) a partir de los archivos de src/.

Uso:  python tools/build_project.py

- src/balance.js   números del juego (generado por tools/export_balance.py)
- src/core.js      lógica del core loop
- src/comun.js     ayudas compartidas por todas las pantallas
- src/pantalla.js  pantalla "Juego"
- src/habilidades.js pantallas "Habilidades" y "Companeros" (como Legend of Mushroom)
- src/tienda.js    pantalla "Tienda"
- src/mazmorras.js pantalla "Mazmorras" (Cámara de Mazmorras)
- src/pueblo.js    pantalla "Pueblo" (lugares que se van abriendo)
- src/mina.js      pantalla "Mina" (Mina de las Termitas: 2 cuevas al azar)
- src/jefe_infinito.js pantalla "JefeInfinito" (Escarabajo Infinito, jefe de vida infinita)
- src/caza_oso.js pantalla "CazaOso" (mazmorra Caza del Oso Mielero: elegir dificultad y pelea de 30 s)
- src/tesoro_termitas.js pantalla "TesoroTermitas" (mazmorra Tesoro de las Termitas: 5 jefes seguidos en 1:20)
- src/tecnologia.js pantalla "Tecnologia" (Centro de Tecnología de la Reina Abeja)
Cada archivo se mete en un bloque de código JavaScript de su escena.
"""
import json
import os
import re
import uuid

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
OUT = os.path.join(ROOT, "gdevelop", "game.json")

WIDTH, HEIGHT = 720, 1280
PROJECT_UUID = "6f1d2c4e-8a51-4b7e-9c3d-ab3e9a7c0b11"


def read(name):
    with open(os.path.join(ROOT, "src", name), encoding="utf-8") as f:
        return f.read().rstrip("\n").split("\n")


# Textos que van encima del dibujo del fondo: con borde negro para que se lean
CON_BORDE = {"TxtZona", "TxtMapaTitulo", "TxtMision", "TxtMisionProgreso", "TxtMisionPremio", "TxtColmenaNivel", "TxtNombre", "TxtPoder", "TxtAvatarNivel", "TxtExp", "TxtOro", "TxtDiamantes", "TxtTickets", "TxtEtapa", "TxtRelojJefe", "TxtVs", "TxtDesafiar",
             "TxtAbeja", "TxtMonstruo", "TxtDano", "TxtDanoLetra", "BtnColmena", "TxtEspacio", "TxtHabilidad", "TxtPoderCarga", "BtnAuto",
             # pantalla Habilidades
             "TxtTitulo", "TxtPlan", "TxtLugarNombre", "TxtLugarNivel", "TxtPosesionTitulo", "TxtPosesion", "TxtHabNombre",
             "TxtHabNivel", "TxtHabCopias", "TxtMensaje", "BtnEquiparAuto", "BtnMejorarAuto",
             "TxtMonedaNombre", "TxtMoneda", "TxtTab", "TxtNivelTienda", "BtnSortear15", "BtnSortear15D", "BtnSortear35", "TxtAvisoTienda", "TxtAyuda", "TxtVacio", "TxtProbNombre", "TxtMejTitulo", "TxtMejOro", "TxtMejItems", "TxtMejTicketIcono", "TxtMejNombre", "TxtMejAhora", "TxtMejSig", "TxtMejComprar", "TxtMejBoton", "TxtMejBarra", "TxtProbNivel", "TxtProbTitulo",
             "TxtDetTitulo", "TxtDetRareza", "TxtDetNombre", "TxtDetCopias", "TxtDetAviso", "BtnDetEquipar", "BtnDetMejorar", "TxtDetCorto"}
CON_BORDE |= {"TxtCDTitulo", "TxtCDNombre", "TxtCDRaza", "TxtCDRareza", "TxtCDCopias", "TxtCDBotonA", "TxtCDBotonB", "TxtCDX", "TxtCDIzq", "TxtCDDer", "TxtCDAviso"}
CON_BORDE |= {"TxtEvoNombre", "TxtClaseNivel", "TxtClaseExp", "TxtClaseProgreso", "TxtClaseEtiqueta", "TxtClaseAviso", "TxtClaseIr", "TxtClaseTab", "TxtClaseTabHab"}  # nombres en los cartelitos del árbol de evolución
CON_BORDE |= {"TxtEvtBoton", "TxtEvtTitulo", "TxtEvtSub", "TxtEvtReloj", "TxtEvtX", "TxtEvtBarra", "TxtEvtCant"}  # evento de apertura
CON_BORDE |= {"TxtMazResTitulo", "TxtMazResCant", "TxtMazResCerrar", "TxtNotTitulo", "TxtNotBoton", "TxtMazTitulo", "TxtMazInfo", "TxtMazRelojEtiqueta", "TxtMazReloj", "TxtMazNombre", "TxtMazLlaves", "TxtMazBoton"}  # Cámara de Mazmorras
CON_BORDE |= {"TxtPueZona", "TxtPuePronto", "TxtPueOro", "TxtPueDiam"}  # Pueblo
CON_BORDE |= {"TxtMinaTitulo", "TxtMinaCapa", "TxtMinaAmbar", "TxtMinaPicos", "TxtMinaVida", "TxtMinaCueva", "TxtMinaMsg", "TxtMinaDano", "TxtMinaListaTitulo", "TxtMinaDecidir", "TxtMinaBoton", "TxtMinaJackpot", "TxtMinaResTitulo", "TxtMinaResTexto", "TxtMinaResCant"}  # Mina de las Termitas
CON_BORDE |= {"TxtTecAmbar", "TxtTecTitulo", "TxtTecNivel", "TxtTecMax", "TxtTecNombre", "TxtTecBoton"}  # Centro de Tecnología
CON_BORDE |= {"TxtJITitulo", "TxtJIRecNivel", "TxtJIRecord", "TxtJIBoton", "TxtJIIntentos", "TxtJICant", "TxtJIPeleaTitulo", "TxtJIReloj", "TxtJINivel",
              "TxtJIDano", "TxtJIHuir", "TxtJIResTitulo", "TxtJIResTexto", "TxtJIResCant", "TxtJIResCerrar", "TxtJIResSub", "TxtJIPanelDif"}  # jefe infinito
CON_BORDE |= {"TxtMDTitulo", "TxtMDSel", "TxtMDNum", "TxtMDDif", "TxtMDLlaves", "TxtMDBoton", "TxtMDAviso"}  # ventana de dificultad
CON_BORDE |= {"TxtCOTitulo", "TxtCOSel", "TxtCONum", "TxtCODif", "TxtCOFlecha", "TxtCOLlaves", "TxtCOBoton", "TxtCOPeleaTitulo", "TxtCOReloj",
              "TxtCODano", "TxtCOHuir", "TxtCOResTitulo", "TxtCOResTexto", "TxtCOResCant", "TxtCOResDif", "TxtCOPanelDif", "TxtCOPanelCant"}  # Caza del Oso Mielero
CON_BORDE |= {"TxtTTTitulo", "TxtTTContador", "TxtTTReloj", "TxtTTDano", "TxtTTHuir", "TxtTTResTitulo", "TxtTTResTexto", "TxtTTPanelDif"}  # Tesoro de las Termitas
CON_BORDE |= {"TxtPXCarga"}  # segundos de espera de habilidades y poder en las mazmorras (src/pelea_extras.js)
CON_BORDE |= {"TxtResTitulo", "TxtResBoton", "TxtResPrecio", "TxtResNuevo"}  # ventana "Enhorabuena por conseguir"
N_HABILIDADES = 38  # íconos habilidad_01.png ... habilidad_38.png (si están todos, se usan)
N_COMPANEROS = 61  # íconos companero_01.png ... companero_61.png (cuando estén, se usan)


FUENTE_BLANCA = "arte/fuente/fuente_blanca"  # letras blancas de Gemini (tools/arte/fuente_bitmap.py), pedido de Agustin 19-dic
HAY_FUENTE = os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "gdevelop", FUENTE_BLANCA + ".fnt"))
# textos que el juego pone blancos aunque arranquen de otro color (los encuentra BLANCOS=1 node tests/pantalla.test.js)
BLANCOS_AL_JUGAR = {"BtnAuto", "BtnDescartar", "BtnEquipar", "TxtJIPremiosAhora", "TxtJIDanoTotal", "TxtEvtEstado"}
ESCALA_LETRA = 0.71 / 52  # la mayúscula del dibujo mide 52 px; con esto mide 0,71 del tamaño de letra (igual que comun.js)


def bitmap_text_object(name, text, size, color, align):
    return {
        "assetStoreId": "", "name": name, "type": "BitmapText::BitmapTextObject",
        "variables": [], "effects": [], "behaviors": [],
        "content": {
            "text": text, "opacity": 255, "scale": round(size * ESCALA_LETRA, 4), "fontSize": 64, "tint": color,
            "bitmapFontResourceName": FUENTE_BLANCA + ".fnt", "textureAtlasResourceName": FUENTE_BLANCA + ".png",
            "align": align, "verticalTextAlignment": "top",
        },
    }


def text_object(name, text, size=24, color="255;255;255", bold=False, align="left"):
    r, g, b = (int(x) for x in color.split(";"))
    return {
        "assetStoreId": "",
        "bold": bold,
        "italic": False,
        "name": name,
        "smoothed": True,
        "type": "TextObject::Text",
        "underlined": False,
        "variables": [],
        "effects": [],
        "behaviors": [],
        "string": text,
        "font": "",
        "textAlignment": align,
        "characterSize": size,
        "color": {"b": b, "g": g, "r": r},
        "content": {
            "bold": bold,
            "isOutlineEnabled": name in CON_BORDE,
            "isShadowEnabled": False,
            "italic": False,
            "outlineColor": "0;0;0" if name in CON_BORDE else "255;255;255",
            "outlineThickness": 4 if name in CON_BORDE else 2,
            "shadowAngle": 90,
            "shadowBlurRadius": 2,
            "shadowColor": "0;0;0",
            "shadowDistance": 4,
            "shadowOpacity": 127,
            "smoothed": True,
            "underlined": False,
            "text": text,
            "font": "",
            "textAlignment": align,
            "verticalTextAlignment": "top",
            "characterSize": size,
            "lineHeight": 0,
            "color": color,
        },
    }


def painter(name):
    return {
        "name": name,
        "tags": "",
        "type": "PrimitiveDrawing::Drawer",
        "variables": [],
        "effects": [],
        "behaviors": [],
        "fillOpacity": 255,
        "outlineSize": 0,
        "outlineOpacity": 255,
        "fillColor": {"b": 255, "g": 255, "r": 255},
        "outlineColor": {"b": 0, "g": 0, "r": 0},
        "absoluteCoordinates": True,
        "clearBetweenFrames": True,
    }


ARTE = os.path.join(ROOT, "gdevelop", "arte")


def image_resources():
    """Cada PNG (o JPG, los fondos) de gdevelop/arte/ es un recurso de imagen del proyecto."""
    if not os.path.isdir(ARTE):
        return []
    archivos = []
    for raiz, _, nombres in os.walk(ARTE):  # incluye subcarpetas (arte/equipo/...): si un dibujo no está acá, GDevelop muestra el cuadrado de la G
        rel = os.path.relpath(raiz, ARTE)
        archivos += [f if rel == "." else rel.replace(os.sep, "/") + "/" + f for f in nombres if f.endswith((".png", ".jpg"))]
    return [{"file": "arte/" + f, "kind": "image", "metadata": "", "name": "arte/" + f, "smoothed": True, "userAdded": True}
            for f in sorted(archivos)]


def sprite_object(name, animations):
    """Objeto Sprite con una animación (de una imagen) por cada (nombre, archivo)."""
    return {
        "adaptCollisionMaskAutomatically": False, "assetStoreId": "", "name": name, "tags": "", "type": "Sprite",
        "updateIfNotVisible": False, "variables": [], "effects": [], "behaviors": [],
        "animations": [{
            "name": anim, "useMultipleDirections": False,
            "directions": [{"looping": False, "timeBetweenFrames": 0.08, "metadata": "", "sprites": [{
                "hasCustomCollisionMask": False, "image": "arte/" + file, "points": [],
                "originPoint": {"name": "origine", "x": 0, "y": 0},
                "centerPoint": {"automatic": True, "name": "centre", "x": 0, "y": 0},
                "customCollisionMask": []}]}],
        } for anim, file in animations],
    }


PIEZAS_ABEJA = {"abeja_alas.png", "abeja_brazo.png", "abeja_cuerpo.png", "abeja_cara_enojada.png", "abeja_cara_parpadeo.png",
                "abeja_cara_dolor.png", "abeja_pierna_adelante.png", "abeja_pierna_atras.png"}


PIEZAS_NOMBRES = ["cuerpo", "brazo", "alas", "pierna_atras", "pierna_adelante", "cara_enojada", "cara_parpadeo"]


def piezas_skins(pieza, prefijo=""):
    """Evoluciones animadas por piezas (hilo de arte): gdevelop/arte/animacion/abeja_<skin>_<pieza>.png, alineadas a la skin.
    Devuelve [(prefijo + skin, archivo)] para esa pieza (la abeja base usa las de siempre, en arte/)."""
    carpeta = os.path.join(ARTE, "animacion")
    if not os.path.isdir(carpeta):
        return []
    sufijo = "_" + pieza + ".png"
    return [(prefijo + f[len("abeja_"):-len(sufijo)], "animacion/" + f) for f in sorted(os.listdir(carpeta))
            if f.startswith("abeja_") and f.endswith(sufijo)]


SONIDO = os.path.join(ROOT, "gdevelop", "sonido")


def sonidos():
    """Sonidos y música: cada .mp3 / .ogg / .wav de gdevelop/sonido/ (nombre sin extensión -> archivo).
    Los nombres están en docs/sonido/lista_sonidos.md; la pantalla toca solo los que existen."""
    if not os.path.isdir(SONIDO):
        return {}
    return {os.path.splitext(f)[0]: "sonido/" + f for f in sorted(os.listdir(SONIDO)) if f.endswith((".mp3", ".ogg", ".wav"))}


def audio_resources():
    """Cada sonido es un recurso de audio. La música (musica_*) se carga como música: no se baja entera antes de sonar."""
    return [{"file": f, "kind": "audio", "metadata": "", "name": f, "preloadAsMusic": False,
             "preloadAsSound": not n.startswith("musica_"), "preloadInCache": False, "userAdded": True}
            for n, f in sorted(sonidos().items())]


CUADRO_VACIO = "animacion/cuadro_vacio.png"  # 224 px transparente: el Sprite lo muestra y la pantalla le pone el cuadro de la skin


def tabla_cuadros():
    """Cuántos cuadros tiene cada skin: {skin: {quieto: 30, golpe: 8, caminar: 8}}. La pantalla carga solo los de la skin
    en uso (pedido de Agustin), así que los cuadros NO van dentro de ningún Sprite (si no, GDevelop los carga todos)."""
    t = {}
    for anim, _ in cuadros_skins():
        m = re.match(r"v_(.+)_(quieto|golpe|caminar)_(\d+)$", anim)
        if m:
            c = t.setdefault(m.group(1), {"quieto": 0, "golpe": 0, "caminar": 0})
            c[m.group(2)] = max(c[m.group(2)], int(m.group(3)) + 1)
    return t


def tabla_bichos():
    """Cuántos cuadros tiene cada bicho o jefe: {m01: {caminar: 8, golpe: 8}, j01: {...}} (arte/animacion/bichos/, grillas de Gemini).
    Como los de las skins, no van en ningún Sprite: la pantalla carga solo los de la zona en uso."""
    t = {}
    carpeta = os.path.join(ARTE, "animacion", "bichos")
    if os.path.isdir(carpeta):
        for f in sorted(os.listdir(carpeta)):
            m = re.match(r"([mj]\d\d|joso|jsol|jrey|cueva|pico|explosion)_(caminar|golpe|abre)_(\d+)\.png$", f)  # joso = el Oso Mielero; jsol / jrey = Soldado y Rey Termita; cueva_abre = la cueva de la mina que se abre (video de Agustin); pico_golpe = el pico que pica la mena (grilla de Agustin)
            if m:
                c = t.setdefault(m.group(1), {"caminar": 0, "golpe": 0})
                c[m.group(2)] = max(c.get(m.group(2), 0), int(m.group(3)) + 1)
    return t


def cuadros_skins():
    """Animación por cuadros (Gemini, pedido de Macarena 16-dic): gdevelop/arte/animacion/video/abeja_<skin>_<quieto|golpe|caminar>_N.png
    (224 px). Una animación por cuadro: v_<skin>_<tipo>_<N> (la pantalla elige el cuadro)."""
    carpeta = os.path.join(ARTE, "animacion", "video")
    if not os.path.isdir(carpeta):
        return []
    return [("v_" + f[len("abeja_"):-4], "animacion/video/" + f) for f in sorted(os.listdir(carpeta))
            if f.startswith("abeja_") and f.endswith(".png")]


def skins_abeja():
    """Skins de la abeja: 'base' primero y después cada abeja_<algo>.png que exista (aventurera, mago,
    mago_luz_50 … mago_oscuridad_despertar, y las viejas mago_15/30/70). Animación = nombre sin 'abeja_'."""
    skins = [("base", "abeja_base.png")]
    for f in sorted(os.listdir(ARTE)):
        if f.startswith("abeja_") and f.endswith(".png") and f != "abeja_base.png" and f not in PIEZAS_ABEJA:
            skins.append((f[len("abeja_"):-len(".png")], f))
    return skins


def iconos_equipo():
    """Íconos del equipo del hilo de arte (gdevelop/arte/equipo, 128 px): equipo_<pieza>_<rareza 01-12>_<letra>.png y
    arma_<familia>_<rareza>_<letra>.png. Animación = nombre sin 'equipo_' ni '.png' (casco_03_b, arma_mago_luz_05_c)."""
    carpeta = os.path.join(ARTE, "equipo")
    if not os.path.isdir(carpeta):
        return []
    return [(f[len("equipo_"):-4] if f.startswith("equipo_") else f[:-4], "equipo/" + f)
            for f in sorted(os.listdir(carpeta)) if f.endswith(".png")]


def efectos_habilidades():
    """Dibujos de efecto de las habilidades: efecto_<nombre>.png → animación <nombre> (aguijon, panal, obrera...)."""
    return [(f[len("efecto_"):-4], f) for f in sorted(os.listdir(ARTE)) if f.startswith("efecto_") and f.endswith(".png")]


# Dibujos que dispara el ataque básico cuando no es el arma: mago (esfera/sol/luna), arquero (flechas), y de repuesto
# sin arma equipada el aguijón o la espada. Animación = nombre del archivo sin .png (efecto_flecha).
TIROS_BASICOS = ["esfera", "sol", "luna", "flecha", "flecha_dorada", "virote", "aguijon", "espada"]


def tiros_basicos():
    return [(f"efecto_{n}", f"efecto_{n}.png") for n in TIROS_BASICOS if os.path.exists(os.path.join(ARTE, f"efecto_{n}.png"))]


# Casilleros del panel de inventario, en el orden del dibujo (igual que CASILLAS en src/pantalla.js)
ICONOS = ["arma", "casco", "antifaz", "hombreras", "extra_1", "extra_2",
          "pechera", "brazalete", "guantes", "cinturon", "extra_3", "extra_4",
          "pantalones", "zapatos", "montura", "artefacto", "alas"]


def instance(name, x, y, z):
    return {
        "angle": 0,
        "customSize": False,
        "height": 0,
        "layer": "",
        "name": name,
        "persistentUuid": str(uuid.uuid5(uuid.NAMESPACE_URL, f"abeja/{name}/{x}/{y}")),
        "width": 0,
        "x": x,
        "y": y,
        "zOrder": z,
        "numberProperties": [],
        "stringProperties": [],
        "initialVariables": [],
    }


def js_event(code_lines):
    return {"type": "BuiltinCommonInstructions::JsCode", "inlineCode": code_lines,
            "parameterObjects": "", "useStrict": True, "eventsSheetExpanded": False}


def comment(text):
    return {"type": "BuiltinCommonInstructions::Comment",
            "color": {"b": 109, "g": 230, "r": 255, "textB": 0, "textG": 0, "textR": 0},
            "comment": text, "comment2": ""}


def scene(name, texts, overlay, code_file, intro, sprites=()):
    W = "255;255;255"
    objects = [painter("Dibujo"), painter("DibujoArriba")]
    instances = [instance("Dibujo", 0, 0, 1), instance("DibujoArriba", 0, 0, 50)]
    if name == "Mazmorras":  # encima del dibujo de la tarjeta (llaves y botón), debajo de los textos
        objects.append(painter("DibujoTarjeta"))
        instances.append(instance("DibujoTarjeta", 0, 0, 3))
    if name == "Pueblo":  # carteles de los lugares encima de los edificios (z 5), debajo de los textos
        objects.append(painter("DibujoCartel"))
        instances.append(instance("DibujoCartel", 0, 0, 6))
    if name in ("CazaOso", "TesoroTermitas"):  # encima del panel de abajo (cartelitos de dificultad), debajo de los textos
        objects.append(painter("DibujoPanel"))
        instances.append(instance("DibujoPanel", 0, 0, 3))
    PELEA_EXTRAS = ("CazaOso", "TesoroTermitas", "JefeInfinito", "Mina")  # con habilidades, poder y compañeros (src/pelea_extras.js)
    if name in PELEA_EXTRAS:  # sombra de espera encima de los íconos de habilidades
        objects.append(painter("DibujoPX"))
        instances.append(instance("DibujoPX", 0, 0, 9))
        sprites = list(sprites) + [
            ("SprPXAuto", [("on", "auto_on.png")], -500, -500, 8),
            ("SprPXPoder", [(n, f"poder_{n}.png") for n in ("abeja", "mago", "arquero", "espadachin")], -500, -500, 8),
            ("SprPXHab", [(f"h{k:02d}", f"habilidad_{k:02d}.png") for k in range(1, N_HABILIDADES + 1)], -500, -500, 8, 5),
            ("SprPXAro", [("aro", "habilidad_aro.png")], -500, -500, 9, 5),
            ("SprPXComp", [(f"c{k:02d}", f"companero_pelea_{k:02d}.png") for k in range(1, N_COMPANEROS + 1)], -500, -500, 7, 5),
            ("SprPXFx", efectos_habilidades(), -500, -500, 12, 14)]
        texts = list(texts) + [("TxtPXCarga", "", 30, "255;255;255", True, "left", [(-500, -500)] * 6)]
    if name in ("Habilidades", "Companeros", "Tienda", "Juego", "CazaOso", "Mazmorras", "TesoroTermitas"):  # para dibujar encima de una ventana (barra de copias / colores de rareza)
        objects.append(painter("DibujoFicha"))
        instances.append(instance("DibujoFicha", 0, 0, 54))
    sprites = list(sprites) + [("SprCerrar", [("x", "boton_cerrar.png")], -500, -500, 57)]  # la X de cerrar (dibujo), en todas las pantallas
    sprites = list(sprites) + [("SprNavCandado", [("candado", "candado.png")], -500, -500, 6, 3)]  # candado de las pantallas cerradas (barra de abajo)
    texts = list(texts) + [("TxtBloqueo", "", 24, "255;255;255", True, "center", [(-500, -500)])]  # "Se abre al superar Normal 2-8"
    for spr in sprites:
        spr_name, animations, x, y = spr[:4]
        z = spr[4] if len(spr) > 4 else 5
        copias = spr[5] if len(spr) > 5 else 1
        zs = z if isinstance(z, list) else [z] * copias  # z puede ser una lista: una copia por cada z
        if animations and all(os.path.exists(os.path.join(ARTE, f)) for _, f in animations):
            objects.append(sprite_object(spr_name, animations))
            for k, zk in enumerate(zs):
                instances.append(instance(spr_name, x + k, y, zk))
    for obj_name, text, size, color, bold, align, positions in texts:
        if HAY_FUENTE and (color == W or obj_name in BLANCOS_AL_JUGAR):  # todo texto blanco va con las letras de Gemini
            objects.append(bitmap_text_object(obj_name, text, size, color, align))
        else:
            objects.append(text_object(obj_name, text, size, color, bold, align))
        for x, y in positions:
            instances.append(instance(obj_name, x, y, 70 if obj_name == "TxtBloqueo" else 60 if obj_name in overlay else 10))

    def guarded(file, check):
        return js_event([f"if (!gdjs.abeja || !{check}) {{"] + ["  " + l if l else l for l in read(file)] + ["}"])

    events = [
        comment(intro),
        comment("Bloques compartidos por todas las pantallas (no hace falta tocarlos): números del juego, lógica y ayudas."),
        guarded("balance.js", "gdjs.abeja.BALANCE"),
        guarded("core.js", "gdjs.abeja.crearJuego"),
        guarded("comun.js", "gdjs.abeja.ui"),
        guarded("pelea_extras.js", "gdjs.abeja.peleaExtras"),
        js_event(["if (!gdjs.abeja.CUADROS_SKINS) gdjs.abeja.CUADROS_SKINS = " + json.dumps(tabla_cuadros(), separators=(",", ":")) + ";"]),
        js_event(["if (!gdjs.abeja.SONIDOS) gdjs.abeja.SONIDOS = " + json.dumps(sonidos(), separators=(",", ":")) + ";"]),
        js_event(["if (!gdjs.abeja.CUADROS_BICHOS) gdjs.abeja.CUADROS_BICHOS = " + json.dumps(tabla_bichos(), separators=(",", ":")) + ";"]),
        comment("Esta pantalla (se ejecuta en cada frame)"),
        js_event(read(code_file)),
    ]
    return {
        "b": 18, "disableInputWhenNotFocused": True, "mangledName": name, "name": name,
        "r": 38, "standardSortMethod": True, "stopSoundsOnStartup": False, "title": "", "v": 30,
        "uiSettings": {"grid": False, "gridType": "rectangular", "gridWidth": 32, "gridHeight": 32, "gridDepth": 32,
                       "gridOffsetX": 0, "gridOffsetY": 0, "gridOffsetZ": 0, "gridColor": 10401023, "gridAlpha": 0.8,
                       "snap": False, "zoomFactor": 0.5, "windowMask": False, "selectedLayer": "",
                       "gameEditorMode": "instances-editor"},
        "objectsGroups": [],
        "variables": [],
        "instances": instances,
        "objects": objects,
        "objectsFolderStructure": {"folderName": "__ROOT", "children": [{"objectName": o["name"]} for o in objects]},
        "events": events,
        "layers": [{
            "ambientLightColorB": 200, "ambientLightColorG": 200, "ambientLightColorR": 200,
            "camera2DPlaneMaxDrawingDistance": 5000, "camera3DFarPlaneDistance": 10000,
            "camera3DFieldOfView": 45, "camera3DNearPlaneDistance": 3, "cameraType": "",
            "followBaseLayerCamera": False, "isLightingLayer": False, "isLocked": False, "name": "",
            "renderingType": "", "visibility": True,
            "cameras": [{"defaultSize": True, "defaultViewport": True, "height": 0, "viewportBottom": 1,
                         "viewportLeft": 0, "viewportRight": 1, "viewportTop": 0, "width": 0}],
            "effects": [],
        }],
        "behaviorsSharedData": [],
    }


def main():
    W = "255;255;255"
    juego = scene("Juego", [
        # Arriba: perfil, monedas y etapa
        ("TxtAvatarNivel", "Lv 1", 15, W, True, "left", [(14, 90)]),
        ("TxtNombre", "Abeja base", 24, W, True, "left", [(122, 12)]),
        ("TxtPoder", "Poder 10", 24, "255;220;120", True, "left", [(340, 12)]),
        ("TxtExp", "0 / 5 exp", 18, W, True, "left", [(132, 49)]),
        ("TxtOro", "0", 20, W, True, "left", [(154, 87)]),
        ("TxtDiamantes", "0", 20, W, True, "left", [(334, 87)]),
        ("TxtTickets", "30 tickets", 20, W, True, "left", [(494, 87)]),
        ("BtnVelocidad", "x1", 24, "0;0;0", True, "center", [(634, 18)]),
        ("BtnReiniciar", "Reset", 18, "0;0;0", True, "center", [(624, 82)]),
        ("TxtEtapa", "Etapa 1 · Normal 1", 24, W, True, "left", [(170, 180)]),
        ("TxtRelojJefe", "00:40", 16, W, True, "left", [(350, 248)]),
        ("TxtDesafiar", "Desafiar", 26, W, True, "left", [(-500, -500)]),
        ("TxtVs", "VS", 110, "255;215;60", True, "left", [(-500, -500)]),
        # Centro: la pelea
        ("TxtAbeja", "100 / 100", 18, W, True, "left", [(110, 240)]),
        ("TxtMonstruo", "Monstruos 5", 18, W, True, "left", [(450, 240)]),
        ("TxtDano", "", 26, W, True, "left", [(-200, -200 - 40 * i) for i in range(20)]),
        ("TxtDanoLetra", "", 26, W, True, "left", [(-200, -200 - 40 * i) for i in range(40)]),  # comas y letras (K, M...) junto a los números dibujados
        # Fila de habilidades
        ("BtnAuto", "AUTO\nON", 20, "0;0;0", True, "center", [(30, 656)]),
        ("TxtHabilidad", "vacío", 14, W, True, "left", [(226 + 102 * i, 637) for i in range(5)]),
        ("TxtPoderCarga", "", 30, W, True, "left", [(140, 630)]),  # segundos que faltan para el poder
        # Panel de equipo (la derecha queda libre)
        ("TxtEspacio", "", 15, W, True, "left", [(40 + 90 * i, 760) for i in range(10)]),
        ("TxtItemNuevo", "NUEVO", 18, W, True, "left", [(44, 726)]),
        ("TxtItemActual", "EQUIPADO", 18, W, True, "left", [(380, 726)]),
        ("BtnEquipar", "Equipar", 24, "0;0;0", True, "center", [(70, 950)]),
        ("BtnDescartar", "Descartar", 24, "0;0;0", True, "center", [(380, 950)]),
        # Abajo: colmena
        ("BtnMejorar", "Mejorar colmena\n500 oro", 18, "0;0;0", True, "center", [(32, 1072)]),
        # Cartel de misión (como la cadena de misiones de LoM): texto, progreso y premio
        ("TxtMision", "Derrotar enemigos x5", 16, W, True, "left", [(16, 1136)]),
        ("TxtMisionProgreso", "(0/5)", 16, W, True, "left", [(16, 1156)]),
        ("TxtMisionPremio", "60", 18, W, True, "left", [(200, 1154)]),
        ("BtnColmena", "0", 20, W, True, "left", [(318, 1144)]),
        ("TxtColmenaNivel", "1", 26, W, True, "left", [(482, 1066)]),
        ("BtnAutoColmena", "Auto\nOFF", 22, "0;0;0", True, "center", [(586, 1088)]),
        ("TxtRegistro", "", 18, "255;230;150", False, "left", [(16, 1185)]),
        # Ventana "Auto de la colmena" (se abre tocando Auto cuando está apagado)
        ("TxtAutoTitulo", "Auto de la colmena", 30, W, True, "left", [(-500, -500)]),
        ("TxtAutoEtiqueta", "Filtro", 24, "60;35;20", True, "left", [(-500, -900 + 40 * i) for i in range(5)]),
        ("TxtAutoValor", "Cualquiera", 20, W, True, "left", [(-500, -900 + 40 * i) for i in range(6)]),
        ("TxtAutoCheck", "✓", 40, "140;230;60", True, "left", [(-500, -900 + 40 * i) for i in range(3)]),
        ("TxtAutoIniciar", "Iniciar", 32, W, True, "left", [(-500, -500)]),
        ("TxtAutoAviso", "", 17, "200;40;30", True, "center", [(-500, -500)]),
        ("TxtAutoLista", "", 20, W, True, "left", [(-500, -900 + 40 * i) for i in range(17)]),
        # Ventana Comparar equipo: cintas, nombres, filas (etiqueta y valor) de los 2 ítems y diferencia de poder
        ("TxtCmpCinta", "Equipamiento actual", 22, W, True, "left", [(-500, -500 - 40 * i) for i in range(2)]),
        ("TxtCmpNombre", "", 20, W, True, "left", [(-500, -500 - 40 * i) for i in range(2)]),
        ("TxtCmpEtiqueta", "", 19, "90;55;25", True, "left", [(-500, -500 - 40 * i) for i in range(18)]),
        ("TxtCmpValor", "", 19, "200;120;20", True, "left", [(-500, -500 - 40 * i) for i in range(18)]),
        ("TxtCmpPoder", "", 26, W, True, "left", [(-500, -500)]),
        ("TxtCmpNivel", "", 16, W, True, "left", [(-500, -500 - 40 * i) for i in range(2)]),
        # Ventana "Mejora de Colmena" (se abre tocando el cartelito del nivel o "Mejorar colmena")
        ("TxtMejTitulo", "Mejora de Colmena", 30, W, True, "left", [(-500, -500)]),
        ("TxtMejOro", "0", 20, W, True, "left", [(-500, -500)]),
        ("TxtMejItems", "0", 20, W, True, "left", [(-500, -500)]),
        ("TxtMejTicketIcono", "5m", 15, W, True, "left", [(-500, -500)]),
        ("TxtMejNivel", "Nivel actual: 1", 21, "110;70;30", True, "left", [(-500, -500)]),
        ("TxtMejNombre", "Normal", 18, W, True, "left", [(-500, -500)] * 12),
        ("TxtMejAhora", "0%", 18, W, True, "left", [(-500, -500)] * 12),
        ("TxtMejSig", "0%", 18, W, True, "left", [(-500, -500)] * 12),
        ("TxtMejCinta", "Mejora de Colmena", 22, "110;70;30", True, "left", [(-500, -500)]),
        ("TxtMejDesc", "", 15, "200;90;20", True, "left", [(-500, -500)]),
        ("TxtMejBarra", "", 15, W, True, "left", [(-500, -500)]),
        ("TxtMejComprar", "Comprar", 22, W, True, "center", [(-500, -500)]),
        ("TxtMejBoton", "Mejorar", 28, W, True, "left", [(-500, -500)]),
        # Pestañas
        ("BtnNavJuego", "Pelea", 20, "0;0;0", True, "center", [(56, 1234)]),
        ("BtnCompaneros", "Compañeros", 18, "0;0;0", True, "center", [(90, 1222)]),
        ("BtnHabilidades", "Clase", 18, "0;0;0", True, "center", [(392, 1222)]),
        ("BtnTienda", "Tienda", 18, "0;0;0", True, "center", [(580, 1222)]),
        # Evento de apertura (botón a la derecha de la pelea y su ventana)
        ("TxtEvtBoton", "Evento", 15, W, True, "left", [(-500, -500)]),
        ("TxtEvtTitulo", "Evento de apertura", 34, W, True, "left", [(-500, -500)]),
        ("TxtEvtSub", "", 20, "255;235;150", True, "left", [(-500, -500)]),
        ("TxtEvtReloj", "", 20, "140;255;90", True, "left", [(-500, -500)]),
        ("TxtEvtX", "X", 30, W, True, "left", [(-500, -500)]),
        ("TxtEvtFila", "", 20, "100;60;30", True, "left", [(-500, -500)] * 6),
        ("TxtEvtBarra", "0/1", 16, W, True, "left", [(-500, -500)] * 6),
        ("TxtEvtCant", "", 20, W, True, "left", [(-500, -500)] * 6),
        ("TxtEvtEstado", "", 20, "110;75;45", True, "left", [(-500, -500)] * 6),
        # Elegir clase (ventana encima de todo)
        ("TxtElegirClase", "¡Elegí tu clase!", 44, W, True, "left", [(190, 200)]),
        ("BtnMago", "Mago", 28, "0;0;0", True, "center", [(90, 330)]),
        ("BtnArquero", "Arquero", 28, "0;0;0", True, "center", [(90, 560)]),
        ("BtnEspadachin", "Espadachín", 28, "0;0;0", True, "center", [(90, 790)]),
        # Elegir camino luz u oscuridad (nivel 50)
        ("TxtElegirCamino", "¡Elegí tu camino!", 44, W, True, "left", [(170, 200)]),
        ("BtnLuz", "Luz", 24, "0;0;0", True, "center", [(90, 340)]),
        ("BtnOscuridad", "Oscuridad", 24, W, True, "center", [(90, 700)]),
    ], {"TxtVs", "TxtDesafiar", "TxtHabilidad", "TxtPoderCarga", "TxtElegirClase", "BtnMago", "BtnArquero", "BtnEspadachin", "TxtElegirCamino", "BtnLuz", "BtnOscuridad",
        "TxtMejTitulo", "TxtMejOro", "TxtMejItems", "TxtMejTicketIcono", "TxtMejNivel", "TxtMejNombre", "TxtMejAhora", "TxtMejSig",
        "TxtMejCinta", "TxtMejDesc", "TxtMejBarra", "TxtMejComprar", "TxtMejBoton",
        "TxtItemNuevo", "TxtItemActual", "BtnEquipar", "BtnDescartar",
        "TxtAutoTitulo", "TxtAutoEtiqueta", "TxtAutoValor", "TxtAutoCheck", "TxtAutoIniciar", "TxtAutoAviso", "TxtAutoLista",
        "TxtCmpCinta", "TxtCmpNombre", "TxtCmpEtiqueta", "TxtCmpValor", "TxtCmpPoder", "TxtCmpNivel",
        "TxtEvtTitulo", "TxtEvtSub", "TxtEvtReloj", "TxtEvtX", "TxtEvtFila", "TxtEvtBarra", "TxtEvtCant", "TxtEvtEstado"}, "pantalla.js",
        "ABEJA GUERRERA · pantalla principal (pelea, colmena, equipo y clase).\n"
        "Los objetos (textos y botones) se pueden mover y cambiar de tamaño de letra, pero no de nombre.\n"
        "Otras pantallas: Companeros, Habilidades y Tienda.",
        sprites=[("SprFondo", [("normal", "fondo_pelea.png")] + [(f"f{k:02d}", f"fondo_mapa_{k:02d}.jpg") for k in range(1, 11)], 0, 0, 0, 2),  # debajo de todo; 2 copias seguidas para que el fondo se mueva al caminar; uno por mapa (f01..f10)
                 ("SprAbeja", skins_abeja() + ([("cuerpo", "abeja_cuerpo.png")] if os.path.exists(os.path.join(ARTE, "abeja_cuerpo.png")) else []) + piezas_skins("cuerpo", "cuerpo_") + [("v", CUADRO_VACIO)], 110, 330),  # cuadros: ver tabla_cuadros()
                 # abeja base en piezas (alas atrás, brazo detrás del torso, cuerpo = SprAbeja adelante) para aletear y mover el brazo al disparar
                 ("SprClon", skins_abeja(), -500, -500, 7),  # Abeja Espejo: clon brillante adelante de la abeja (como el "Ataque Clon" de LoM)
                 ("SprAbejaAlas", [("alas", "abeja_alas.png")] + piezas_skins("alas"), -500, -500, 3),  # otras evoluciones en piezas: anim = nombre de la skin
                 ("SprAbejaBrazo", [("brazo", "abeja_brazo.png")] + piezas_skins("brazo"), -500, -500, 4),
                 # piernas de la abeja base (detrás del cuerpo): se mueven al caminar entre oleadas
                 ("SprAbejaPiernaAtras", [("pierna", "abeja_pierna_atras.png")] + piezas_skins("pierna_atras"), -500, -500, 2),
                 ("SprAbejaPiernaAdelante", [("pierna", "abeja_pierna_adelante.png")] + piezas_skins("pierna_adelante"), -500, -500, 2),
                 # caras de la abeja base encima del cuerpo: enojada al disparar y parpadeo cada tanto
                 ("SprAbejaCara", [("enojada", "abeja_cara_enojada.png"), ("parpadeo", "abeja_cara_parpadeo.png")] + piezas_skins("cara_enojada", "enojada_") + piezas_skins("cara_parpadeo", "parpadeo_"), -500, -500, 6), ("SprAvatar", [("avatar", "avatar.png")], 22, 18),  # brazo detrás del torso (pedido de Macarena)
                 # barra de perfil de arriba (arte estilo LoM, hilo de arte)
                 ("SprMarcoAvatar", [("marco", "perfil_marco_avatar.png")], 6, 4, 3),
                 ("SprBarraNombre", [("barra", "perfil_barra_nombre.png")], 118, 4, 3),
                 ("SprIconoPoder", [("poder", "perfil_icono_poder.png")], 332, 8, 5),
                 ("SprBarraExp", [("barra", "perfil_barra_exp.png")], 112, 60, 3),
                 ("SprRellenoExp", [("relleno", "perfil_relleno_exp.png")], 201, 78, 4),
                 ("SprBarraMoneda", [("barra", "perfil_barra_moneda.png")], 50, 130, 3, 3),
                 ("SprMonedaOro", [("oro", "moneda_oro.png")], 14, 124, 5),
                 ("SprDiamante", [("diamante", "diamante.png")], 254, 126, 5),
                 ("SprTicketPerfil", [("ticket", "ticket_companeros.png")], 494, 122, 5),  # contador de tickets
                 ("SprPalabra", [(n, f"palabra_{n}.png") for n in ("critico", "combo", "contraataque", "esquiva", "aturdido")], -500, -500, 10, 8),  # palabras de la pelea (dibujo de Gemini, Agustin 19-dic)
                 ("SprCartel", [(c, f"letra_{c}.png") for c in "abcdefghijklmnopqrstuvwxyz"] + [("guion", "letra_guion.png")] + [(f"d{d}", f"num_blanco_{d}.png") for d in range(10)], -500, -500, 10, 20),  # cartel "NORMAL 1-1" con letras de Gemini
                 ("SprNum", [(f"b{d}", f"num_blanco_{d}.png") for d in range(10)] + [(f"r{d}", f"num_critico_{d}.png") for d in range(10)], -500, -500, 10, 100),  # números de daño (Gemini): blanco normal, rojo crítico
                 ("SprMonstruo", [("monstruo", "monstruo.png")] + [(f"m{k:02d}", f"monstruo_{k:02d}.png") for k in range(1, 21) if os.path.exists(os.path.join(ARTE, f"monstruo_{k:02d}.png"))] + [(f"j{k:02d}", f"jefe_{k:02d}.png") for k in range(1, 11) if os.path.exists(os.path.join(ARTE, f"jefe_{k:02d}.png"))] + [("v364", "animacion/cuadro_vacio_364.png"), ("v520", "animacion/cuadro_vacio_520.png")], 470, 350),  # cuadros: ver tabla_bichos()
                 # indicador de oleada y botón Desafiar (arte del hilo de arte)
                 ("SprOlaBarra", [("vacia", "oleada_barra_vacia.png")], -500, -500, 7),
                 ("SprOlaLlena", [(f"p{k}", f"oleada_barra_llena_{k}.png") for k in range(1, 6)], -500, -500, 8),
                 ("SprOlaCelda", [("apagada", "oleada_celda_apagada.png"), ("encendida", "oleada_celda_encendida.png"), ("actual", "oleada_celda_actual.png")], -500, -500, 9, 4),
                 ("SprOlaJefe", [("rojo", "oleada_jefe.png"), ("gris", "oleada_jefe_apagado.png")], -500, -500, 9),
                 ("SprDesafiar", [("desafiar", "boton_desafiar.png")], -500, -500, 42),
                 ("SprDerrotaFranja", [("franja", "derrota_franja.png")], -500, -500, 40),  # cartel DERROTA al perder con el jefe
                 ("SprDerrotaCartel", [("derrota", "cartel_derrota.png")], -500, -500, 41),
                 ("SprMiniColmena", [("colmena", "colmena.png")], -500, -500, 30, 6),  # colmenitas que caen de las oleadas
                 # dibujos de efecto de las habilidades y poderes (efecto_<nombre>.png, 256 px centrados); si faltan, se dibujan formas
                 *([("SprEfecto", efectos_habilidades(), -500, -500, 51, 24)] if efectos_habilidades() else []),
                 # reloj del jefe (40 s): reloj de arena + barra de madera + relleno celeste/rojo en 20 pasos
                 ("SprRelojJefe", [("reloj", "reloj_jefe.png")], -500, -500, 9),
                 ("SprRelojBarra", [("vacia", "reloj_barra_vacia.png")], -500, -500, 8),
                 ("SprRelojRelleno", [(f"c{k:02d}", f"reloj_celeste_{k:02d}.png") for k in range(1, 21)] + [(f"r{k:02d}", f"reloj_rojo_{k:02d}.png") for k in range(1, 21)], -500, -500, 9),
                 ("SprVsFondo", [("fondo", "fondo_vs.jpg")], -500, -500, 70),  # presentación "VS" del jefe (pantalla entera, encima de todo)
                 ("SprVsAbeja", skins_abeja(), -500, -500, 71),
                 ("SprVsMiel", [("miel", "vs_mitad_miel.png")], -500, -500, 70),  # VS animado: mitades que entran de cada lado
                 ("SprVsBichos", [("bichos", "vs_mitad_bichos.png")], -500, -500, 70),
                 ("SprVsRayo", [("rayo", "vs_rayo.png")], -500, -500, 73),
                 ("SprVsLetras", [("vs", "letras_vs.png")], -500, -500, 75),
                 ("SprVsDestello", [("flash", "vs_destello.png")], -500, -500, 76),
                 ("SprVsJefe", [(f"j{k:02d}", f"jefe_{k:02d}.png") for k in range(1, 11)], -500, -500, 72),
                 ("SprMonstruoCola", [(f"m{k:02d}", f"monstruo_{k:02d}.png") for k in range(1, 21)] + [("v364", "animacion/cuadro_vacio_364.png")], -500, -500, 4, 2),  # oleadas de 3: los que esperan
                 ("SprCompPelea", [(f"c{k:02d}", f"companero_pelea_{k:02d}.png") for k in range(1, N_COMPANEROS + 1)], -500, -500, 4, 5),  # compañeros equipados al lado de la abeja
                 ("SprColmena", [("colmena", "colmena.png")], 280, 1060, 6),
                 ("SprColmenaBase", [("base", "colmena_base.png")], 284, 1109, 5),
                 # humo de miel de la colmena (como el humo de la lámpara de LoM): columna + nube, brillitos, gotas y el ítem encima
                 ("SprHumoMiel", [("humo", "humo_miel.png")], -500, -500, 8, 14),
                 ("SprGotaMiel", [("gota", "gota_miel.png")], -500, -500, 8, 4),
                 ("SprBrilloMiel", [("brillo", "brillo_miel.png")], -500, -500, 11, 6),
                 ("SprHumoCasilla", [("casilla", "casilla.png")], -500, -500, 9),
                 ("SprHumoIcono", [(n, f"icono_vacio_{n}.png") for n in ICONOS], -500, -500, 10),
                 # dibujos del equipo (un objeto, varias copias): 0-9 panel, 10-11 Comparar, 12 humo, 13 arma y 14 antifaz puestos en la abeja
                 ("SprEquipo", iconos_equipo(), -500, -500, [4] * 10 + [57, 57, 10, 6, 7]),  # pedestal: el número de taps va en su placa
                 # proyectil del ataque básico (pedido de Macarena 15-dic): el arma equipada en chiquito, o el dibujo de su clase
                 ("SprTiro", iconos_equipo() + tiros_basicos(), -500, -500, 8, 12),
                 ("SprVentanaColmena", [("ventana", "ventana_colmena.png")], -500, -500, 52),  # plantilla de Macarena
                 # Ventana "Auto de la colmena" (arte de Macarena, 15-dic): ventana, tildes, lista desplegable y fila marcada
                 ("SprVentanaAuto", [("ventana", "ventana_auto.png")], -500, -500, 52),
                 ("SprAutoTilde", [("tilde", "auto_tilde.png")], -500, -500, 55, 3),
                 ("SprAutoLista", [("r12", "auto_lista_12.png"), ("r17", "auto_lista_17.png")], -500, -500, 56),
                 ("SprAutoMarca", [("marca", "auto_fila_marcada.png")], -500, -500, 57),
                 ("SprAutoColmena", [("on", "auto_colmena_on.png"), ("off", "auto_colmena_off.png")], 566, 1062, 7),  # botón Auto de la colmena
                 # Comparar equipo (arte de Macarena, 15-dic): actual arriba, nuevo abajo, Vender / Equipar
                 ("SprVentanaComparar", [("ventana", "ventana_comparar.png")], -500, -500, 52),
                 ("SprCmpCasilla", [("casilla", "casilla.png")], -500, -500, 55, 2),
                 ("SprCmpIcono", [(n, f"icono_vacio_{n}.png") for n in ICONOS], -500, -500, 56, 2),
                 ("SprCmpNuevo", [("nuevo", "cinta_nuevo.png")], -500, -500, 55),
                 ("SprCmpFlecha", [("sube", "flecha_sube.png"), ("baja", "flecha_baja.png")], -500, -500, 56, 5),
                 ("SprCmpEspadas", [("espadas", "espadas.png")], -500, -500, 56),
                 ("SprMejMoneda", [("oro", "moneda_oro.png")], -500, -500, 56, 2),
                 ("SprMejDiamante", [("diamante", "diamante.png")], -500, -500, 56),  # oro de la ventana (contador y botón)
                 ("SprMejTicket", [("tiempo", "ticket_tiempo.png")], -500, -500, 56),  # ticket de tiempo de la ventana
                 ("SprColmenaCartel", [("cartel", "colmena_cartel_nivel.png")], 420, 1048, 7),
                 # premio del cartel de misión: oro, diamantes, tickets de compañero, de habilidad y de tiempo
                 ("SprMisionPremio", [("oro", "moneda_oro.png"), ("diamantes", "diamante.png"), ("ticketsCompanero", "ticket_companeros.png"),
                                      ("ticketsHabilidad", "ticket_habilidades.png"), ("ticketsTiempo", "ticket_tiempo.png")], -500, -500, 8, 2),  # cartelito colgante con el nivel
                 # evento de apertura: ícono del botón (lo dibuja Agustin; si no está, se dibuja un círculo) y tickets de cada fila
                 ("SprBtnEvento", [("evento", "boton_evento.png")], -500, -500, 6),
                 ("SprEvtPremio", [("oro", "moneda_oro.png"), ("diamantes", "diamante.png"), ("ticketsCompanero", "ticket_companeros.png"),
                                   ("ticketsHabilidad", "ticket_habilidades.png"), ("ticketsTiempo", "ticket_tiempo.png")], -500, -500, 57, 6),
                 ("SprAuto", [("on", "auto_on.png")], 12, 606),
                 ("SprPoder", [(n, f"poder_{n}.png") for n in ("abeja", "mago", "arquero", "espadachin")], 114, 606),
                 ("SprHabilidad", [("mas", "habilidad_mas.png"), ("marco", "habilidad_marco.png")], 216, 606, 5, 5),
                 ("SprHabFila", [(f"h{k:02d}", f"habilidad_{k:02d}.png") for k in range(1, N_HABILIDADES + 1)], -500, -500, 6, 5),  # íconos de las equipadas
                 ("SprHabAro", [("aro", "habilidad_aro.png")], -500, -500, 7, 5),  # aro dorado del lugar encima del ícono (que no sobresalga)
                 ("SprNavTienda", [("tienda", "nav_tienda.png")], 550, 1215, 5),
                 ("SprNavHabilidades", [("clase", "nav_clase.png")], 370, 1215, 5),
                 ("SprNavCompaneros", [("companeros", "nav_companeros.png")], 190, 1215, 5),
                 ("SprNavMazmorras", [("mazmorras", "nav_mazmorras.png")], 210, 1215, 5),
                 ("SprNavPueblo", [("pueblo", "nav_pueblo.png")], 450, 1215, 5),
                 ("SprPanel", [("panel", "fondo_panel.png")], 0, 702, 0),  # panel + madera de abajo
                 ("SprCasilla", [("casilla", "casilla.png")], 40, 720, 3, len(ICONOS)),
                 ("SprIcono", [(n, f"icono_vacio_{n}.png") for n in ICONOS], 40, 720, 4, len(ICONOS))])

    fuera = (-500, -500)
    iconos_hab = [(f"h{k:02d}", f"habilidad_{k:02d}.png") for k in range(1, N_HABILIDADES + 1)]
    # Textos de la ficha grande del compañero (estilo "Detalles del Compañero" de LoM)
    CD_TEXTOS = [
        ("TxtCDTitulo", "Detalles del Compañero", 34, "255;235;150", True, "left", [fuera]),
        ("TxtCDNombre", "", 28, W, True, "left", [fuera]),
        ("TxtCDNombre2", "", 26, "120;70;35", True, "left", [fuera]),
        ("TxtCDRaza", "", 22, W, True, "left", [fuera]),
        ("TxtCDRareza", "", 30, W, True, "left", [fuera]),
        ("TxtCDNivel", "", 22, "100;70;45", True, "left", [fuera]),
        ("TxtCDCopias", "0/1", 22, W, True, "left", [fuera]),
        ("TxtCDStat", "", 21, "100;65;35", True, "left", [fuera] * 14),
        ("TxtCDEfecto", "", 22, "90;60;30", True, "left", [fuera]),
        ("TxtCDPosTitulo", "Posesión", 24, "110;60;20", True, "left", [fuera]),
        ("TxtCDPosesion", "", 22, "90;60;30", True, "left", [fuera]),
        ("TxtCDBotonA", "", 28, W, True, "center", [fuera]),
        ("TxtCDBotonB", "", 28, W, True, "center", [fuera]),
        ("TxtCDX", "X", 26, W, True, "left", [fuera]),
        ("TxtCDIzq", "‹", 90, "255;230;150", True, "left", [fuera]),
        ("TxtCDDer", "›", 90, "255;230;150", True, "left", [fuera]),
        ("TxtCDAviso", "", 20, "255;240;200", True, "left", [fuera]),
    ]

    def lista_scene(name, n, iconos):
        titulo = "Compañero" if name == "Companeros" else "Habilidad"
        return scene(name, [
            ("TxtTitulo", titulo, 44, "255;235;150", True, "left", [(250, 30)]),
            ("BtnInfo", "i", 30, "0;0;0", True, "center", [(660, 20)]),
            ("TxtPlan", "Plan 1", 26, W, True, "left", [(80, 148)]),
            ("TxtEnUso", "En uso", 30, "110;80;50", True, "left", [(560, 146)]),
            ("TxtLugarNombre", "+", 17, W, True, "left", [fuera] * 5),
            ("TxtLugarNivel", "Lv.1", 18, W, True, "left", [fuera] * 5),
            ("TxtPosesionTitulo", "Posesión total:", 23, W, True, "left", [(36, 386)]),
            ("TxtPosesion", "Vida, Ataque, Defensa +0%", 23, "130;240;100", True, "left", [(222, 386)]),
            ("TxtHabNombre", "—", 16, W, True, "left", [fuera] * n),
            ("TxtHabNivel", "Lv.1", 18, W, True, "left", [fuera] * n),
            ("TxtHabCopias", "0/1", 16, W, True, "left", [fuera] * n),
            ("TxtMensaje", "", 20, "255;240;200", True, "left", [(60, 1066)]),
            ("BtnEquiparAuto", "Equipar\nautomático", 24, W, True, "center", [(130, 1122)]),
            ("BtnMejorarAuto", "Mejorar\nautomático", 24, W, True, "center", [(466, 1122)]),
            ("BtnNavJuego", "Pelea", 20, "0;0;0", True, "center", [(56, 1234)]),
            ("BtnCompaneros", "Compañeros", 18, "0;0;0", True, "center", [(90, 1234)]),
            ("BtnHabilidades", "Clase", 18, "0;0;0", True, "center", [(392, 1234)]),
            ("BtnTienda", "Tienda", 18, "0;0;0", True, "center", [(580, 1234)]),
            # Ficha de una habilidad (ventana encima de todo)
            ("TxtDetTitulo", "Detalles de " + titulo, 30, W, True, "left", [fuera]),
            ("TxtDetCorto", "", 20, W, True, "left", [fuera]),
            ("TxtDetRareza", "Normal", 26, "190;190;190", True, "left", [fuera]),
            ("TxtDetNombre", "", 24, W, True, "left", [fuera]),
            ("TxtDetNivel", "Lv.1", 24, "90;60;30", True, "left", [fuera]),
            ("TxtDetCopias", "0/1", 20, W, True, "left", [fuera]),
            ("TxtDetalle", "", 24, "70;50;30", True, "left", [fuera]),
            ("TxtDetEnfriamiento", "", 22, "70;50;30", True, "left", [fuera]),
            ("TxtDetPosesionTitulo", "Posesión", 20, "110;60;20", True, "left", [fuera]),
            ("TxtDetPosesion", "", 18, "90;60;30", True, "left", [fuera]),
            ("TxtDetAviso", "", 22, "255;240;200", True, "left", [fuera]),
            ("BtnDetEquipar", "Equipar", 26, W, True, "center", [fuera]),
            ("BtnDetMejorar", "Mejorar", 26, W, True, "center", [fuera]),
        ] + (CD_TEXTOS if name == "Companeros" else []), {"TxtDetTitulo", "TxtDetRareza", "TxtDetNombre", "TxtDetNivel", "TxtDetCopias", "TxtDetalle", "TxtDetEnfriamiento",
            "TxtDetPosesionTitulo", "TxtDetPosesion", "TxtDetAviso", "BtnDetEquipar", "BtnDetMejorar", "TxtDetCorto"} | {t[0] for t in CD_TEXTOS}, "habilidades.js",
            f"PANTALLA {name.upper()} (como Legend of Mushroom): cinta con título, las 5 en uso, posesión total,\n"
            "grilla de 5 columnas con todos (se arrastra), Equipar automático y Mejorar automático.\n"
            "Habilidades y Compañeros usan el mismo código (habilidades.js): mira el nombre de la escena.",
            sprites=[("SprFondoMadera", [("madera", "fondo_madera.png")], 0, 0, 0),
                     ("SprCinta", [("cinta", "cinta_titulo.png")], 41, 0, 5),
                     ("SprInfo", [("info", "boton_info.png")], 640, 8, 5),
                     ("SprLugarIcono", iconos, *fuera, 5, 5),
                     ("SprLugarMas", [("mas", "mas.png")], *fuera, 6, 5),
                     ("SprHabIcono", iconos, *fuera, 5, n),
                     ("SprFicha", [("ficha", "ficha_habilidad.png"), ("bloqueada", "ficha_habilidad_bloqueada.png")], *fuera, 52),  # ventana de la ficha
                     ("SprBotonFicha", [("verde", "boton_verde.png")], *fuera, 53),  # "Ir a Tienda" (bloqueada)
                     ("SprDetIcono", iconos, *fuera, 55),  # el de la ficha, encima de la ventana
                     ("SprHabCandado", [("candado", "candado.png")], *fuera, 6, n),
                     ("SprHabMas", [("mas", "mas.png")], *fuera, 6, n),
                     ("SprHabFlecha", [("flecha", "flecha_mejora.png")], *fuera, 6, n),
                     ("SprBotonAzul", [("azul", "boton_azul.png")], 56, 1098, 5),
                     ("SprBotonVerde", [("verde", "boton_verde.png")], 392, 1098, 5),
                     ("SprNavTienda", [("tienda", "nav_tienda.png")], 550, 1215, 5),
                     ("SprNavHabilidades", [("clase", "nav_clase.png")], 370, 1215, 5),
                 ("SprNavCompaneros", [("companeros", "nav_companeros.png")], 190, 1215, 5),
                 ("SprNavMazmorras", [("mazmorras", "nav_mazmorras.png")], 210, 1215, 5),
                 ("SprNavPueblo", [("pueblo", "nav_pueblo.png")], 450, 1215, 5)]
            + ([("SprCDCinta", [("cinta", "cinta_titulo.png")], *fuera, 57),  # ficha grande del compañero
                ("SprCDRetrato", iconos, *fuera, 56),
                ("SprCDIcono", iconos, *fuera, 56),
                ("SprCDAzul", [("azul", "boton_azul.png")], *fuera, 56),
                ("SprCDVerde", [("verde", "boton_verde.png")], *fuera, 56)] if name == "Companeros" else []))

    habilidades = lista_scene("Habilidades", N_HABILIDADES, iconos_hab)
    iconos_comp = [(f"c{k:02d}", f"companero_{k:02d}.png") for k in range(1, N_COMPANEROS + 1)]  # todavía no hay dibujos
    companeros = lista_scene("Companeros", N_COMPANEROS, iconos_comp)

    tienda = scene("Tienda", [
        ("TxtMonedaNombre", "", 14, W, True, "left", [fuera] * 3),
        ("TxtMoneda", "0", 22, W, True, "left", [fuera] * 3),
        ("TxtTab", "Habilidad", 28, W, True, "left", [fuera] * 2),
        ("TxtNivelLv", "Lv.1", 18, "70;40;10", True, "left", [fuera]),
        ("TxtNivelTienda", "0/15", 18, W, True, "left", [fuera]),
        ("BtnSortear15", "Invocar 15 veces", 24, W, True, "center", [fuera]),
        ("BtnSortear15D", "Invocar 15 veces", 24, W, True, "center", [fuera]),
        ("BtnSortear35", "Invocar 35 veces", 26, W, True, "center", [fuera]),
        ("BtnNavJuego", "Pelea", 20, "0;0;0", True, "center", [(56, 1234)]),
        ("BtnCompaneros", "Compañeros", 18, "0;0;0", True, "center", [(90, 1234)]),
        ("BtnHabilidades", "Clase", 18, "0;0;0", True, "center", [(392, 1234)]),
        ("BtnTienda", "Tienda", 18, "0;0;0", True, "center", [(580, 1234)]),
        ("TxtResTitulo", "Enhorabuena por conseguir", 30, "255;250;220", True, "left", [fuera]),
        ("TxtResBoton", "Invocar 15 veces", 24, W, True, "left", [fuera] * 2),
        ("TxtResPrecio", "15", 26, W, True, "left", [fuera] * 2),
        ("TxtResNuevo", "¡Nuevo!", 14, "255;240;120", True, "left", [fuera] * 35),
        ("TxtAvisoTienda", "", 22, "255;240;200", True, "left", [fuera]),
        ("TxtProbTitulo", "Probabilidades", 30, W, True, "left", [fuera]),
        ("TxtProbNivel", "Nivel 1", 26, W, True, "left", [fuera]),
        ("TxtProbSub", "Probabilidad de obtención en cada nivel", 20, "90;55;25", True, "left", [fuera]),
        ("TxtProbNombre", "Normal", 26, W, True, "left", [fuera] * 14),
        ("TxtProbValor", "0%", 26, "90;55;25", True, "left", [fuera] * 14),
        ("TxtProbPie", "", 17, "120;90;60", True, "center", [fuera]),
    ], {"TxtResTitulo", "TxtResBoton", "TxtResPrecio", "TxtResNuevo", "TxtAvisoTienda", "TxtProbTitulo", "TxtProbNivel", "TxtProbSub",
        "TxtProbNombre", "TxtProbValor", "TxtProbPie"}, "tienda.js",
        "PANTALLA TIENDA (como Legend of Mushroom): máquina de sorteos con pestañas Habilidad / Compañero,\n"
        "esferas con habilidades (en el fondo), barra de nivel de la tienda y botones Invocar 15 (tickets), 15 (diamantes) y 35.",
        sprites=[("SprFondoTienda", [("maquina", "fondo_tienda_habilidades.png"), ("companeros", "fondo_tienda_companeros.png")], 0, 0, 0),
                 ("SprInfoTienda", [("info", "boton_info.png")], *fuera, 5),
                 ("SprDiamante", [("diamante", "diamante.png")], *fuera, 5),
                 ("SprTicketHab", [("ticket", "ticket_habilidades.png")], *fuera, 5),
                 ("SprTicketComp", [("ticket", "ticket_companeros.png")], *fuera, 5),
                 ("SprBtnTicket", [("hab", "ticket_habilidades.png"), ("comp", "ticket_companeros.png")], *fuera, 6, 2),  # en los botones Invocar
                 ("SprBtnDiamante", [("diamante", "diamante.png")], *fuera, 6, 2),
                 ("SprVentanaProb", [("ventana", "ventana_probabilidades.png")], *fuera, 52),  # plantilla de Macarena
                 ("SprVentanaRes", [("ventana", "ventana_resultados.png")], *fuera, 52),  # "Enhorabuena por conseguir" (plantilla de Macarena)
                 ("SprResIcono", iconos_hab + iconos_comp, *fuera, 55, 35),  # lo que tocó, uno por casillero
                 ("SprResMoneda", [("hab", "ticket_habilidades.png"), ("comp", "ticket_companeros.png"), ("diamante", "diamante.png")], *fuera, 55, 2),
                 ("SprNavTienda", [("tienda", "nav_tienda.png")], 550, 1215, 5),
                 ("SprNavHabilidades", [("clase", "nav_clase.png")], 370, 1215, 5),
                 ("SprNavCompaneros", [("companeros", "nav_companeros.png")], 190, 1215, 5),
                 ("SprNavMazmorras", [("mazmorras", "nav_mazmorras.png")], 210, 1215, 5),
                 ("SprNavPueblo", [("pueblo", "nav_pueblo.png")], 450, 1215, 5)])

    # Progreso de Evolución (árbol de los 40 personajes, se arrastra de costado; arte del hilo de arte aprobado por Macarena)
    N_PJ = 44  # 2 + 3 clases + 36 fases (sobran algunas)
    evolucion = scene("Evolucion", [
        ("TxtEvoNivel", "Nv 1", 24, "90;55;30", True, "left", [fuera] * 9),
        ("TxtEvoNombre", "Abeja", 18, "255;245;220", True, "left", [fuera] * N_PJ),
        ("BtnVolver", "X", 34, "0;0;0", True, "center", [(670, 14)]),
    ], set(), "evolucion.js",
        "PANTALLA PROGRESO DE EVOLUCIÓN: árbol Abeja → Aventurera → clases → luz u oscuridad → 50…200 → Despertar.\n"
        "Se arrastra con el dedo de costado. Los bloqueados van oscuros y con candado; el actual, en el pedestal dorado.",
        sprites=[("SprEvoFondo", [("fondo", "fondo_evolucion.jpg")], 0, 0, 0),
                 ("SprEvoFlecha", [("flecha", "evo_flecha.png")], *fuera, 2, 44),
                 ("SprEvoEtiqueta", [("etiqueta", "evo_etiqueta_nivel.png")], *fuera, 3, 9),
                 ("SprEvoPedestal", [("pedestal", "evo_pedestal.png")], *fuera, 3, N_PJ),
                 ("SprEvoPedestalActual", [("actual", "evo_pedestal_actual.png")], *fuera, 3),
                 ("SprEvoSkin", skins_abeja(), *fuera, 4, N_PJ),
                 ("SprEvoCartel", [("cartel", "evo_cartel_nombre.png")], *fuera, 5, N_PJ),
                 ("SprEvoCandado", [("candado", "evo_candado.png")], *fuera, 6, N_PJ)])

    # Pantalla Clase (ficha como la de LoM, sobre el fondo de Macarena); se abre tocando el retrato
    marron = "90;55;30"
    clase = scene("Clase", [
        ("TxtClaseNivel", "1", 26, W, True, "left", [fuera]),
        ("TxtClaseExp", "0/5", 18, W, True, "left", [fuera]),
        ("TxtClaseProgreso", "Progreso de\nEvolución", 18, W, True, "center", [fuera]),
        ("TxtClaseEtiqueta", "Clase", 12, W, True, "left", [fuera] * 3),
        ("TxtClaseValor", "Abeja", 19, marron, True, "left", [fuera] * 3),
        ("TxtClaseIntro", "Introducción", 18, "120;90;60", True, "left", [fuera]),
        ("TxtClaseCintaActiva", "Habilidad Activa", 24, marron, True, "left", [fuera]),
        ("TxtClaseActNombre", "", 24, "130;80;30", True, "left", [fuera]),
        ("TxtClaseActTexto", "", 17, "60;130;40", True, "left", [fuera]),
        ("TxtClaseCintaPasiva", "Habilidad Pasiva", 24, marron, True, "left", [fuera]),
        ("TxtClasePasivaNivel", "Nv.15", 14, marron, True, "left", [fuera] * 5),
        ("TxtClasePasivaInfo", "", 19, marron, True, "center", [fuera]),
        ("TxtClaseAviso", "", 20, "255;245;220", True, "left", [fuera]),
        ("TxtClaseIr", "Ir a Evolución", 30, W, True, "left", [fuera]),
        ("TxtClaseTab", "Clase", 22, W, True, "left", [fuera]),
        ("TxtClaseTabHab", "Habilidad", 20, "230;215;190", True, "left", [fuera]),
        ("BtnCerrarClase", "X", 34, "0;0;0", True, "center", [(670, 18)]),
    ], {"TxtClasePasivaInfo"}, "clase.js",
        "PANTALLA CLASE (como la ficha de clase de Legend of Mushroom): skin, nivel, experiencia, clase,\n"
        "habilidad activa y 5 pasivas. Los botones naranja y azul abren el Progreso de Evolución.",
        sprites=[("SprClaseFondo", [("fondo", "fondo_pantalla_clase.jpg")], 0, 0, 0),
                 ("SprClaseSkin", skins_abeja(), *fuera, 4),
                 ("SprClasePoder", [(k, f"poder_{k}.png") for k in ("abeja", "mago", "arquero", "espadachin")], *fuera, 4),
                 ("SprClasePasiva", skins_abeja(), *fuera, 4, 5)])

    # Mapa del mundo (dibujo de Macarena): 10 zonas = grupos X de "Normal X-Y"; la abeja corre a la siguiente al pasar el X-10
    mapa = scene("Mapa", [
        ("TxtZona", "1-1", 22, W, True, "left", [fuera] * 10),
        ("TxtMapaTitulo", "Mapa", 30, W, True, "left", [fuera]),
        ("BtnVolver", "X", 34, "0;0;0", True, "center", [(670, 14)]),
    ], set(), "mapa.js",
        "MAPA DEL MUNDO: 10 zonas (1-1 … 10-1) con candado en las que faltan; la abeja corre a la zona siguiente al pasar el X-10.\n"
        "Se arrastra para arriba y abajo. Se abre tocando el cartel Normal X-Y de la pelea.",
        sprites=[("SprMapaFondo", [("mapa", "mapa_mundo.jpg")], 0, 0, 0),
                 ("SprMapaCandado", [("candado", "evo_candado.png")], *fuera, 3, 10),
                 ("SprMapaPiernaAtras", [("pierna", "abeja_pierna_atras.png")], *fuera, 4),
                 ("SprMapaPiernaAdelante", [("pierna", "abeja_pierna_adelante.png")], *fuera, 4),
                 ("SprMapaAlas", [("alas", "abeja_alas.png")], *fuera, 5),
                 ("SprMapaBrazo", [("brazo", "abeja_brazo.png")], *fuera, 6),
                 ("SprMapaAbeja", skins_abeja() + [("cuerpo", "abeja_cuerpo.png")], *fuera, 7)])

    # Cámara de Mazmorras (como la "Cámara del Oro" de LoM): se entra por el ícono entre Compañeros y Clase
    PREMIOS_MAZ = [("colmena", "colmena.png"), ("diamante", "diamante.png"), ("ticket_habilidades", "ticket_habilidades.png"), ("ticket_companeros", "ticket_companeros.png")]
    mazmorras = scene("Mazmorras", [
        ("TxtMazTitulo", "Cámara de Mazmorras", 40, "255;225;120", True, "left", [fuera]),
        ("TxtMazInfo", "", 19, W, True, "left", [fuera]),
        ("TxtMazRelojEtiqueta", "Tiempo\nrestante:", 19, "140;255;90", True, "left", [fuera]),
        ("TxtMazReloj", "00:00:00", 26, "140;255;90", True, "left", [fuera]),
        ("TxtMazNombre", "", 26, W, True, "left", [fuera] * 5),
        ("TxtMazLlaves", "3/3", 22, W, True, "left", [fuera] * 5),
        ("TxtMazBoton", "Próximamente", 26, W, True, "left", [fuera] * 5),
        ("TxtMazAviso", "", 22, "255;240;200", True, "left", [fuera]),
        ("TxtNotTitulo", "Notificación", 34, W, True, "left", [fuera]),
        ("TxtNotTexto", "", 24, "90;65;40", True, "left", [fuera]),
        ("TxtNotBoton", "Aceptar", 30, W, True, "left", [fuera]),
        ("TxtMDTitulo", "", 26, "255;235;150", True, "left", [fuera]),
        ("TxtMDSel", "Seleccionar Dificultad", 26, W, True, "left", [fuera]),
        ("TxtMDNum", "1", 50, W, True, "left", [fuera]),
        ("TxtMDDif", "Dificultad", 18, W, True, "left", [fuera]),
        ("TxtMDVida", "", 16, "120;80;40", True, "left", [fuera]),
        ("TxtMDPremio", "", 21, "110;70;40", True, "left", [fuera]),
        ("TxtMDLlaves", "3/3", 22, W, True, "left", [fuera]),
        ("TxtMDBoton", "", 19, W, True, "center", [fuera] * 2),
        ("TxtMDNota", "", 15, "120;80;40", True, "left", [fuera]),
        ("TxtMDAviso", "", 19, "255;240;200", True, "left", [fuera]),
        ("TxtMDFila", "", 17, "110;70;40", True, "left", [fuera] * 3),  # premios del Tesoro de las Termitas (3 filas, como LoM)
        ("TxtMDCant", "0", 19, "110;70;40", True, "left", [fuera] * 3),
        ("TxtMazResTitulo", "Enhorabuena por conseguir", 32, "255;225;120", True, "left", [fuera]),
        ("TxtMazResCant", "0", 22, W, True, "left", [fuera] * 3),
        ("TxtMazResCerrar", "", 22, "230;220;200", True, "left", [fuera]),
        ("BtnNavJuego", "Pelea", 20, "0;0;0", True, "center", [(56, 1234)]),
        ("BtnCompaneros", "Compañeros", 18, "0;0;0", True, "center", [(90, 1234)]),
        ("BtnHabilidades", "Clase", 18, "0;0;0", True, "center", [(392, 1234)]),
        ("BtnTienda", "Tienda", 18, "0;0;0", True, "center", [(580, 1234)]),
    ], {"TxtMazAviso", "TxtNotTitulo", "TxtNotTexto", "TxtNotBoton", "TxtMDTitulo", "TxtMDSel", "TxtMDNum", "TxtMDDif", "TxtMDVida", "TxtMDPremio",
        "TxtMDFila", "TxtMDCant", "TxtMDLlaves", "TxtMDBoton", "TxtMDNota", "TxtMDAviso", "TxtMazResTitulo", "TxtMazResCant", "TxtMazResCerrar"}, "mazmorras.js",
        "PANTALLA CÁMARA DE MAZMORRAS (como la Cámara del Oro de Legend of Mushroom): una tarjeta por mazmorra con su jefe,\n"
        "las llaves del día y el botón. Las mazmorras todavía no existen: los botones dicen Próximamente.",
        sprites=[("SprFondoMadera", [("madera", "fondo_madera.png")], 0, 0, 0),
                 ("SprCinta", [("cinta", "cinta_titulo.png")], *fuera, 5),
                 ("SprMazJefe", [(f"j{k:02d}", f"jefe_{k:02d}.png") for k in range(1, 11)] + [("oso", "jefe_oso.png"), ("rey", "jefe_rey_termita.png")], *fuera, 5, 5),  # provisorio si falta el dibujo propio
                 ("SprMazArte1", [("arte", "mazmorra_01.jpg")], *fuera, 2),  # Caza del Oso Mielero: cartel ancho de Agustin (1288x408, toda la tarjeta)
                 ("SprMazArte2", [("arte", "mazmorra_02.jpg")], *fuera, 2),  # Tesoro de las Termitas (lo dibuja Agustin)
                 ("SprMazInfo", [("info", "boton_info.png")], *fuera, 5, 5),
                 ("SprMazReloj", [("reloj", "reloj_jefe.png")], *fuera, 5),  # reloj de arena del cartel de llaves (el mismo del jefe)
                 ("SprMDVentana", [("ventana", "ventana_dificultad.png"), ("termitas", "ventana_dificultad_termitas.png")], *fuera, 52),  # termitas: sin la llave dorada (va la suya)
                 ("SprMazLlave", [("termitas", "llave_termitas.png"), ("oso", "llave_oso.png")], *fuera, 4, 2),  # llave de cada mazmorra en su tarjeta (dibujos de Agustin)
                 ("SprMDLlave", [("termitas", "llave_termitas.png")], *fuera, 53),  # y en su ventana de dificultad
                 ("SprMazResDestello", [("destello", "destello_premio.png")], *fuera, 53),  # cartel de premio de la Caza del Oso (destello: lo dibuja Agustin)
                 ("SprMazResCinta", [("cinta", "cinta_titulo.png")], *fuera, 56),
                 ("SprMazResBrillo", [("brillo", "brillo_miel.png")], *fuera, 57, 6),
                 ("SprMazResPremio", PREMIOS_MAZ, *fuera, 57, 3),  # premios del cartel (colmenas, diamantes, tickets)
                 ("SprMDIcono", PREMIOS_MAZ, *fuera, 53, 3),  # íconos de los premios en la ventana de dificultad (Tesoro de las Termitas)
                 ("SprMDFlecha", [("izq", "flecha_izq.png"), ("der", "flecha_der.png")], *fuera, 53, 2),
                 ("SprMDColmena", [("colmena", "colmena.png")], *fuera, 53),
                 ("SprNotBoton", [("verde", "boton_verde.png")], *fuera, 55),
                 ("SprNavTienda", [("tienda", "nav_tienda.png")], 550, 1215, 5),
                 ("SprNavHabilidades", [("clase", "nav_clase.png")], 370, 1215, 5),
                 ("SprNavCompaneros", [("companeros", "nav_companeros.png")], 190, 1215, 5),
                 ("SprNavMazmorras", [("mazmorras", "nav_mazmorras.png")], 210, 1215, 5),
                 ("SprNavPueblo", [("pueblo", "nav_pueblo.png")], 450, 1215, 5)])

    # Pueblo (como el pueblo de LoM): se entra por el ícono entre Clase y Tienda
    pueblo = scene("Pueblo", [
        ("TxtPueOro", "0", 20, W, True, "left", [fuera]),
        ("TxtPueDiam", "0", 20, W, True, "left", [fuera]),
        ("TxtPueZona", "", 22, W, True, "center", [fuera] * 10),
        ("TxtPuePronto", "Próximamente", 16, "255;225;120", True, "left", [fuera] * 10),
        ("TxtPueAviso", "", 22, "255;240;200", True, "left", [fuera]),
        ("BtnNavJuego", "Pelea", 20, "0;0;0", True, "center", [(56, 1234)]),
        ("BtnCompaneros", "Compañeros", 18, "0;0;0", True, "center", [(90, 1234)]),
        ("BtnHabilidades", "Clase", 18, "0;0;0", True, "center", [(392, 1234)]),
        ("BtnTienda", "Tienda", 18, "0;0;0", True, "center", [(580, 1234)]),
    ], {"TxtPueAviso"}, "pueblo.js",
        "PANTALLA PUEBLO (como el pueblo de Legend of Mushroom): mapa de jardín con varios lugares, cada uno con su\n"
        "edificio y su cartel. Todavía no existen: tocarlos avisa Próximamente.",
        sprites=[("SprFondoPueblo", [("fondo", "fondo_pueblo.jpg")], 0, 0, 0),
                 *[(f"SprPueZona{k}", [("arte", f"zona_{k:02d}.png")], *fuera, 5) for k in range(1, 11)],  # edificios (los dibuja Agustin)
                 ("SprMonedaOro", [("oro", "moneda_oro.png")], *fuera, 5),
                 ("SprDiamante", [("diamante", "diamante.png")], *fuera, 5),
                 ("SprNavTienda", [("tienda", "nav_tienda.png")], 550, 1215, 5),
                 ("SprNavHabilidades", [("clase", "nav_clase.png")], 370, 1215, 5),
                 ("SprNavCompaneros", [("companeros", "nav_companeros.png")], 190, 1215, 5),
                 ("SprNavMazmorras", [("mazmorras", "nav_mazmorras.png")], 210, 1215, 5),
                 ("SprNavPueblo", [("pueblo", "nav_pueblo.png")], 450, 1215, 5)])

    # Mina de las Termitas (modo de Agustin, 17-dic: 2 cuevas al azar): se entra desde el Pueblo
    def existe_m(f):
        return os.path.exists(os.path.join(ARTE, f))
    premios_mina = [(a, f) for a, f in [("oro", "moneda_oro.png"), ("colmenas", "colmena.png"), ("ambar", "ambar.png"), ("dinamita", "mina_dinamita.png")] if existe_m(f)]
    iconos_items_mina = [(f"c{k:02d}", f"companero_{k:02d}.png") for k in range(1, N_COMPANEROS + 1)] + [(f"h{k:02d}", f"habilidad_{k:02d}.png") for k in range(1, N_HABILIDADES + 1)]
    mena_mina = [("mena", "mina_mena.png")] if existe_m("mina_mena.png") else []
    rivales_mina = [(n, f) for n, f in [("soldado", "jefe_soldado_termita.png"), ("rey", "jefe_rey_termita.png"), ("oso", "jefe_oso.png")] if existe_m(f)]
    mina = scene("Mina", [
        ("TxtMinaTitulo", "Mina de las Termitas", 30, "255;225;120", True, "left", [fuera]),
        ("TxtMinaVida", "100 %", 20, W, True, "left", [fuera]),
        ("TxtMinaPicos", "15/15", 24, W, True, "left", [fuera]),
        ("TxtMinaAmbar", "0", 24, W, True, "left", [fuera]),
        ("TxtMinaVidaT", "", 15, "255;225;120", True, "left", [fuera]),   # cuánto falta para que vuelva vida / un pico
        ("TxtMinaPicosT", "", 15, "255;225;120", True, "left", [fuera]),
        ("TxtMinaDinamitas", "x3", 20, W, True, "left", [fuera]),
        ("TxtMinaDinamitasArriba", "x3", 24, W, True, "left", [fuera]),
        ("TxtMinaDinamitaT", "", 15, "255;225;120", True, "left", [fuera]),
        ("TxtMinaCapa", "Capa 1", 20, "255;225;120", True, "center", [fuera]),
        ("TxtMinaCueva", "?", 90, "255;225;120", True, "left", [fuera] * 2),
        ("TxtMinaMsg", "", 26, W, True, "center", [fuera]),
        ("TxtMinaDano", "", 30, W, True, "left", [fuera] * 14),
        ("TxtMinaListaTitulo", "", 22, "255;225;120", True, "left", [fuera]),
        ("TxtMinaLista", "", 22, "90;55;30", True, "left", [fuera] * 4),
        ("TxtMinaListaInfo", "", 16, "110;75;45", True, "left", [fuera] * 4),
        ("TxtMinaDecidir", "", 24, W, True, "center", [fuera]),
        ("TxtMinaBoton", "", 34, W, True, "left", [fuera] * 2),
        ("TxtMinaJackpot", "¡JACKPOT!", 96, "255;215;40", True, "left", [fuera]),
        ("TxtMinaAviso", "", 22, "255;240;200", True, "left", [fuera]),
        ("TxtMinaResTitulo", "Enhorabuena por conseguir", 32, "255;225;120", True, "left", [fuera]),
        ("TxtMinaResTexto", "", 24, W, True, "center", [fuera]),
        ("TxtMinaResCant", "0", 20, W, True, "left", [fuera] * 6),
        ("TxtMinaResCerrar", "", 22, "230;220;200", True, "left", [fuera]),
    ], {"TxtMinaVidaT", "TxtMinaPicosT", "TxtMinaDinamitas", "TxtMinaDinamitasArriba", "TxtMinaDinamitaT", "TxtMinaDecidir", "TxtMinaBoton", "TxtMinaJackpot", "TxtMinaAviso", "TxtMinaResTitulo", "TxtMinaResTexto", "TxtMinaResCant", "TxtMinaResCerrar"}, "mina.js",
        "PANTALLA MINA DE LAS TERMITAS (modo de Agustin): elegís 1 de 2 cuevas; adentro sale al azar un Soldado Termita,\n"
        "una mena, el Rey Termita o el Oso Mielero. Vida y picos por día. Números en la hoja Mina.",
        sprites=[("SprFondoMadera", [("madera", "fondo_madera.png")], 0, 0, 0),
                 ("SprMinaFondo", [("dentro", "fondo_termitero.jpg")], *fuera, 0),  # adentro del termitero (dibujo de Agustin)
                 ("SprMinaFlecha", [("flecha", "flecha_mejora.png")], *fuera, 5, 2),  # las flechas verdes del dibujo de Agustin
                 ("SprMinaRival", rivales_mina + [("v520", "animacion/cuadro_vacio_520.png")], *fuera, 5),
                 ("SprMinaAbeja", skins_abeja() + [("v", CUADRO_VACIO)], *fuera, 6),
                 ("SprMinaTiro", tiros_basicos(), *fuera, 7),
                 ("SprMinaLista", rivales_mina + mena_mina, *fuera, 5, 4),
                 # dibujos de Agustin (17-dic): la cueva (quieta; al elegirla se abre con los cuadros animacion/bichos/cueva_abre_N), la mena, el pico y el ámbar
                 ("SprMinaCueva", [("quieta", "mina_cueva.png"), ("v", "animacion/cuadro_vacio_cueva.png")] if existe_m("mina_cueva.png") else [("v", CUADRO_VACIO)], *fuera, 4, 2),
                 ("SprMinaMena", (mena_mina + [(n, f) for n, f in [("rajada", "mina_mena_rajada.png"), ("rota", "mina_mena_rota.png")] if existe_m(f)]) or [("v", CUADRO_VACIO)], *fuera, 5),  # la mena entera, rajada (1 toque) y rota (2 toques)
                 ("SprMinaPico", [("pico", "mina_pico.png")] if existe_m("mina_pico.png") else [("v", CUADRO_VACIO)], *fuera, 5),
                 ("SprMinaPicoGolpe", ([("pico", "mina_pico.png")] if existe_m("mina_pico.png") else []) + [("v", "animacion/cuadro_vacio_pico.png")], *fuera, 7),  # cuadros animacion/bichos/pico_golpe_N (si faltan, el pico girado)  # el pico que pega en la mena con cada toque
                 ("SprMinaDinamita", [("dinamita", "mina_dinamita.png")] if existe_m("mina_dinamita.png") else [("v", CUADRO_VACIO)], *fuera, 8),  # la dinamita que se arrastra a la mena
                 ("SprMinaDinamitaArriba", [("dinamita", "mina_dinamita.png")] if existe_m("mina_dinamita.png") else [("v", CUADRO_VACIO)], *fuera, 5),  # la dinamita del cartel de arriba
                 ("SprMinaExplosion", [("v", "animacion/cuadro_vacio_explosion.png")], *fuera, 8),  # cuadros animacion/bichos/explosion_golpe_N
                 ("SprMinaAmbar", [("ambar", "ambar.png")] if existe_m("ambar.png") else [("v", CUADRO_VACIO)], *fuera, 5),
                 ("SprMinaVida", [("vida", "mina_vida.png")] if existe_m("mina_vida.png") else [("v", CUADRO_VACIO)], *fuera, 5),  # la abejita de la vida (dibujo de Agustin)
                 # ¡JACKPOT! en partes (dibujos de Agustin): rayos que giran, cartel que late y premios que saltan
                 ("SprMinaJackpotRayos", [("rayos", "mina_jackpot_rayos.png")] if existe_m("mina_jackpot_rayos.png") else [("v", CUADRO_VACIO)], *fuera, 51),
                 ("SprMinaJackpotPremio", [("jp_" + n, "mina_jackpot_%s.png" % n) for n in ("moneda", "moneda_canto", "ambar_a", "ambar_b", "colmena", "estrella") if existe_m("mina_jackpot_%s.png" % n)] or [("v", CUADRO_VACIO)], *fuera, 54, 12),
                 ("SprMinaJackpotCartel", [("cartel", "mina_jackpot_cartel.png")] if existe_m("mina_jackpot_cartel.png") else [("v", CUADRO_VACIO)], *fuera, 53),
                 ("SprMinaBoton", [("verde", "boton_verde.png"), ("rojo", "boton_rojo.png")], *fuera, 55, 2),
                 ("SprMinaCinta", [("cinta", "cinta_titulo.png")], *fuera, 55),
                 ("SprMinaPremio", premios_mina + iconos_items_mina, *fuera, 56, 6)])

    # Centro de Tecnología de la Reina Abeja (como el de LoM): se entra desde el Pueblo
    tecnologia = scene("Tecnologia", [
        ("TxtTecAmbar", "0", 22, W, True, "left", [fuera]),
        ("TxtTecTitulo", "Centro de Tecnología", 28, "255;225;120", True, "left", [fuera]),
        ("TxtTecNivel", "0/0", 20, W, True, "left", [fuera] * 15),
        ("TxtTecMax", "MAX", 20, "255;220;60", True, "left", [fuera] * 15),
        ("TxtTecNombre", "", 16, W, True, "center", [fuera] * 15),
        ("TxtTecDetNombre", "", 26, "90;55;25", True, "left", [fuera]),
        ("TxtTecDetEfecto", "", 22, "60;40;20", True, "center", [fuera]),
        ("TxtTecBoton", "Mejorar", 24, W, True, "center", [fuera]),
        ("TxtTecAviso", "", 22, "255;240;200", True, "left", [fuera]),
    ], {"TxtTecAviso"}, "tecnologia.js",
        "PANTALLA CENTRO DE TECNOLOGÍA DE LA REINA ABEJA (como el de Legend of Mushroom): árbol de mejoras que se pagan\n"
        "con ámbar de la mina y suben la ficha de la abeja. Números en la hoja Tecnologia.",
        sprites=[("SprFondoTec", [("fondo", "fondo_tecnologia.jpg")], 0, 0, 0),
                 ("SprTecAmbar", [("ambar", "ambar.png")], *fuera, 5),
                 ("SprTecBoton", [("verde", "boton_verde.png"), ("gris", "boton_gris.png")], *fuera, 5),  # Mejorar (dibujo verde o gris)
                 ("SprTecPanel", [("panel", "tecnologia_panel.jpg")], *fuera, 0),  # pergamino del árbol (dibujo de Agustin)
                 ("SprTecMarco", [("bloqueada", "tecnologia_marco_bloqueada.png"), ("abierta", "tecnologia_marco_abierta.png"), ("max", "tecnologia_marco_max.png")], *fuera, 4, 15),
                 ("SprTecIcono", [(f"t{k:02d}", f"tecnologia_{k:02d}.png") for k in range(1, 38)], *fuera, 5, 15)])

    # Jefe infinito: Escarabajo Infinito (como "Combate contra las Bestias de Lava" de LoM): ícono en la esquina de abajo a la derecha
    def existe(f):
        return os.path.exists(os.path.join(ARTE, f))
    premios_ji = [(a, f) for a, f in [("oro", "moneda_oro.png"), ("diamantes", "diamante.png"), ("colmenas", "colmena.png"),
                                       ("ticketsCompanero", "ticket_companeros.png"), ("ticketsHabilidad", "ticket_habilidades.png"),
                                       ("ambar", "ambar.png"), ("companeros", "nav_companeros.png"), ("habilidades", "nav_habilidades.png")] if existe(f)]
    iconos_items_ji = [(f"c{k:02d}", f"companero_{k:02d}.png") for k in range(1, N_COMPANEROS + 1)] + [(f"h{k:02d}", f"habilidad_{k:02d}.png") for k in range(1, N_HABILIDADES + 1)]
    jefe_infinito = scene("JefeInfinito", [
        ("TxtJITitulo", "Desafío del Escarabajo Infinito", 30, "255;225;120", True, "left", [fuera]),
        ("TxtJIRecNivel", "Nv.\n0", 26, "255;225;120", True, "center", [fuera]),
        ("TxtJIRecord", "", 24, W, True, "left", [fuera]),
        ("TxtJIRecompensas", "Recompensas de combate", 28, "110;70;40", True, "left", [fuera]),
        ("TxtJISegun", "", 20, "210;110;30", True, "left", [fuera]),
        ("TxtJICant", "0", 18, W, True, "left", [fuera] * 14),
        ("TxtJIBoton", "", 30, W, True, "left", [fuera] * 2),
        ("TxtJIIntentos", "2", 20, W, True, "left", [fuera]),
        ("TxtJINota", "", 17, "110;70;40", True, "center", [fuera]),
        ("TxtJIAviso", "", 22, "255;240;200", True, "left", [fuera]),
        ("TxtJIPeleaTitulo", "", 22, "255;225;120", True, "left", [fuera]),
        ("TxtJIReloj", "00:30", 20, W, True, "left", [fuera]),
        ("TxtJINivel", "Nv.1", 24, W, True, "left", [fuera]),
        ("TxtJIDano", "", 30, W, True, "left", [fuera] * 14),
        ("TxtJIDanoTotal", "", 28, "110;40;30", True, "left", [fuera]),
        ("TxtJIMejor", "", 22, "110;70;40", True, "left", [fuera]),
        ("TxtJIPremiosAhora", "", 20, "210;110;30", True, "left", [fuera]),
        ("TxtJIHuir", "Huir", 30, W, True, "left", [fuera]),
        ("TxtJIHuirNota", "", 16, "110;70;40", True, "left", [fuera]),
        ("TxtJIResTitulo", "Enhorabuena por conseguir", 32, "255;225;120", True, "left", [fuera]),
        ("TxtJIResTexto", "", 26, W, True, "left", [fuera]),
        ("TxtJIResSub", "", 26, "255;220;120", True, "left", [fuera]),
        ("TxtJIPanel", "", 22, "90;55;30", True, "center", [fuera]),
        ("TxtJIPanelDif", "", 24, W, True, "left", [fuera]),
        ("TxtJIResCant", "0", 18, W, True, "left", [fuera] * 30),
        ("TxtJIResCerrar", "", 22, W, True, "left", [fuera]),
        ("TxtNotTitulo", "Notificación", 34, W, True, "left", [fuera]),
        ("TxtNotTexto", "", 22, "90;65;40", True, "left", [fuera]),
        ("TxtNotBoton", "Aceptar", 30, W, True, "left", [fuera]),
        ("BtnNavJuego", "Pelea", 20, "0;0;0", True, "center", [(56, 1234)]),
        ("BtnCompaneros", "Compañeros", 18, "0;0;0", True, "center", [(90, 1234)]),
        ("BtnHabilidades", "Clase", 18, "0;0;0", True, "center", [(392, 1234)]),
        ("BtnTienda", "Tienda", 18, "0;0;0", True, "center", [(580, 1234)]),
    ], {"TxtJIDano", "TxtJIResTitulo", "TxtJIResTexto", "TxtJIResSub", "TxtJIResCant", "TxtJIResCerrar", "TxtNotTitulo", "TxtNotTexto", "TxtNotBoton"}, "jefe_infinito.js",
        "PANTALLA JEFE INFINITO: el Escarabajo Infinito (como Combate contra las Bestias de Lava de Legend of Mushroom).\n"
        "30 s pegándole; cada vez que se le vacía la barra sube de nivel. Premios según el nivel (hoja Jefe infinito).",
        sprites=[("SprFondoMadera", [("madera", "fondo_madera.png")], 0, 0, 0),
                 ("SprJIFondo", [("fondo", "fondo_jefe_infinito.jpg" if existe("fondo_jefe_infinito.jpg") else "fondo_mapa_10.jpg")], *fuera, 0),
                 ("SprCinta", [("cinta", "cinta_titulo.png")], *fuera, 5),
                 *([("SprJICuadro", [("cuadro", "fondo_jefe_infinito_cuadro.jpg")], *fuera, 2)] if existe("fondo_jefe_infinito_cuadro.jpg") else []),
                 ("SprJIInfo", [("info", "boton_info.png")], *fuera, 5),
                 ("SprJIJefe", ([("propio", "jefe_infinito.png")] if existe("jefe_infinito.png") else []) + [("j10", "jefe_10.png")], *fuera, 5),
                 ("SprJIAbeja", skins_abeja() + [("v", CUADRO_VACIO)], *fuera, 6),
                 ("SprJITiro", tiros_basicos(), *fuera, 7),
                 ("SprJIPremio", premios_ji, *fuera, 5, 8),
                 ("SprJIBoton", [("verde", "boton_verde.png")], *fuera, 5),
                 ("SprJIBotonAzul", [("azul", "boton_azul.png")], *fuera, 5),
                 ("SprJIBotonGris", [("gris", "boton_gris.png")], *fuera, 5, 2),   # Superar / Desafío sin intentos
                 ("SprJIBotonRojo", [("rojo", "boton_rojo.png")], *fuera, 5),     # Huir
                 ("SprJIRelojJefe", [("reloj", "reloj_jefe.png")], *fuera, 9),
                 ("SprJIPanelIcono", [("sol", "efecto_sol.png")], *fuera, 9),  # iconito que gira en "Desafío Actual" (el mismo de la Caza del Oso)
                 ("SprJIRelojBarra", [("vacia", "reloj_barra_vacia.png")], *fuera, 8),
                 ("SprJIRelojRelleno", [(f"c{k:02d}", f"reloj_celeste_{k:02d}.png") for k in range(1, 21)] + [(f"r{k:02d}", f"reloj_rojo_{k:02d}.png") for k in range(1, 21)], *fuera, 9),
                 ("SprJIVs", [("vs", "letras_vs.png")], *fuera, 55),
                 ("SprJIResCinta", [("cinta", "cinta_titulo.png")], *fuera, 55),
                 ("SprJIResPremio", premios_ji + iconos_items_ji, *fuera, 56, 30),  # premios + compañeros y habilidades que salieron
                 ("SprNotBoton", [("verde", "boton_verde.png")], *fuera, 55),
                 ("SprNavTienda", [("tienda", "nav_tienda.png")], 550, 1215, 5),
                 ("SprNavHabilidades", [("clase", "nav_clase.png")], 370, 1215, 5),
                 ("SprNavCompaneros", [("companeros", "nav_companeros.png")], 190, 1215, 5),
                 ("SprNavMazmorras", [("mazmorras", "nav_mazmorras.png")], 210, 1215, 5),
                 ("SprNavPueblo", [("pueblo", "nav_pueblo.png")], 450, 1215, 5)])

    caza_oso = scene("CazaOso", [
        ("TxtCOTitulo", "Caza del Oso Mielero", 30, "255;225;120", True, "left", [fuera]),
        ("TxtCOSel", "Seleccionar Dificultad", 32, W, True, "left", [fuera]),
        ("TxtCONum", "1", 58, W, True, "left", [fuera]),
        ("TxtCODif", "Dificultad", 22, W, True, "left", [fuera]),
        ("TxtCOFlecha", "‹", 90, "255;200;60", True, "left", [fuera] * 2),
        ("TxtCOPremio", "", 22, "110;70;40", True, "left", [fuera]),
        ("TxtCOLlaves", "3/3", 26, W, True, "left", [fuera]),
        ("TxtCOBoton", "", 23, W, True, "center", [fuera] * 2),
        ("TxtCONota", "", 17, "110;70;40", True, "center", [fuera]),
        ("TxtCOAviso", "", 22, "255;240;200", True, "left", [fuera]),
        ("TxtCOPeleaTitulo", "", 24, "255;225;120", True, "left", [fuera]),
        ("TxtCOReloj", "00:30", 20, W, True, "left", [fuera]),
        ("TxtCODano", "", 30, W, True, "left", [fuera] * 14),
        ("TxtCOPanel", "", 22, "90;60;35", True, "center", [fuera]),
        ("TxtCOPanelDif", "", 22, W, True, "left", [fuera]),
        ("TxtCOPanelPremio", "Premio:", 22, "110;70;40", True, "left", [fuera]),
        ("TxtCOPanelCant", "0", 20, W, True, "left", [fuera]),
        ("TxtCOHuir", "Huir", 30, W, True, "left", [fuera]),
        ("TxtCOHuirNota", "", 18, "90;60;35", True, "center", [fuera]),
        ("TxtCOResTitulo", "Enhorabuena por conseguir", 32, "255;225;120", True, "left", [fuera]),
        ("TxtCOResTexto", "", 24, W, True, "center", [fuera]),
        ("TxtCOResDif", "", 22, W, True, "left", [fuera]),
        ("TxtCOResCant", "0", 22, W, True, "left", [fuera]),
        ("TxtCOResCerrar", "", 22, "230;220;200", True, "left", [fuera]),
        ("TxtNotTitulo", "Notificación", 34, W, True, "left", [fuera]),
        ("TxtNotTexto", "", 22, "90;65;40", True, "left", [fuera]),
        ("TxtNotBoton", "Aceptar", 30, W, True, "left", [fuera]),
    ], {"TxtCOResTitulo", "TxtCOResTexto", "TxtCOResDif", "TxtCOResCant", "TxtCOResCerrar", "TxtNotTitulo", "TxtNotTexto", "TxtNotBoton"}, "caza_oso.js",
        "PANTALLA CAZA DEL OSO MIELERO (como A la caza del ladrón de lámparas de Legend of Mushroom): elegís la dificultad\n"
        "y tenés 30 s para vencer al oso, que escapa con la miel. Si lo vencés gasta 1 llave y da colmenas.",
        sprites=[("SprFondoMadera", [("madera", "fondo_madera.png")], 0, 0, 0),
                 ("SprCOFondo", [("fondo", "fondo_mapa_07.jpg")], *fuera, 0, 2),
                 ("SprCinta", [("cinta", "cinta_titulo.png")], *fuera, 5),
                 ("SprCOInfo", [("info", "boton_info.png")], *fuera, 5),
                 ("SprCOColmena", [("colmena", "colmena.png")], *fuera, 4, 24),
                 ("SprCOOso", [("quieto", "jefe_oso.png"), ("v520", "animacion/cuadro_vacio_520.png")], *fuera, 5),
                 ("SprCOAbeja", skins_abeja() + [("v", CUADRO_VACIO)], *fuera, 6),
                 ("SprCOTiro", tiros_basicos(), *fuera, 7),
                 ("SprCOPremio", [("colmena", "colmena.png")], *fuera, [5, 56], 2),  # colmena del premio: panel de abajo y ventana de premios
                 ("SprCOPanel", [("panel", "panel_caza.png")], *fuera, 2),  # panel crema de abajo, como LoM (lo dibuja Agustin; si falta, se dibuja con formas)
                 ("SprCOPanelIcono", [("sol", "efecto_sol.png")], *fuera, 4),  # iconito que gira al lado de "Desafío Actual"
                 ("SprCOBotonRojo", [("rojo", "boton_rojo.png")], *fuera, 4),  # botón Huir
                 ("SprCOResDestello", [("destello", "destello_premio.png")], *fuera, 52),  # destello dorado detrás de la cinta (lo dibuja Agustin)
                 ("SprCOResCinta", [("cinta", "cinta_titulo.png")], *fuera, 55),
                 ("SprCOResBrillo", [("brillo", "brillo_miel.png")], *fuera, 56, 6),
                 ("SprCOBoton", [("verde", "boton_verde.png")], *fuera, 5),
                 ("SprCOBotonAzul", [("azul", "boton_azul.png")], *fuera, 5),
                 ("SprCORelojJefe", [("reloj", "reloj_jefe.png")], *fuera, 9),
                 ("SprCORelojBarra", [("vacia", "reloj_barra_vacia.png")], *fuera, 8),
                 ("SprCORelojRelleno", [(f"c{k:02d}", f"reloj_celeste_{k:02d}.png") for k in range(1, 21)] + [(f"r{k:02d}", f"reloj_rojo_{k:02d}.png") for k in range(1, 21)], *fuera, 9),
                 ("SprCOVs", [("vs", "letras_vs.png")], *fuera, 55),
                 ("SprCOResPremio", [("colmena", "colmena.png")], *fuera, 56),
                 ("SprNotBoton", [("verde", "boton_verde.png")], *fuera, 55)])

    tesoro = scene("TesoroTermitas", [
        ("TxtTTTitulo", "", 24, "255;225;120", True, "left", [fuera]),
        ("TxtTTContador", "1 / 5", 24, W, True, "left", [fuera]),
        ("TxtTTReloj", "01:20", 20, W, True, "left", [fuera]),
        ("TxtTTDano", "", 30, W, True, "left", [fuera] * 14),
        ("TxtTTPanel", "", 22, "90;60;35", True, "center", [fuera]),
        ("TxtTTPanelDif", "", 22, W, True, "left", [fuera]),
        ("TxtTTHuir", "Huir", 30, W, True, "left", [fuera]),
        ("TxtTTHuirNota", "", 18, "90;60;35", True, "center", [fuera]),
        ("TxtTTResTitulo", "Derrota", 32, "255;225;120", True, "left", [fuera]),
        ("TxtTTResTexto", "", 24, W, True, "center", [fuera]),
        ("TxtTTResCerrar", "", 22, "230;220;200", True, "left", [fuera]),
    ], {"TxtTTResTitulo", "TxtTTResTexto", "TxtTTResCerrar"}, "tesoro_termitas.js",
        "PANTALLA TESORO DE LAS TERMITAS (como Ruinas Llameantes de Legend of Mushroom): 5 jefes seguidos con un solo reloj\n"
        "de 1:20. Los jefes también pegan. Si ganás gasta 1 llave y da diamantes y tickets.",
        sprites=[("SprFondoMadera", [("madera", "fondo_madera.png")], 0, 0, 0),
                 ("SprTTFondo", [("f01", "fondo_mapa_01.jpg")] + ([("dentro", "fondo_termitero.jpg")] if os.path.exists(os.path.join(ARTE, "fondo_termitero.jpg")) else []), *fuera, 0),  # adentro del termitero (dibujo de Agustin); mientras falte, el campo con termiteros
                 ("SprTTJefe", [(f"j{k:02d}", f"jefe_{k:02d}.png") for k in range(1, 11)] + [(n, f"jefe_{n}_termita.png") for n in ("soldado", "rey") if os.path.exists(os.path.join(ARTE, f"jefe_{n}_termita.png"))]
                  + [("v520", "animacion/cuadro_vacio_520.png")], *fuera, 5),  # Soldado Termita (jefes 1-4) y Rey Termita (jefe final)
                 ("SprTTAbeja", skins_abeja() + [("v", CUADRO_VACIO)], *fuera, 6),
                 ("SprTTTiro", tiros_basicos(), *fuera, 7),
                 ("SprTTCalavera", [("jefe", "oleada_jefe.png")], *fuera, 9),  # contador de jefes 1/5 (el ícono de jefe de la barra de oleadas)
                 ("SprTTPanelIcono", [("sol", "efecto_sol.png")], *fuera, 4),
                 ("SprTTBotonRojo", [("rojo", "boton_rojo.png")], *fuera, 4),
                 ("SprTTResCinta", [("cinta", "cinta_titulo.png")], *fuera, 55),
                 ("SprTTRelojJefe", [("reloj", "reloj_jefe.png")], *fuera, 9),
                 ("SprTTRelojBarra", [("vacia", "reloj_barra_vacia.png")], *fuera, 8),
                 ("SprTTRelojRelleno", [(f"c{k:02d}", f"reloj_celeste_{k:02d}.png") for k in range(1, 21)] + [(f"r{k:02d}", f"reloj_rojo_{k:02d}.png") for k in range(1, 21)], *fuera, 9),
                 ("SprTTVs", [("vs", "letras_vs.png")], *fuera, 55)])

    layouts = [juego, companeros, habilidades, tienda, evolucion, clase, mapa, mazmorras, pueblo, mina, tecnologia, jefe_infinito, caza_oso, tesoro]

    project = {
        "firstLayout": "Juego",
        "gdVersion": {"build": 274, "major": 5, "minor": 6, "revision": 0},
        "properties": {
            "adaptGameResolutionAtRuntime": True, "antialiasingMode": "MSAA", "antialisingEnabledOnMobile": False,
            "folderProject": False, "orientation": "portrait", "packageName": "com.abejaguerrera.juego",
            "pixelsRounding": False, "projectUuid": PROJECT_UUID, "scaleMode": "linear", "sizeOnStartupMode": "",
            "version": "0.1.0", "name": "Bee Warrior: Idle RPG", "description": "Idle RPG: una abeja guerrera contra oleadas de bichos.",
            "author": "", "windowWidth": WIDTH, "windowHeight": HEIGHT, "latestCompilationDirectory": "",
            "maxFPS": 60, "minFPS": 20, "verticalSync": False, "platformSpecificAssets": {},
            # Pantalla de carga: dibujo de Gemini con el logo "Bee Warrior" pegado arriba (pedido de Agustin, 18-dic)
            "loadingScreen": {"backgroundColor": 0, "backgroundFadeInDuration": 0.2, "backgroundImageResourceName": "arte/pantalla_carga.jpg",
                              "gdevelopLogoStyle": "light", "logoAndProgressFadeInDuration": 0.2,
                              "logoAndProgressLogoFadeInDelay": 0, "minDuration": 1.5, "progressBarColor": 0xFFC83D,
                              "progressBarHeight": 20, "progressBarMaxWidth": 200, "progressBarMinWidth": 40,
                              "progressBarWidthPercent": 30, "showGDevelopSplash": True, "showProgressBar": True},
            "watermark": {"placement": "bottom-left", "showWatermark": True},
            "authorIds": [], "authorUsernames": [], "categories": [], "playableDevices": ["mobile"],
            "extensionProperties": [], "platforms": [{"name": "GDevelop JS platform"}],
            "currentPlatform": "GDevelop JS platform",
        },
        "resources": {"resources": image_resources() + audio_resources() + ([{"file": FUENTE_BLANCA + ".fnt", "kind": "bitmapFont", "metadata": "", "name": FUENTE_BLANCA + ".fnt", "userAdded": True}] if HAY_FUENTE else []), "resourceFolders": []},
        "objects": [],
        "objectsFolderStructure": {"folderName": "__ROOT"},
        "objectsGroups": [],
        "variables": [],
        "layouts": layouts,
        "externalEvents": [],
        "eventsFunctionsExtensions": [],
        "externalLayouts": [],
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(project, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("OK -> " + os.path.normpath(OUT))


if __name__ == "__main__":
    main()
