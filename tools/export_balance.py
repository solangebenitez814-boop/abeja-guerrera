"""Exporta la planilla de balance (.xlsx) a Assets/Resources/Balance/balance.json.

Uso:  python tools/export_balance.py ruta/a/abeja_guerrera_balance.xlsx
Requiere: pip install openpyxl

La planilla tiene que estar guardada con los valores calculados (abrirla y
guardarla en Excel o Google Sheets alcanza), porque se leen los resultados
de las fórmulas, no las fórmulas.
"""
import json
import os
import sys

import openpyxl

# Etiqueta en la hoja "Parametros" -> nombre del campo en el JSON.
PARAMS = {
    "HP base de la abeja": "baseHp",
    "ATK base de la abeja": "baseAtk",
    "DEF base de la abeja": "baseDef",
    "Velocidad de ataque base (ataques/seg)": "baseAttackSpeed",
    "Prob. de crítico base": "baseCritChance",
    "Daño crítico base": "baseCritDamage",
    "Etapa en que se elige clase": "classChoiceStage",
    "Jefe cada N niveles del mapa": "bossEvery",
    "Taps extra por vencer jefe": "bossExtraTaps",
    "Niveles de ítem por nivel de colmena": "itemLevelsPerHiveLevel",
    "Crecimiento stat de ítem por nivel de ítem": "itemStatGrowth",
}


def rows(ws, first_row=2):
    for r in ws.iter_rows(min_row=first_row, values_only=True):
        yield r


def main(xlsx_path, out_path):
    wb = openpyxl.load_workbook(xlsx_path, data_only=True)

    params = {}
    for r in rows(wb["Parametros"]):
        if r[0] in PARAMS:
            params[PARAMS[r[0]]] = r[1]
    missing = set(PARAMS.values()) - set(params)
    if missing:
        sys.exit(f"Faltan parámetros en la hoja Parametros: {missing}")

    rarities = []
    for r in rows(wb["Rarezas"]):
        if isinstance(r[0], int):
            rarities.append({"id": r[0] - 1, "name": r[1], "statMultiplier": r[2], "discardGold": r[7]})

    hive = []
    for r in rows(wb["Colmena"]):
        if not isinstance(r[0], int):
            continue
        hive.append({
            "level": r[0],
            "upgradeCost": 0 if r[1] == "MAX" else r[1],
            "itemLevel": r[3],
            "rarityChances": [float(x or 0) for x in r[6:6 + len(rarities)]],
        })

    classes = []
    for i, r in enumerate(rows(wb["Clases"])):
        if r[0] is None or r[0] == "Stats sin equipo":
            break
        classes.append({"id": i, "name": r[0], "hpMult": r[1], "atkMult": r[2], "defMult": r[3],
                        "attackSpeedMult": r[4], "critChanceBonus": r[5], "critDamageBonus": r[6],
                        "role": r[7] or ""})

    slots = []
    for i, r in enumerate(rows(wb["Equipamiento"])):
        if r[1] not in ("ATK", "HP", "DEF"):
            break
        slots.append({"id": i, "name": r[0], "stat": r[1], "baseValue": r[2]})

    maps = []
    for r in rows(wb["Mapas"]):
        if isinstance(r[0], int):
            maps.append({"id": r[0] - 1, "name": r[1], "levels": r[2], "firstStage": r[3],
                         "hpJump": r[4], "atkJump": r[5], "goldJump": r[6]})

    waves = []
    for r in rows(wb["Oleadas"]):
        if not isinstance(r[0], int):
            continue
        waves.append({"stage": r[0], "mapName": r[1], "levelInMap": r[2], "isBoss": r[3] == "Jefe",
                      "monsters": r[4], "monsterHp": r[5], "monsterAtk": r[6], "gold": r[8], "taps": r[9]})

    data = {"version": 1, "parameters": params, "rarities": rarities, "hiveLevels": hive,
            "classes": classes, "slots": slots, "maps": maps, "waves": waves}
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print(f"OK: {len(rarities)} rarezas, {len(hive)} niveles de colmena, {len(classes)} clases, "
          f"{len(slots)} espacios, {len(maps)} mapas, {len(waves)} oleadas -> {out_path}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    here = os.path.dirname(os.path.abspath(__file__))
    default_out = os.path.join(here, "..", "Assets", "Resources", "Balance", "balance.json")
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else default_out)
