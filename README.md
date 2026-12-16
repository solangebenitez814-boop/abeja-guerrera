# Abeja Guerrera 🐝

Idle RPG para celular hecho con **GDevelop** (editor web, no hace falta instalar nada).
Sos una abeja guerrera que pelea contra oleadas de monstruos, junta equipamiento en la colmena
y elige clase (Mago, Arquero o Espadachín).

## Abrir el juego en GDevelop

👉 [Abrir Abeja Guerrera en el editor web de GDevelop](https://editor.gdevelop.io/?project=https%3A%2F%2Fraw.githubusercontent.com%2Fsolangebenitez814-boop%2Fabeja-guerrera%2Fmain%2Fgdevelop%2Fgame.json)

El link funciona cuando el repositorio es público y el código está en la rama `main`.
Al abrirlo, guardalo en tu cuenta con **Archivo → Guardar como → GDevelop Cloud** para no perder los cambios.
Para jugar, tocá **Vista previa** (el botón ▶️ de arriba).

## El core loop (lo que ya funciona)

1. La abeja pelea sola contra la oleada (con el monstruo de adelante). Cada 10 niveles hay jefe.
2. Ganar da oro y taps de colmena. Perder hace volver una etapa.
3. **Tocar la colmena** gasta 1 tap y da 1 ítem (rareza según el nivel de colmena).
4. **Equipar** (el ítem viejo se vende) o **descartar** (da oro).
5. El oro **mejora la colmena** (niveles 1 a 30).
6. Cada tap de colmena da **experiencia** a la abeja (más cuanto más nivel tiene la colmena). La abeja sube de nivel solo así, cada nivel le da +1 % de HP, ATK y DEF, y a **nivel 15 elige clase**. Ver la hoja *Niveles de abeja* de la planilla.
7. Los jefes dan tickets y diamantes para la **Tienda** (sortear 15 o 35 compañeros o habilidades, con Mítico o mejor asegurado cada 50). Cada tienda tiene **nivel 1 a 10**: sube con las tiradas que hacés ahí, y con cada nivel salen mejores rarezas (en nivel 1 solo Normal, Bien y Excelente). Los niveles están en la hoja *Niveles de tienda* de la planilla.
8. En las pantallas **Compañeros** y **Habilidades** se eligen a mano los 5 de cada tipo que pelean junto a la abeja.

El juego tiene 4 pantallas (escenas): **Juego**, **Companeros**, **Habilidades** y **Tienda**. La pelea sigue en todas.

La pantalla **Juego** está distribuida como los Idle RPG del género (referencia: Legend of Mushroom): arriba el perfil (nivel, experiencia, poder), las monedas y la etapa; en el centro la pelea con números de daño; una fila con **AUTO** y las 5 habilidades (con AUTO apagado se tocan a mano); el panel de inventario (dibujo de madera y crema) con los 10 espacios de equipo y 7 casilleros vacíos para sistemas futuros (montura, artefacto, alas y extras); los compañeros se ven en su pantalla; abajo Mejorar colmena, la colmena grande con sus taps y nivel, el botón **Auto** de la colmena (al tocarlo abre sus ajustes, como la lámpara de LoM: rareza mínima, 2 filtros de 2 extras, colmenas a la vez y modo AFK; lo que no cumple se vende solo y, si sale algo que cumple y es mejor, se frena para que decidas), una línea de noticias y las pestañas. Los rectángulos de color son provisorios hasta que lleguen los sprites (`/mnt/project-files/arte/`).

La partida se guarda sola. **x1/x2/x5** acelera el juego para probar y **Reset** borra la partida.
Los dibujos son provisorios (rectángulos de colores): primero el loop, después el arte.

## Dónde está cada cosa

| Archivo | Qué hay |
|---|---|
| `gdevelop/game.json` | El proyecto de GDevelop (se arma solo, no editarlo a mano). |
| `src/balance.js` | Los números del juego, exportados de la planilla de balance. |
| `src/core.js` | La lógica del core loop (pelea, colmena, ítems, clases). |
| `src/comun.js` | Ayudas compartidas por todas las pantallas (partida, guardado, toques, dibujos). |
| `src/pantalla.js` | Pantalla **Juego**. |
| `src/habilidades.js` | Pantallas **Habilidades** y **Companeros** (como Legend of Mushroom, mismo código). |
| `src/tienda.js` | Pantalla **Tienda**. |
| `src/clase.js`, `src/evolucion.js`, `src/mapa.js` | Pantallas **Clase**, **Evolucion** y **Mapa**. |
| `balance/abeja_guerrera_balance.xlsx` | La planilla de balance (de acá sale `src/balance.js`). |
| `tools/arte/` | Contorno negro y cuadros de animación al repo. |
| `CLAUDE.md` | Guía completa del juego para cualquier Claude que ayude. |
| `tools/export_balance.py` | Planilla `.xlsx` → `src/balance.js`. |
| `tools/build_project.py` | `src/*.js` → `gdevelop/game.json`. |
| `tests/` | Pruebas: `node tests/core.test.js` y `node tests/pantalla.test.js`. Ritmo del juego: `node tests/simular.js 300 2`. |

## Cambiar el balance

```
pip install openpyxl
python tools/export_balance.py balance/abeja_guerrera_balance.xlsx
python tools/build_project.py
```
