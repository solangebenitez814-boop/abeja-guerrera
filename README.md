# Abeja Guerrera 🐝

Idle RPG para celular hecho en **Unity 6 LTS**. Sos una abeja guerrera que pelea contra oleadas de monstruos,
junta equipamiento en la colmena y elige clase (Mago, Arquero o Espadachín).

## Cómo probarlo

1. Instalá **Unity Hub** y, desde ahí, **Unity 6 LTS** (con el módulo *Android Build Support* si después querés pasarlo al celular).
2. Bajá este repositorio (botón verde **Code → Download ZIP** en GitHub, y descomprimilo).
3. En Unity Hub: **Add → Add project from disk** y elegí la carpeta descomprimida.
4. Abrí el proyecto (la primera vez tarda unos minutos) y apretá **Play** ▶️. No hace falta armar ninguna escena: el juego se crea solo.
5. En la pestaña *Game* elegí una resolución vertical (por ejemplo 1080×1920) para verlo como en el celular.

## El core loop (lo que ya funciona)

1. La abeja pelea sola contra la oleada (pelea con el monstruo de adelante).
2. Al ganar: oro + taps de colmena, y pasa a la etapa siguiente. Cada 10 niveles hay jefe.
3. Si pierde, vuelve una etapa para seguir juntando oro y taps.
4. **Tocar la colmena** gasta 1 tap y da 1 ítem (rareza según el nivel de colmena).
5. **Equipar** (el ítem viejo se vende) o **descartar** (da oro).
6. El oro **mejora la colmena** (niveles 1 a 30) → salen mejores rarezas.
7. Al vencer la etapa 20 se **elige clase**.

La partida se guarda sola. El botón **x1/x2/x5** acelera el juego para probar y **Reset** borra la partida.

La interfaz es provisoria (cuadrados de colores). Es a propósito: primero que el loop funcione, después el arte.

## Dónde está cada cosa

| Carpeta | Qué hay |
|---|---|
| `Assets/Scripts/Core/` | La lógica del juego (pelea, colmena, ítems, clases). No depende de Unity. |
| `Assets/Scripts/Game/` | `GameRunner`: conecta la lógica con Unity, guarda la partida y dibuja la pantalla. |
| `Assets/Resources/Balance/balance.json` | Los números del juego, exportados de la planilla de balance. |
| `tools/export_balance.py` | Convierte la planilla `.xlsx` en `balance.json`. |
| `tests/CoreTests/` | Pruebas y una simulación de un jugador automático (`dotnet run --project tests/CoreTests`). |

## Cambiar el balance

Editá la planilla y volvé a exportar:

```
pip install openpyxl
python tools/export_balance.py abeja_guerrera_balance.xlsx
```
