"""Lee la planilla de balance (.xlsx) y genera src/balance.js.

Uso:  python tools/export_balance.py ruta/a/abeja_guerrera_balance.xlsx
Requiere: pip install openpyxl
Después hay que volver a armar el proyecto: python tools/build_project.py

La planilla tiene que estar guardada con los valores calculados (abrirla y
guardarla en Excel o Google Sheets alcanza).
"""
import json
import os
import sys

import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "src", "balance.js")

# Etiqueta en la hoja "Parametros" -> (nombre en el código, comentario)
PARAMS = [
    ("HP base de la abeja", "abejaHp", "Vida de la abeja sin equipo"),
    ("ATK base de la abeja", "abejaAtk", "Ataque de la abeja sin equipo"),
    ("DEF base de la abeja", "abejaDef", "Defensa de la abeja sin equipo"),
    ("Velocidad de ataque base (ataques/seg)", "abejaVelocidad", "Ataques por segundo"),
    ("Prob. de crítico base", "abejaCritico", "0.05 = 5 %"),
    ("Daño crítico base", "abejaDanoCritico", "1.5 = el crítico pega 50 % más"),
    ("Nivel de abeja en que se elige clase", "nivelElegirClase", "Al llegar a este nivel de abeja se elige clase"),
    ("HP de un monstruo en Normal nivel 1", "monstruoHp", ""),
    ("Crecimiento HP monstruo por nivel dentro del mapa", "monstruoHpCrecimiento", "0.025 = +2,5 % por nivel"),
    ("ATK de un monstruo en Normal nivel 1", "monstruoAtk", ""),
    ("Crecimiento ATK monstruo por nivel dentro del mapa", "monstruoAtkCrecimiento", ""),
    ("Monstruos por oleada normal", "monstruosPorOleada", ""),
    ("Jefe cada N niveles del mapa", "jefeCada", ""),
    ("Multiplicador HP jefe", "jefeHp", ""),
    ("Multiplicador ATK jefe", "jefeAtk", ""),
    ("Oro por oleada en Normal nivel 1", "oro", ""),
    ("Crecimiento oro por nivel dentro del mapa", "oroCrecimiento", ""),
    ("Multiplicador oro jefe", "jefeOro", ""),
    ("Taps de colmena por oleada (base)", "taps", ""),
    ("Taps extra por cada nivel del mapa", "tapsPorNivel", ""),
    ("Taps extra por vencer jefe", "jefeTaps", ""),
    ("Costo base colmena (oro)", "colmenaCosto", "Base de la fórmula de costo (nivel N→N+1 = base × crecimiento^(N−1))"),
    ("Costo colmena nivel 1→2 (oro)", "colmenaCostoPrimerNivel", "El primer nivel tiene su propio precio (dato de Macarena)"),
    ("Crecimiento costo colmena por nivel", "colmenaCostoCrecimiento", "0.3 = cada nivel cuesta 30 % más"),
    ("Niveles de ítem por nivel de colmena", "nivelItemPorColmena", "Nivel del ítem = nivel de colmena × esto"),
    ("Crecimiento stat de ítem por nivel de ítem", "itemCrecimiento", ""),
    ("Valor mínimo de un extra al azar", "extraMinimo", "Cada extra sale entre esto y el 100 % de su valor"),
    ("Compañeros equipados a la vez", "companerosEquipados", ""),
    ("Daño de compañero Normal (× ATK abeja)", "companeroDano", "Daño por golpe de un compañero Normal, × ATK de la abeja"),
    ("Golpes por segundo de un compañero", "companeroGolpesPorSeg", ""),
    ("Habilidades equipadas a la vez", "habilidadesEquipadas", ""),
    ("Mejora de daño de habilidad por nivel", "habilidadDanoPorNivel", "0.025 = +2,5 % del daño base por nivel (dato de LoM)"),
    ("Copias para subir de nivel 1→2 (habilidad)", "habilidadCopiasBase", "Nivel N pide esto + (N − 1) copias"),
    ("Gacha: tirada chica (cantidad)", "tiradaChica", ""),
    ("Gacha: tirada grande (cantidad)", "tiradaGrande", ""),
    ("Gacha: tirada de 35 repetida desde la pantalla de resultados (tickets)", "tiradaGrandeRepetidaTickets", "Precio en tickets de repetir la tirada grande"),
    ("Gacha: tirada chica sin tickets (diamantes)", "tiradaChicaDiamantes", ""),
    ("Gacha: tirada grande sin tickets (diamantes)", "tiradaGrandeDiamantes", ""),
    ("Garantía: Mítico o mejor cada N tiradas", "garantiaCada", ""),
    ("Tickets de compañero por vencer un jefe", "ticketsCompaneroJefe", ""),
    ("Tickets de habilidad por vencer un jefe", "ticketsHabilidadJefe", ""),
    ("Diamantes por vencer un jefe", "diamantesJefe", ""),
    ("Experiencia por tap de colmena (× nivel de colmena)", "experienciaPorTap", "La abeja sube de nivel solo con la colmena"),
    ("Experiencia para pasar de nivel 1 a 2", "experienciaBase", "Experiencia del primer nivel"),
    ("Crecimiento de experiencia por nivel", "experienciaCrecimiento", "Cada nivel pide este % más"),
    ("Bonus de HP, ATK y DEF por nivel de abeja", "nivelBonus", "0.01 = +1 % por nivel"),
    ("Nivel máximo de abeja", "nivelMaximo", "Tope de nivel de la abeja"),
    ("Tickets de regalo al empezar (cada tienda)", "ticketsIniciales", ""),
    ("Minutos que descuenta un ticket de tiempo", "minutosPorTicketTiempo", ""),
    ("Diamantes por minuto de espera", "diamantesPorMinuto", "para terminar la espera ya"),
    ("Tickets de tiempo por vencer un jefe", "ticketsTiempoJefe", ""),
    ("Tickets de tiempo al empezar", "ticketsTiempoIniciales", ""),
    ("Mejora del factor de daño de compañero por nivel", "companeroDanoPorNivel", "0.024 = +2,4 % del factor base por nivel (dato de LoM)"),
    ("Copias para subir de nivel 1→2 (compañero)", "companeroCopiasBase", "Nivel N pide esto + (N − 1) fragmentos"),
    ("Fragmentos para una síntesis de compañero", "sintesisFragmentos", "3 iguales → 1 de mayor calidad"),
    ("Etapa vencida para abrir el lugar 1 de compañero", "lugarCompanero1", "Dato de Macarena: Normal 1-10"),
    ("Etapa vencida para abrir el lugar 2 de compañero", "lugarCompanero2", ""),
    ("Etapa vencida para abrir el lugar 3 de compañero", "lugarCompanero3", ""),
    ("Etapa vencida para abrir el lugar 4 de compañero", "lugarCompanero4", ""),
    ("Etapa vencida para abrir el lugar 5 de compañero", "lugarCompanero5", ""),
    ("Etapa vencida para abrir el lugar 1 de habilidad", "lugarHabilidad1", "Dato de Agustin: Normal 1-5"),
    ("Etapa vencida para abrir el lugar 2 de habilidad", "lugarHabilidad2", ""),
    ("Etapa vencida para abrir el lugar 3 de habilidad", "lugarHabilidad3", ""),
    ("Etapa vencida para abrir el lugar 4 de habilidad", "lugarHabilidad4", ""),
    ("Etapa vencida para abrir el lugar 5 de habilidad", "lugarHabilidad5", ""),
    ("Etapa vencida para abrir la Cámara de Mazmorras", "desbloqueoMazmorras", "Agustin: al superar Normal 2-8"),
    ("Etapa vencida para abrir la pantalla Habilidad", "desbloqueoHabilidades", "Agustin: al superar Normal 1-5"),
    ("Etapa vencida para abrir la pantalla Compañeros", "desbloqueoCompaneros", "Agustin: misión de completar Normal 1-10"),
    ("Etapa vencida para abrir el Pueblo", "desbloqueoPueblo", "Agustin: al superar Normal 4-5"),
    ("Etapa vencida para abrir la Mina de las Termitas", "desbloqueoMina", ""),
    ("Etapa vencida para abrir el Centro de Tecnología", "desbloqueoTecnologia", ""),
    ("Etapa vencida para abrir el Escarabajo Infinito", "desbloqueoJefeInfinito", "Agustin: al superar Normal 4-10"),
    ("Constante de defensa", "constanteDefensa", "daño recibido = ATK × esto / (esto + DEF)"),
    ("Nivel de abeja en que se elige camino (luz u oscuridad)", "nivelElegirCamino", "Dato de Macarena: en 50 se elige luz u oscuridad"),
    ("Nivel del despertar", "nivelDespertar", "Supuesto"),
    ("Nivel desde el que la experiencia crece de a poco", "experienciaQuiebre", "Hasta acá cada nivel pide un % más; después, en línea recta"),
    ("Experiencia extra por nivel después de ese", "experienciaExtraPorNivel", "Nivel N pide lo del quiebre + esto × (N − quiebre)"),
    ("Días que dura el evento de apertura", "eventoAperturaDias", "Desde la primera vez que se juega"),
    ("Picos máximos de la mina", "picosPorDia", "Mina de las Termitas: tope de picos (dato de Agustin)"),
    ("Minutos para recargar vida en la mina", "minaVidaMinutos", "Agustin: 25 % de vida cada 2 horas"),
    ("Vida que se recarga en la mina", "minaVidaRecarga", "0.25 = 25 %"),
    ("Minutos para recargar 1 pico en la mina", "minaPicoMinutos", "Agustin: 1 pico cada 30 minutos"),
    ("Capa tope de los premios extra de la mina", "minaCapaTope", "Agustin: desde esta capa el premio extra no crece más"),
    ("Dinamitas al empezar la mina", "minaDinamitasInicio", "Agustin: 3 la primera vez"),
    ("Horas para recargar 1 dinamita", "minaDinamitaHoras", "Agustin: 1 día"),
    ("Dinamitas que da la recarga", "minaDinamitaTope", "el reloj corre mientras tengas menos que esto"),
    ("Premios extra por profundidad de la mina", "minaPorCapa", "0.01 = cada capa más abajo da 1 % más de oro, ámbar y colmenas"),
    ("Capas para subir 1 rareza en la mina", "minaCapasRareza", "compañeros y habilidades 1 rareza mejor cada tantas capas, hasta el tope"),
    ("Intentos por día del jefe infinito", "jefeInfIntentos", "Escarabajo Infinito (como las Bestias de Lava de LoM)"),
    ("Segundos de pelea del jefe infinito", "jefeInfSegundos", ""),
    ("Vida del nivel 1 del jefe infinito", "jefeInfVida", ""),
    ("Crecimiento de vida por nivel del jefe infinito", "jefeInfCrecimiento", "0.12 = cada nivel tiene 12 % más vida"),
    ("Rareza máxima de compañeros y habilidades del jefe infinito", "jefeInfRarezaMax", "1 Normal ... 4 Mítico ... 8 Exótico"),
]


def num(v):
    return int(v) if isinstance(v, float) and v.is_integer() else v


def main(xlsx_path):
    wb = openpyxl.load_workbook(xlsx_path, data_only=True)

    raw = {r[0]: r[1] for r in wb["Parametros"].iter_rows(min_row=2, values_only=True) if r[0]}
    lines = ["// ARCHIVO GENERADO por tools/export_balance.py a partir de la planilla de balance.",
             "// Podés cambiar los números acá mismo (en GDevelop) para probar, pero lo ideal es",
             "// cambiarlos en la planilla y volver a exportar, así no se pierden.",
             "gdjs.abeja = gdjs.abeja || {};",
             "gdjs.abeja.BALANCE = {",
             "  // ---- Parámetros generales (hoja Parametros) ----",
             "  parametros: {"]
    for label, key, note in PARAMS:
        if label not in raw:
            sys.exit(f"Falta '{label}' en la hoja Parametros")
        comment = f"  // {note}" if note else ""
        lines.append(f"    {key}: {json.dumps(num(raw[label]))},{comment}")
    lines.append("    colmenaNivelMaximo: %d," % sum(1 for r in wb["Colmena"].iter_rows(min_row=2, values_only=True) if isinstance(r[0], int)))
    lines.append("  },")
    # Probabilidad de cada rareza por nivel de colmena, tal cual la hoja Colmena (columnas G a R)
    prob_colmena = [[num(round(x or 0, 6)) for x in r[6:18]] for r in wb["Colmena"].iter_rows(min_row=2, values_only=True) if isinstance(r[0], int)]
    for i, fila in enumerate(prob_colmena):
        if abs(sum(fila) - 1) > 1e-4:
            sys.exit(f"Colmena: el nivel {i + 1} no suma 100 %")
    lines.append("  // ---- Probabilidad de cada rareza por nivel de colmena (hoja Colmena; niveles 1-3 son datos de Macarena) ----")
    espera = [num(r[21] or 0) for r in wb["Colmena"].iter_rows(min_row=2, values_only=True) if isinstance(r[0], int)]
    lines.append("  // Minutos de espera para llegar a cada nivel de colmena (hoja Colmena, columna V; dato de Macarena)")
    lines.append("  esperaColmena: " + json.dumps(espera) + ",")
    pagos = [num(r[23] or 0) for r in wb["Colmena"].iter_rows(min_row=2, values_only=True) if isinstance(r[0], int)]
    lines.append("  // Cuántas veces hay que pagar para subir de cada nivel de colmena al siguiente (hoja Colmena, columna X)")
    lines.append("  pagosColmena: " + json.dumps(pagos) + ",")
    lines.append("  probColmena: [")
    for fila in prob_colmena:
        lines.append("    " + json.dumps(fila) + ",")
    lines.append("  ],")

    def table(key, title, sheet, header, rows):
        lines.append(f"  // ---- {title} (hoja {sheet}) ----")
        lines.append(f"  // {header}")
        lines.append(f"  {key}: [")
        for r in rows:
            lines.append("    " + json.dumps(r, ensure_ascii=False) + ",")
        lines.append("  ],")

    rar = [r for r in wb["Rarezas"].iter_rows(min_row=2, values_only=True) if isinstance(r[0], int)]
    table("rarezas", "Rarezas", "Rarezas",
          "nombre, multiplicador de stats, aparece en colmena nivel, peso, cambio de peso por nivel, deja de salir en nivel, oro al descartar",
          [{"nombre": r[1], "mult": num(r[2]), "aparece": r[3], "peso": num(r[4]), "cambioPeso": num(r[5]),
            "dejaDeSalir": r[6], "oroDescartar": num(r[7])} for r in rar])

    atrs = []
    for r in wb["Atributos"].iter_rows(min_row=2, values_only=True):
        if not isinstance(r[0], int):
            break
        mon = r[5] if isinstance(r[5], (int, float)) else 0
        atrs.append({"nombre": r[1], "codigo": r[2], "grupo": r[3], "abeja": num(round(r[4], 6)), "monstruo": num(round(mon, 6)), "tipo": r[6]})
    table("atributos", "Atributos (ficha Detalles de Atributo, como Legend of Mushroom)", "Atributos",
          "nombre, código, grupo, valor de la abeja nivel 1, valor del monstruo (Vida y ATK salen de la oleada), tipo (% / puntos / valor)", atrs)

    nombres_clase = ["Abeja", "Mago", "Arquero", "Espadachín"]
    caminos = {"—": 0, "Luz": 1, "Oscuridad": 2}
    pjs = []
    for r in wb["Personajes"].iter_rows(min_row=2, values_only=True):
        if r[0] not in nombres_clase:
            break
        if r[1] not in caminos:
            sys.exit(f"Personajes: camino '{r[1]}' de '{r[3]}' tiene que ser —, Luz u Oscuridad")
        atr = {}
        for k in (5, 7, 9, 11):
            if r[k]:
                if r[k] not in [a["codigo"] for a in atrs]:
                    sys.exit(f"Personajes: el atributo '{r[k]}' de '{r[3]}' no está en la hoja Atributos")
                atr[r[k]] = num(round(r[k + 1] or 0, 6))
        r = list(r) + [None] * 30
        codigos = [a["codigo"] for a in atrs]
        especiales = ["escudoCada", "curaCada"]
        efectos = {}
        for k in (14, 16):
            if r[k]:
                base = r[k][:-len("PorVida")] if r[k].endswith("PorVida") else r[k]
                if base not in codigos and r[k] not in especiales:
                    sys.exit(f"Personajes: el atributo de pasiva '{r[k]}' de '{r[3]}' no está en la hoja Atributos")
                efectos[r[k]] = num(round(r[k + 1] or 0, 6))
        if r[18]:
            efectos["cada"] = num(r[18])
        poder = None
        if r[19]:
            efs = []
            for k in (23, 26):
                if r[k]:
                    if r[k] not in codigos and r[k] not in ("lento", "escudo", "cura", "vulnerable", "ignorarDef"):
                        sys.exit(f"Personajes: el efecto de poder '{r[k]}' de '{r[3]}' no existe")
                    efs.append({"efecto": r[k], "valor": num(round(r[k + 1] or 0, 6)), "duracion": num(r[k + 2] or 0)})
            poder = {"nombre": r[19], "golpes": num(r[20]), "dano": num(round(r[21], 6)), "espera": num(r[22]), "efectos": efs}
        pjs.append({"clase": nombres_clase.index(r[0]), "camino": caminos[r[1]], "nivel": num(r[2]), "nombre": r[3],
                    "skin": str(r[4]).replace("abeja_", "", 1).replace(".png", ""), "atributos": atr, "pasiva": r[13] or "",
                    "efectosPasiva": efectos, "poder": poder})
    table("personajes", "Árbol de personajes (dato de Macarena): fases por clase y camino", "Personajes",
          "clase (0 abeja, 1 mago, 2 arquero, 3 espadachín), camino (0 ninguno, 1 luz, 2 oscuridad), desde nivel, nombre, dibujo, atributos que suma, pasiva (texto y efectos; se suman todas las ganadas), poder (habilidad activa)", pjs)

    cls = []
    for r in wb["Clases"].iter_rows(min_row=2, values_only=True):
        if r[0] is None or r[0] == "Stats sin equipo":
            break
        cls.append({"nombre": r[0], "hp": num(r[1]), "atk": num(r[2]), "def": num(r[3]), "velocidad": num(r[4]),
                    "critico": num(r[5]), "danoCritico": num(r[6]), "rol": r[7] or ""})
    table("clases", "Clases", "Clases", "multiplicadores de hp, atk, def y velocidad; critico y danoCritico se suman", cls)

    slots = []
    for r in wb["Equipamiento"].iter_rows(min_row=2, values_only=True):
        if not isinstance(r[1], (int, float)):
            break
        posibles = [x.strip() for x in str(r[12] or "").split(",") if x.strip()] if len(r) > 12 else []
        slots.append({"nombre": r[0], "hp": num(r[1]), "atk": num(r[2]), "def": num(r[3]), "extra": r[4] or "", "extraValor": num(r[5] or 0),
                      "tipo": (r[7] if len(r) > 7 else "") or "", "nombres": [n for n in (r[8:12] if len(r) > 11 else []) if n],
                      "extrasPosibles": posibles})
    codigos = [a["codigo"] for a in atrs]
    for sl in slots:
        for c in sl["extrasPosibles"]:
            if c not in codigos:
                sys.exit(f"Equipamiento: el extra '{c}' de {sl['nombre']} no está en la hoja Atributos")
    table("equipo", "Espacios de equipo (cada ítem da Vida + ATK + DEF, como LoM; cada pieza con su personalidad)", "Equipamiento",
          "nombre, vida, ataque y defensa base, extra fijo (código) y su valor en Normal, tipo, nombres del ítem (Normal–Cal. sup / Bien–Excelente / Épico–Misterioso / Ancestral–Exótico), extras que pueden salir", slots)
    extras = []
    for r in wb["Extras de equipo"].iter_rows(min_row=2, values_only=True):
        if not r[0] or not isinstance(r[2], (int, float)):
            break
        if r[0] not in codigos:
            sys.exit(f"Extras de equipo: el código '{r[0]}' no está en la hoja Atributos")
        extras.append({"codigo": r[0], "nombre": r[1], "valor": num(r[2]), "mult": num(r[3])})
    table("extrasEquipo", "Extras al azar del equipo (desde Calidad superior)", "Extras de equipo",
          "código del atributo, nombre, valor en Calidad superior, multiplicador por cada rareza más", extras)

    maps = [{"nombre": r[1], "saltoHp": num(r[4]), "saltoAtk": num(r[5]), "saltoOro": num(r[6]), "tapsExtra": num(r[7])}
            for r in wb["Mapas"].iter_rows(min_row=2, values_only=True) if isinstance(r[0], int)]
    table("mapas", "Mapas de 100 niveles", "Mapas", "nombre, salto de HP/ATK/oro contra el mapa anterior, taps extra por oleada", maps)
    ch = wb["Compañeros y habilidades"]
    names = {r[0]: r[1] for r in ch.iter_rows(min_row=2, max_row=9, values_only=True) if isinstance(r[0], int)}
    mults = {r[0]: r[2] for r in ch.iter_rows(min_row=2, max_row=9, values_only=True) if isinstance(r[0], int)}
    gacha = [{"nombre": names[r[0]], "mult": num(mults[r[0]]), "probCompanero": num(r[2]), "probHabilidad": num(r[5])}
             for r in ch.iter_rows(min_row=16, max_row=23, values_only=True) if isinstance(r[0], int)]
    table("rarezasGacha", "Rarezas de compañeros y habilidades", "Compañeros y habilidades",
          "nombre, multiplicador de poder, probabilidad en la tienda de compañeros y en la de habilidades", gacha)
    nombres_gacha = [x["nombre"] for x in gacha]
    habs = []
    for r in wb["Habilidades"].iter_rows(min_row=2, values_only=True):
        if not isinstance(r[0], int):
            break
        if r[3] not in nombres_gacha:
            sys.exit(f"Habilidades: la rareza '{r[3]}' de '{r[1]}' no existe")
        habs.append({"nombre": r[1], "corto": r[2], "rareza": nombres_gacha.index(r[3]), "enfriamiento": num(r[4]),
                     "dano": num(round(r[5] / 100, 4)), "posesion": num(round(r[6], 4)), "efecto": r[8] or "", "nivelMaximo": r[10]})
    table("habilidades", "Habilidades (38, como Legend of Mushroom)", "Habilidades",
          "nombre, nombre corto, rareza (0 = Normal ... 7 = Exótico), enfriamiento en seg, daño × ATK, posesión por nivel, efecto extra (todavía no se usa), nivel máximo", habs)
    razas = []
    for r in wb["Razas de compañeros"].iter_rows(min_row=2, values_only=True):
        if not isinstance(r[0], int):
            break
        razas.append({"nombre": r[1], "efecto": r[3], "texto": r[4], "activo": str(r[5]).startswith("Sí")})
    table("razasCompaneros", "Razas de compañeros (efecto de despliegue)", "Razas de compañeros",
          "nombre, código del efecto, texto ({x} = valor, {y} = valor 2), si ya funciona en la pelea", razas)
    nombres_raza = [x["nombre"] for x in razas]
    comps = []
    for r in wb["Compañeros"].iter_rows(min_row=2, values_only=True):
        if not isinstance(r[0], int):
            break
        if r[4] not in nombres_gacha:
            sys.exit(f"Compañeros: la rareza '{r[4]}' de '{r[1]}' no existe")
        if r[3] not in nombres_raza:
            sys.exit(f"Compañeros: la raza '{r[3]}' de '{r[1]}' no está en la hoja Razas de compañeros")
        comps.append({"nombre": r[1], "corto": r[2], "raza": nombres_raza.index(r[3]), "rareza": nombres_gacha.index(r[4]),
                      "factor": num(r[5]), "velocidad": num(r[6]), "valor": num(round((r[7] or 0) / 100, 4)),
                      "valor2": num(round((r[8] or 0) / 100, 4)), "posesion": num(round(r[9], 4)),
                      "evento": str(r[10]).startswith("S"), "nivelMaximo": r[11]})
    table("companeros", "Compañeros (61, como Legend of Mushroom)", "Compañeros",
          "nombre, corto, raza (n° en razasCompaneros), rareza, factor de daño × ATK, golpes por seg, valor y valor 2 del efecto (0.15 = 15 %), posesión por nivel, evento, nivel máximo", comps)
    nt = wb["Niveles de tienda"]
    niveles, actual = {}, None
    for r in nt.iter_rows(min_row=1, values_only=True):
        if r[0] == "TIENDA DE COMPAÑEROS":
            actual = niveles.setdefault("companeros", [])
        elif r[0] == "TIENDA DE HABILIDADES":
            actual = niveles.setdefault("habilidades", [])
        elif actual is not None and isinstance(r[0], int):
            actual.append({"nivel": r[0], "tiradas": r[1], "prob": [num(x or 0) for x in r[2:10]]})
    for tipo in ("companeros", "habilidades"):
        if len(niveles.get(tipo, [])) == 0:
            sys.exit("Falta la tabla de la tienda de " + tipo + " en la hoja Niveles de tienda")
        for n in niveles[tipo]:
            if abs(sum(n["prob"]) - 1) > 1e-6:
                sys.exit(f"Niveles de tienda: la fila del nivel {n['nivel']} ({tipo}) no suma 100 %")
    tipos_mision = ("enemigos", "colmena", "etapa", "nivelColmena", "nivelAbeja", "tiradasHabilidad", "tiradasCompanero",
                    "mejorarHabilidad", "mejorarCompanero")
    premios_mision = ("oro", "diamantes", "ticketsCompanero", "ticketsHabilidad", "ticketsTiempo")
    misiones = []
    if "Misiones" in wb.sheetnames:
        for r in wb["Misiones"].iter_rows(min_row=2, values_only=True):
            if not isinstance(r[0], int):
                break
            if r[2] not in tipos_mision:
                sys.exit(f"Misiones: el tipo '{r[2]}' de la misión {r[0]} no existe ({', '.join(tipos_mision)})")
            if r[4] not in premios_mision:
                sys.exit(f"Misiones: el premio '{r[4]}' de la misión {r[0]} no existe ({', '.join(premios_mision)})")
            misiones.append({"texto": r[1], "tipo": r[2], "cantidad": num(r[3]), "premio": r[4], "premioCantidad": num(r[5])})
    table("misiones", "Cadena de misiones (una a la vez, como LoM)", "Misiones",
          "texto del cartel, tipo, cantidad (en etapa: n° de etapa, 1-9 = 9), premio y cuánto", misiones)
    repetidas, en = [], False
    if "Misiones" in wb.sheetnames:
        for r in wb["Misiones"].iter_rows(min_row=1, values_only=True):
            if r[0] == "REPETIDAS":
                en = True
            elif en and isinstance(r[0], int):
                if r[2] not in ("nivelAbeja", "etapa", "colmena", "enemigos"):
                    sys.exit(f"Misiones (repetidas): el tipo '{r[2]}' no se puede repetir (nivelAbeja, etapa, colmena o enemigos)")
                if r[4] not in premios_mision:
                    sys.exit(f"Misiones (repetidas): el premio '{r[4]}' no existe")
                repetidas.append({"texto": r[1], "tipo": r[2], "paso": num(r[3]), "premio": r[4], "premioCantidad": num(r[5])})
    table("misionesRepetidas", "Misiones que se repiten después de la última (abajo de todo)", "Misiones",
          "texto ({n} = meta, {etapa} = nombre de la etapa), tipo, cuánto suma (nivel: sobre el que tenés; etapa: hasta el próximo X-10; colmena/enemigos: cantidad), premio y cuánto", repetidas)
    # Evento de apertura (como "Impulso de Apertura de Servidor" de LoM): superar etapas da tickets
    evento = []
    if "Evento apertura" in wb.sheetnames:
        nombres = [m["nombre"] for m in maps]
        for r in wb["Evento apertura"].iter_rows(min_row=2, values_only=True):
            if not isinstance(r[0], int):
                break
            if r[1] not in nombres:
                sys.exit(f"Evento apertura: la dificultad '{r[1]}' de la fila {r[0]} no existe ({', '.join(nombres)})")
            if r[4] not in premios_mision:
                sys.exit(f"Evento apertura: el premio '{r[4]}' de la fila {r[0]} no existe")
            x, y = (int(v) for v in str(r[2]).split("-"))
            vuelta = int(r[3] or 1)
            etapa = (nombres.index(r[1]) + vuelta - 1) * 100 + (x - 1) * 10 + y  # vuelta 2 = el Infinito repetido (etapas 1001-1100)
            texto = f"Superar {r[1]} {x}-{y}" + (f" ({vuelta}.ª vuelta)" if vuelta > 1 else "")
            evento.append({"texto": texto, "etapa": etapa, "premio": r[4], "premioCantidad": num(r[5])})
    table("eventoApertura", "Evento de apertura: superar etapas da premios (como LoM)", "Evento apertura",
          "texto, n° de etapa a superar (Normal 2-5 = 15, Medio 2-10 = 120…), premio y cuánto", evento)
    # Mina de las Termitas (modo de Agustin, 17-dic): 2 cuevas y en cada una una opción al azar
    rnombres = [x["nombre"] for x in gacha]
    mina = []
    for r in wb["Mina"].iter_rows(min_row=2, values_only=True):
        if not isinstance(r[0], int):
            break
        rar = []
        for v in (r[11], r[12], r[15] if len(r) > 15 else None):
            if v and v not in rnombres:
                sys.exit(f"Mina: la rareza '{v}' de {r[1]} no existe ({', '.join(rnombres)})")
            rar.append(rnombres.index(v) if v else 0)
        mina.append({"nombre": r[1], "codigo": r[2], "prob": num(r[3]), "oro": num(r[4] or 0), "ambar": num(r[5] or 0), "colmenas": num(r[6] or 0),
                     "vida": num(r[7] or 0), "picos": num(r[8] or 0), "companeros": num(r[9] or 0), "habilidades": num(r[10] or 0),
                     "rarezaMin": rar[0], "rarezaMax": rar[1], "rarezaTope": max(rar[1], rar[2]), "segundos": num(r[13] or 1),
                     "dinamita": num(r[16] or 0) if len(r) > 16 else 0})  # chance de que dé 1 dinamita (Agustin: 10 % jefes, 25 % oso)
    if abs(sum(b["prob"] for b in mina) - 1) > 1e-6:
        sys.exit("Mina: la columna Probabilidad no suma 100 %")
    if sorted(b["codigo"] for b in mina) != ["mena", "oso", "rey", "soldado"]:
        sys.exit("Mina: los códigos tienen que ser soldado, mena, rey y oso")
    # profundidad: chances de subir 1-5 capas al huir y de bajar 1-5 de golpe con el oso
    capas = None
    for r in wb["Mina"].iter_rows(values_only=True):
        if r[0] == "Capas":
            capas = []
        elif capas is not None:
            if not isinstance(r[0], int):
                break
            capas.append(r)
    if not capas:
        sys.exit("Mina: falta la tabla 'Capas' (chances al huir y con el oso)")
    sube, baja = [num(r[1] or 0) for r in capas], [num(r[2] or 0) for r in capas]
    for nombre, l in (("huir", sube), ("oso", baja)):
        if abs(sum(l) - 1) > 1e-6:
            sys.exit(f"Mina: la columna de chances ({nombre}) de la tabla Capas no suma 100 %")
    lines.append("  // Mina: chances de subir 1, 2, 3, 4 o 5 capas al huir y de bajar 1-5 de golpe con el Oso Mielero (hoja Mina, tabla Capas)")
    lines.append("  minaHuirSube: " + json.dumps(sube) + ",")
    lines.append("  minaOsoBaja: " + json.dumps(baja) + ",")
    table("mina", "Mina de las Termitas: lo que puede salir en cada cueva (modo de Agustin)", "Mina",
          "opción, código, probabilidad, oro (oleadas de tu etapa), ámbar, colmenas, vida que quita (0.25 = un cuarto), picos, compañeros, habilidades, rareza mínima y máxima (0 = Normal), rareza tope con la profundidad, segundos de pelea", mina)
    # Centro de Tecnología de la Reina Abeja (como el de LoM): un árbol largo de mejoras
    codigos = {a["codigo"] for a in atrs} | {"piquetasMax", "ambarExtra", "piquetaVelocidad", "oroExtra", "hpBasica", "atkBasica", "defBasica", "velInvestigacion", "velCompaneros", "offlineExtra", "offlineHoras"}
    tec = []
    for r in wb["Tecnologia"].iter_rows(min_row=2, values_only=True):
        if not isinstance(r[0], int):
            break
        if r[2] not in codigos:
            sys.exit(f"Tecnologia: el atributo '{r[2]}' de {r[1]} no existe (hoja Atributos o uno especial: ver la nota de la hoja)")
        pide = [int(x) for x in str(r[8] or "").replace(" ", "").replace(".0", "").split(",") if x]
        tec.append({"n": r[0], "nombre": r[1], "codigo": r[2], "valor": num(r[3]), "niveles": num(r[4]),
                    "costo": num(r[5]), "crecimiento": num(r[6]), "minutos": num(r[7]), "pide": pide, "fila": num(r[9]), "x": num(r[10]),
                    "efecto": r[11] or "", "sumaCosto": num(r[12]) if len(r) > 12 and r[12] is not None else 0,
                    "sumaMinutos": num(r[13]) if len(r) > 13 and r[13] is not None else 0})
    table("tecnologia", "Centro de Tecnología de la Reina Abeja: mejoras (como LoM)", "Tecnologia",
          "n°, nombre, atributo, valor por nivel, niveles, costo del nivel 1, crecimiento del costo y del tiempo, minutos del nivel 1, n° que pide al máximo, fila, lugar x, efecto en LoM, ámbar y minutos que suma cada nivel (si no son 0, suben fijo como LoM)", tec)
    # Jefe infinito (Escarabajo Infinito, como las Bestias de Lava de LoM): premios según el nivel del jefe al que llegaste
    jefe_inf = []
    for r in wb["Jefe infinito"].iter_rows(min_row=2, values_only=True):
        if not isinstance(r[0], int):
            break
        jefe_inf.append({"desde": r[0], "oro": num(r[1]), "diamantes": num(r[2]), "colmenas": num(r[3]),
                         "ticketsCompanero": num(r[4]), "ticketsHabilidad": num(r[5]), "ambar": num(r[6]),
                         "companeros": num(r[7]), "habilidades": num(r[8])})
    if not jefe_inf or jefe_inf[0]["desde"] != 1 or any(a["desde"] >= b["desde"] for a, b in zip(jefe_inf, jefe_inf[1:])):
        sys.exit("Jefe infinito: la columna 'Desde nivel' tiene que empezar en 1 e ir subiendo")
    table("jefeInfinito", "Jefe infinito: premios según el nivel del jefe (como LoM)", "Jefe infinito",
          "desde nivel (vale hasta la fila siguiente), oro, diamantes, colmenas, tickets de compañero y de habilidad, ámbar, compañeros y habilidades al azar", jefe_inf)
    lines.append("  // ---- Niveles de las tiendas (hoja Niveles de tienda) ----")
    lines.append("  // nivel, tiradas para llegar a ese nivel, probabilidad de cada rareza (Normal ... Exótico)")
    lines.append("  nivelesTienda: {")
    for tipo in ("companeros", "habilidades"):
        lines.append(f"    {tipo}: [")
        for n in niveles[tipo]:
            lines.append("      " + json.dumps(n, ensure_ascii=False) + ",")
        lines.append("    ],")
    lines.append("  },")
    lines.append("};")

    if any("null" in l for l in lines):
        sys.exit("Hay celdas vacías: abrí la planilla, guardala (para que calcule las fórmulas) y volvé a exportar.")
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"OK -> {os.path.normpath(OUT)}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1])
