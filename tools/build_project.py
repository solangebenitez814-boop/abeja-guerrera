"""Arma el proyecto de GDevelop (gdevelop/game.json) a partir de los archivos de src/.

Uso:  python tools/build_project.py

- src/balance.js   números del juego (generado por tools/export_balance.py)
- src/core.js      lógica del core loop
- src/comun.js     ayudas compartidas por todas las pantallas
- src/pantalla.js  pantalla "Juego"
- src/equipar.js   pantallas "Companeros" y "Habilidades"
- src/tienda.js    pantalla "Tienda"
Cada archivo se mete en un bloque de código JavaScript de su escena.
"""
import json
import os
import uuid

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
OUT = os.path.join(ROOT, "gdevelop", "game.json")

WIDTH, HEIGHT = 720, 1280
PROJECT_UUID = "6f1d2c4e-8a51-4b7e-9c3d-ab3e9a7c0b11"


def read(name):
    with open(os.path.join(ROOT, "src", name), encoding="utf-8") as f:
        return f.read().rstrip("\n").split("\n")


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
            "isOutlineEnabled": False,
            "isShadowEnabled": False,
            "italic": False,
            "outlineColor": "255;255;255",
            "outlineThickness": 2,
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


def scene(name, texts, overlay, code_file, intro):
    W = "255;255;255"
    objects = [painter("Dibujo"), painter("DibujoArriba")]
    instances = [instance("Dibujo", 0, 0, 1), instance("DibujoArriba", 0, 0, 50)]
    for obj_name, text, size, color, bold, align, positions in texts:
        objects.append(text_object(obj_name, text, size, color, bold, align))
        for x, y in positions:
            instances.append(instance(obj_name, x, y, 60 if obj_name in overlay else 10))

    def guarded(file, check):
        return js_event([f"if (!gdjs.abeja || !{check}) {{"] + ["  " + l if l else l for l in read(file)] + ["}"])

    events = [
        comment(intro),
        comment("Bloques compartidos por todas las pantallas (no hace falta tocarlos): números del juego, lógica y ayudas."),
        guarded("balance.js", "gdjs.abeja.BALANCE"),
        guarded("core.js", "gdjs.abeja.crearJuego"),
        guarded("comun.js", "gdjs.abeja.ui"),
        comment("Esta pantalla (se ejecuta en cada frame)"),
        js_event(read(code_file)),
    ]
    return {
        "b": 18, "disableInputWhenNotFocused": True, "mangledName": name, "name": name,
        "r": 38, "standardSortMethod": True, "stopSoundsOnStartup": True, "title": "", "v": 30,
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
        ("TxtEtapa", "Etapa 1 · Normal 1", 30, W, True, "left", [(20, 15)]),
        ("BtnVelocidad", "x1", 26, "0;0;0", True, "center", [(530, 22)]),
        ("BtnReiniciar", "Reset", 26, "0;0;0", True, "center", [(610, 22)]),
        ("TxtRecursos", "Oro 0", 24, W, False, "left", [(20, 62)]),
        ("TxtStats", "ATK 10", 24, W, False, "left", [(20, 96)]),
        ("TxtNivel", "NIVEL 1", 24, W, True, "left", [(45, 150)]),
        ("TxtAbeja", "Abeja", 22, W, False, "left", [(110, 380)]),
        ("TxtMonstruo", "Monstruos: 5", 22, W, False, "left", [(470, 380)]),
        ("TxtColmena", "Colmena nivel 1", 26, W, True, "left", [(20, 445)]),
        ("BtnColmena", "TOCAR COLMENA\n(0 taps)", 36, "0;0;0", True, "center", [(225, 520)]),
        ("TxtItemNuevo", "NUEVO", 24, W, False, "left", [(40, 500)]),
        ("TxtItemActual", "EQUIPADO", 24, W, False, "left", [(390, 500)]),
        ("BtnEquipar", "Equipar", 28, "0;0;0", True, "center", [(60, 650)]),
        ("BtnDescartar", "Descartar", 28, "0;0;0", True, "center", [(390, 650)]),
        ("BtnMejorar", "Mejorar: 500 oro", 26, "0;0;0", True, "center", [(230, 730)]),
        ("TxtEquipoTitulo", "Equipo", 28, W, True, "left", [(20, 800)]),
        ("TxtEspacio", "—", 22, W, False, "left",
         [(30 + 340 * (i % 2), 850 + 46 * (i // 2)) for i in range(10)]),
        ("TxtRegistro", "", 20, "230;220;180", False, "left", [(20, 1095)]),
        ("BtnCompaneros", "Compañeros", 24, "0;0;0", True, "center", [(40, 1195)]),
        ("BtnHabilidades", "Habilidades", 24, "0;0;0", True, "center", [(285, 1195)]),
        ("BtnTienda", "Tienda", 24, "0;0;0", True, "center", [(530, 1195)]),
        ("TxtElegirClase", "¡Elegí tu clase!", 44, W, True, "left", [(190, 200)]),
        ("BtnMago", "Mago", 28, "0;0;0", True, "center", [(90, 330)]),
        ("BtnArquero", "Arquero", 28, "0;0;0", True, "center", [(90, 560)]),
        ("BtnEspadachin", "Espadachín", 28, "0;0;0", True, "center", [(90, 790)]),
    ], {"TxtElegirClase", "BtnMago", "BtnArquero", "BtnEspadachin"}, "pantalla.js",
        "ABEJA GUERRERA · pantalla principal (pelea, colmena, equipo y clase).\n"
        "Los objetos (textos y botones) se pueden mover y cambiar de tamaño de letra, pero no de nombre.\n"
        "Otras pantallas: Companeros, Habilidades y Tienda.")

    def equipar_scene(name):
        return scene(name, [
            ("TxtTitulo", name.upper(), 32, W, True, "left", [(30, 25)]),
            ("BtnLugar", "Lugar", 20, "0;0;0", True, "center", [(32 + 138 * i, 150) for i in range(5)]),
            ("TxtAyuda", "", 22, "230;220;180", False, "left", [(30, 245)]),
            ("BtnRareza", "—", 24, "0;0;0", True, "left", [(50, 330 + 72 * i) for i in range(8)]),
            ("TxtVacio", "", 26, W, False, "left", [(50, 340)]),
            ("BtnMejores", "Equipar los mejores", 26, "0;0;0", True, "center", [(40, 950)]),
            ("BtnIrTienda", "Ir a la Tienda", 26, "0;0;0", True, "center", [(420, 950)]),
            ("BtnVolver", "Volver al juego", 28, "0;0;0", True, "center", [(230, 1120)]),
        ], set(), "equipar.js",
            f"PANTALLA {name.upper()}: elegir cuáles se usan (hasta 5).\n"
            "BtnLugar = los 5 lugares (de izquierda a derecha). BtnRareza = la lista de los que tenés, de mejor a peor.")

    tienda = scene("Tienda", [
        ("TabCompaneros", "Compañeros", 26, "0;0;0", True, "center", [(70, 30)]),
        ("TabHabilidades", "Habilidades", 26, "0;0;0", True, "center", [(420, 30)]),
        ("TxtTienda", "TIENDA", 28, W, True, "left", [(40, 140)]),
        ("TxtNivelTienda", "NIVEL 1", 24, W, True, "left", [(55, 273)]),
        ("TxtTiendaDetalle", "", 26, W, False, "left", [(40, 330)]),
        ("BtnSortear15", "Sortear 15", 26, "0;0;0", True, "center", [(60, 900)]),
        ("BtnSortear35", "Sortear 35", 26, "0;0;0", True, "center", [(390, 900)]),
        ("BtnVolver", "Volver al juego", 28, "0;0;0", True, "center", [(230, 1120)]),
    ], set(), "tienda.js",
        "PANTALLA TIENDA: los sorteos de compañeros y de habilidades.\n"
        "Arriba se elige la tienda. Sortear 15 o 35: con tickets o, si no alcanzan, con diamantes.")

    layouts = [juego, equipar_scene("Companeros"), equipar_scene("Habilidades"), tienda]

    project = {
        "firstLayout": "Juego",
        "gdVersion": {"build": 274, "major": 5, "minor": 6, "revision": 0},
        "properties": {
            "adaptGameResolutionAtRuntime": True, "antialiasingMode": "MSAA", "antialisingEnabledOnMobile": False,
            "folderProject": False, "orientation": "portrait", "packageName": "com.abejaguerrera.juego",
            "pixelsRounding": False, "projectUuid": PROJECT_UUID, "scaleMode": "linear", "sizeOnStartupMode": "",
            "version": "0.1.0", "name": "Abeja Guerrera", "description": "Idle RPG: una abeja guerrera contra oleadas de monstruos.",
            "author": "", "windowWidth": WIDTH, "windowHeight": HEIGHT, "latestCompilationDirectory": "",
            "maxFPS": 60, "minFPS": 20, "verticalSync": False, "platformSpecificAssets": {},
            "loadingScreen": {"backgroundColor": 0, "backgroundFadeInDuration": 0.2, "backgroundImageResourceName": "",
                              "gdevelopLogoStyle": "light", "logoAndProgressFadeInDuration": 0.2,
                              "logoAndProgressLogoFadeInDelay": 0, "minDuration": 1.5, "progressBarColor": 16777215,
                              "progressBarHeight": 20, "progressBarMaxWidth": 200, "progressBarMinWidth": 40,
                              "progressBarWidthPercent": 30, "showGDevelopSplash": True, "showProgressBar": True},
            "watermark": {"placement": "bottom-left", "showWatermark": True},
            "authorIds": [], "authorUsernames": [], "categories": [], "playableDevices": ["mobile"],
            "extensionProperties": [], "platforms": [{"name": "GDevelop JS platform"}],
            "currentPlatform": "GDevelop JS platform",
        },
        "resources": {"resources": [], "resourceFolders": []},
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
