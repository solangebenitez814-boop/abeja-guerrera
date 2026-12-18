# Abeja Guerrera: guía para Claude

Leé esto entero antes de tocar el repo. Es todo lo que hace falta saber del juego, de cómo está armado el código y de cómo trabajamos.

## Con quién trabajás

- La dueña del juego es **principiante** (no programa). Hablale en **español rioplatense** (vos, tenés, tocá), con frases cortas y simples, sin jerga técnica. Si usás una palabra técnica, explicala en una línea.
- Ella **no puede instalar nada** en su PC: usa todo por el navegador (GDevelop web, GitHub, Gemini).
- Ella **aprueba y mergea los PR**. Vos nunca mergeás ni tocás `main` directo.
- Cuando algo no está definido, **elegí lo más razonable, hacelo y decí qué supusiste** ("supuesto mío: ..."), así ella lo puede cambiar. Si la decisión cambia el juego en algo grande, preguntá antes.
- Hay otros Claude trabajando en el mismo repo al mismo tiempo. Por eso: PR chicos, una cosa por PR, y siempre arrancá desde el `main` más nuevo.

## El juego en una línea

**Idle RPG para celular** (720x1280, vertical) hecho en **GDevelop**. Sos una abeja guerrera que pelea sola contra oleadas de bichos, abre la **colmena** para conseguir equipo, sube de nivel, evoluciona de clase y junta compañeros y habilidades.

**Referencia de género: Legend of Mushroom (LoM).** Copiamos la *distribución de pantallas, mecánicas y números* de LoM (ella manda capturas y videos), pero **nunca su arte, nombres ni personajes**: todo es temático de abejas, bichos y jardín.

## Core loop

1. La abeja pelea sola. Todos sus golpes son **a distancia** (dispara el arma en chiquito desde el puño).
2. Cada **etapa** tiene 5 oleadas: 1 a 4 con 5 bichos menores (salen 2 y después 3, todos pegan a la vez) y la 5.ª es el **jefe** (con cartel VS y reloj de 40 s).
3. Cartel arriba: **"Normal X-Y"**. Cada dificultad tiene 100 etapas: Normal → Medio → Difícil → HARD → Infierno 1-5 → Infinito. El grupo **X** (1 a 10) define fondo, bicho y jefe.
4. Ganar da **oro** y **colmenas** (taps) que caen como colmenitas. Perder contra el jefe → cartel DERROTA y queda **farmeando** las oleadas 1-4 (solo oro) con un botón **Desafiar**.
5. **Tocar la colmena** gasta 1 tap y da 1 ítem de equipo. Se abre la ventana **Comparar** (equipar o vender). La colmena se sacude y larga humo de miel (como la lámpara de LoM).
6. El oro **mejora la colmena** (niveles 1-30, se paga en cuotas y tiene espera). A más nivel, mejores rarezas.
7. Cada tap da **experiencia**: la abeja sube de nivel **solo** usando la colmena.
8. Los jefes dan tickets y diamantes para las **2 tiendas gacha** (compañeros y habilidades).
9. **Auto** de la colmena: abre sus ajustes (rareza mínima, 2 filtros de extras, colmenas a la vez, modo AFK). Lo que no cumple se vende solo.

## Árbol de personajes

- **Abeja** (nivel 1-14) → **Abeja Aventurera** (15-29) → en **30** elige **Mago, Arquero o Espadachín** → en **50** elige camino **Luz u Oscuridad** → fases **70, 100, 150, 200** → **Despertar** (arcángel).
- Caminos: Mago luz = Clérigo… → Azrael; Mago oscuridad = Arcano… → Lucifer; Arquero luz = Iniciado… → Uriel; Arquero oscuridad = Ballestero… → Belial; Espadachín luz = Consagrado… → Miguel; Espadachín oscuridad = Berserker… → Azazel. Los nombres de cada fase están en la hoja **Personajes** de la planilla.
- Aspecto: abeja peluda antropomórfica (nene, parado en 2 patas) hasta el 70; humanoide con rasgos de abeja en 100 y 150; **completamente humano** en 200 y despertar.
- Cada personaje tiene un **poder** (habilidad activa propia, casillero fijo al lado de AUTO) y **pasivas** que se suman al ganar cada fase. Están en la hoja Personajes (columnas N a AC).
- Supuestos todavía abiertos: despertar en nivel 250, nivel máximo 300.

## Sistemas

- **Rarezas de equipo (12):** Normal, Útil, Calidad superior, Bien, Muy bien, Excelente, Épico, Mítico, Misterioso, Ancestral, Legendario, Exótico.
- **Equipo (10 espacios):** arma, antifaz, casco, pechera, hombreras, cinturón, guantes, brazalete, pantalones, zapatos. Cada ítem da Vida + ATK + DEF y, desde Calidad superior, extras al azar (60-100 % del máximo). Cada pieza tiene "personalidad" (Ataque, Defensa o Pareja). En el personaje **solo se dibuja el arma** (casco y antifaz no, lo decidió ella). El arma cambia de aspecto según la clase.
- **Panel de inventario:** 17 casilleros; 7 están vacíos a propósito (montura, artefacto, alas y 4 extras) para sistemas futuros que todavía no existen.
- **Compañeros (61) y habilidades (38):** 8 rarezas (Normal, Bien, Excelente, Mítico, Misterioso, Ancestral, Legendario, Exótico). Se equipan a mano 5 de cada uno. Son los mismos números de LoM con nombres de jardín. Compañeros tienen **raza** con efecto de despliegue (la misma raza no se suma, vale el de mayor rareza), fragmentos para subir y síntesis (3 iguales → 1 de rareza siguiente). Los 5 lugares de compañero se abren en Normal 1-10, 2-10, 3-10, 5-10 y 9-10. Subir de nivel una habilidad pide nivel+1 copias; tenerla suma "posesión" a Vida/ATK/DEF.
- **Tiendas:** tirada de 15 (15 tickets o 300 diamantes) o de 35 (35 tickets o 600 diamantes; repetir desde "Enhorabuena por conseguir" cuesta 30). Cada tienda tiene niveles que suben con las tiradas y mejoran las rarezas. Mítico o mejor asegurado cada 50.
- **Misiones:** cadena de 30 misiones como la de LoM (hoja **Misiones**): una a la vez en el cartel de abajo a la izquierda; cumplida muestra el progreso completo en verde, por ejemplo (10/10) (ella no quiere "¡Cobrar!"), y se toca para el premio (oro, diamantes o tickets). Derrotar enemigos y abrir colmena cuentan desde que empieza la misión; el resto mira el total de la partida. Pasada la 30 se repiten para siempre las de la tabla REPETIDAS (abajo en la hoja): subir 1 nivel, superar la etapa entera siguiente (hasta su X-10), abrir 100 colmenas y derrotar 100 enemigos; **sin misiones de tienda** (ella: en LoM las de tirar en la tienda son solo del principio).
- **Atributos:** copiados de la ficha de LoM (crítico, combo, contraataque, aturdimiento, evasión, etc.). Hoja **Atributos**.
- **Animación de habilidades:** cada habilidad usa un molde (disparo, lluvia, enjambre, piso, rayo, onda) y las 11 Exóticas tienen animación propia. Si hay dibujo de efecto, se usa el dibujo: ella no quiere nada hecho solo con código si existe un dibujo.
- **Pendiente (no está hecho):** los efectos extra de las habilidades del gacha (lento, aprisiona, buffs de Exóticas) son solo visuales; varios efectos de raza de compañeros no tienen mecánica todavía. Monturas, artefacto, reliquias, alas y alma guerrera están sin definir.

## Pantallas (escenas de GDevelop)

| Escena | Archivo | Qué es |
|---|---|---|
| Juego | `src/pantalla.js` | Pelea, perfil, fila de habilidades, panel de equipo, colmena, ventanas (Mejora de colmena, Comparar, Auto). Es la pantalla base. |
| Companeros / Habilidades | `src/habilidades.js` | Las dos usan el mismo código (mira el nombre de la escena). |
| Tienda | `src/tienda.js` | Las 2 máquinas gacha. |
| Clase | `src/clase.js` | Ficha del personaje (se entra por el ícono del medio de la barra). |
| Evolucion | `src/evolucion.js` | Árbol horizontal de las 41 evoluciones. |
| Mapa | `src/mapa.js` | Mapa del mundo con 10 zonas; la abeja camina entre zonas al pasar un X-10. |
| Mazmorras | `src/mazmorras.js` | Cámara de Mazmorras (como la Cámara del Oro de LoM): tarjetas con llaves del día, (i) y botón. La "Caza del Oso Mielero" tiene su cartel (`mazmorra_01.jpg`, 1288x408) y botón Acceso; "Tesoro de las Termitas" también abre su ventana de dificultad (con 3 premios). |
| CazaOso | `src/caza_oso.js` | Caza del Oso Mielero (como "A la caza del ladrón de lámparas" de LoM, video de Agustin): la ventana Seleccionar Dificultad (dibujo de Agustin `ventana_dificultad.png`) se abre encima de la Cámara de Mazmorras (src/mazmorras.js): ‹ N ›, 1 a 150, vencer una abre la siguiente, Superar la dificultad anterior y Acceso. Esta escena tiene la pelea de 30 s contra el oso, que corre asustado y suelta colmenitas; ganar gasta 1 llave (3 por día) y da colmenas, perder o huir no. Números en `j.MAZ` de `src/core.js` (supuestos: vida = 3 × jefe de la etapa N, colmenas = 20 + 2N). |
| TesoroTermitas | `src/tesoro_termitas.js` | Tesoro de las Termitas (como "Ruinas Llameantes" de LoM, video de Agustin): 5 jefes seguidos con un solo reloj de 1:20: 4 veces el Soldado Termita (`jefe_soldado_termita.png`, mientras falte sale un jefe de zona) y al final el Rey Termita (`jefe_rey_termita.png`, dibujo de Agustin, más grande); cuadros `animacion/bichos/jsol_*` y `jrey_*`; la pelea es adentro del termitero (`fondo_termitero.jpg`, de ella) y la abeja camina hacia cada jefe mientras el fondo avanza; los jefes pegan y cada uno tiene más vida y ataque que el anterior. Ganar gasta 1 llave y da diamantes y tickets de Habilidades y Compañeros con los números exactos de LoM (diamantes 38+2N hasta la 99 y 4N−160 desde la 100; tickets (N+13)/4). Perder (reloj o abeja sin vida) o Huir no gasta la llave. Números en `j.MAZ` (`term*`) de `src/core.js`. |
| Pueblo | `src/pueblo.js` | Pueblo (como el de LoM): fondo de Gemini con 9 claros y un lugar en cada uno (con el Escarabajo Infinito); solo se muestran los lugares que ya tienen su dibujo `zona_NN.png` (pedido de ella) (la Mina de las Termitas y el Centro de Tecnología de la Reina Abeja los pidió ella), cada uno con edificio y cartel. La mina y el centro están abiertos; los demás dicen "Próximamente". Arte: `fondo_pueblo.jpg`, `zona_01..08.png`, `nav_pueblo.png` (prompts en `docs/arte/prompts_pueblo.md`). |
| Mina | `src/mina.js` | Mina de las Termitas, modo de ella (17-dic): 2 cuevas tapadas, elegís una y sale al azar Soldado Termita (oro, quita 1/4 de vida), mena (ámbar, gasta 2 picos), Rey Termita (raro: más oro y ámbar, compañero bajo/medio, quita 1/2 vida) u Oso Mielero (jackpot: oro, ámbar, colmenas, compañero y habilidad media-alta). Antes de pelear con soldado o Rey: Pelear o Huir, y en la mena Picar o Huir (huir no cuesta; la mena gasta 2 picos y se rompe con 2 toques tuyos en la mena: dibujos `mina_mena.png`, `mina_mena_rajada.png`, `mina_mena_rota.png`, 600x520 alineados por el piso; en cada toque pega el pico con los cuadros de su grilla `animacion/bichos/pico_golpe_0..5.png`); el oso no pregunta: cartel ¡JACKPOT! y va directo (arte de ella en partes: `mina_jackpot_rayos.png` gira detrás, `mina_jackpot_cartel.png` entra con rebote y late, y 6 premios `mina_jackpot_<moneda|moneda_canto|ambar_a|ambar_b|colmena|estrella>.png` saltan en fuente; la moneda alterna frente y canto para parecer que gira). **Dinamita** (pedido de ella): contador siempre visible en la barra de arriba (entre los picos y el ámbar, con el reloj de la próxima cuando no tenés) y un ícono abajo de la abeja que solo aparece cuando sale una mena (`mina_dinamita.png`, x N); ese ícono se arrastra y se suelta sobre la mena: explota (cuadros `animacion/bichos/explosion_golpe_0..6.png`) y la rompe de un golpe sin gastar picos; 3 al empezar, 1 gratis cada 24 h mientras tengas menos de 1, y a veces la dan el Soldado (5 %), el Rey (10 %) y el Oso (20 %), columna Q de la hoja Mina y 3 parámetros. Las peleas siempre se ganan si queda vida (usan `pelea_extras.js`) y duran 2 golpes de la abeja (pedido de ella; el rival pega 1 vez y quita lo de la hoja). Profundidad (capas): ganar o picar baja 1, huir sube 1-5, el oso baja 2-5 de golpe; cada capa +1 % de oro, ámbar y colmenas hasta la capa 300 (tope elegido por ella; se puede seguir bajando para siempre) y cada 5 capas compañeros y habilidades 1 rareza mejor hasta un tope (columna P de la hoja Mina); la capa nunca se reinicia (pedido de ella). Vida propia de la mina y hasta 15 picos; se recargan con el reloj del celular, también con el juego cerrado (pedido de ella): 25 % de vida cada 2 horas y 1 pico cada 30 minutos, y el reloj se frena con todo lleno (`j.minaFaltaVida` / `j.minaFaltaPico`, `j.ahoraMs`); sin vida o sin picos hay que esperar la recarga. Fondo `fondo_termitero.jpg`. Arte de ella: `mina_vida.png` (la abejita de la vida, arriba, en lugar del corazón), `mina_cueva.png` (la cueva quieta; al elegirla se abre con los cuadros de su video `animacion/bichos/cueva_abre_N.png`, 44 cuadros a 20 por segundo), `mina_mena.png`, `mina_pico.png` y `ambar.png` (también en Tecnología y en los premios). Hoja **Mina** (probabilidades, premios y tabla Capas) y "Picos máximos", los 3 de recarga y "Premios extra por profundidad" en Parametros. |
| Tecnologia | `src/tecnologia.js` | Centro de Tecnología de la Reina Abeja: árbol largo de 37 mejoras con la forma, niveles y efectos de las fichas de LoM que pasó ella (columna L de la hoja). Se pagan con ámbar, se investigan con reloj (una a la vez, terminar ya con diamantes) y suben la ficha (vida/ataque/defensa básicos, etc.). Arte de ella (Gemini): `fondo_tecnologia.jpg`, `tecnologia_panel.jpg`, `tecnologia_marco_<bloqueada|abierta|max>.png`, `tecnologia_01..37.png` (256). Nombres: provisorios. Las 3 de "fuera de línea" todavía no hacen nada. Hoja **Tecnologia**. |
| JefeInfinito | `src/jefe_infinito.js` | Escarabajo Infinito, jefe de vida "infinita" (como "Combate contra las Bestias de Lava" de LoM, video que pasó ella). Se entra desde el Pueblo (lugar "Escarabajo Infinito"; antes tenía ícono en la barra, ella lo sacó). Entrada con récord, premios y botones Superar/Desafío (2 intentos por día); pelea de 30 s donde cada barra vaciada sube el nivel del jefe; Huir no gasta el intento; premios según el nivel. Sin ranking en línea. Hoja **Jefe infinito** y 4 parámetros. El jefe es el dibujo de ella (`jefe_infinito.png`, 480, escarabajo gordo de lava que no se mueve: solo se sacude al recibir); fondo de la pelea de ella (`fondo_jefe_infinito.jpg`, el adentro de su arena; prompts en `docs/arte/prompts_jefe_infinito.md`). |

Los nombres de escena van **sin ñ ni tildes**. La pelea sigue corriendo en todas las escenas.

## Cómo está armado el código

GDevelop guarda todo en un único `gdevelop/game.json`. **Ese archivo no se edita a mano**: se arma con un script.

```
planilla .xlsx ──tools/export_balance.py──► src/balance.js
src/*.js + gdevelop/arte/ ──tools/build_project.py──► gdevelop/game.json
```

- `src/balance.js`: todos los números del juego. **Generado** desde la planilla; no editarlo a mano.
- `src/core.js`: la lógica (pelea, colmena, ítems, niveles, gacha). No dibuja nada. `gdjs.abeja.crearJuego(B, guardado, azar)` devuelve el objeto `j`.
- `src/comun.js`: partida compartida (`gdjs.abeja.estado`), guardado en localStorage, toques, textos y dibujos (`gdjs.abeja.ui`).
- `src/pelea_extras.js`: habilidades (con el mismo AUTO), poder y compañeros en las peleas especiales (Caza del Oso, Tesoro de las Termitas, Escarabajo Infinito): fila abajo de la pelea y cada uno pega aparte; ahí la abeja pega solo con su daño (`peleaExtras.golpeAbeja`). Toda pelea especial nueva tiene que usarlo (pedido de ella).
- `src/pantalla.js` y los demás: una escena cada uno. Cada archivo se mete en un bloque de JavaScript de su escena.
- La UI es: objetos Text + 2 ShapePainter (`Dibujo` y `DibujoArriba`) + Sprites con una animación por imagen. Los toques se detectan por rectángulos (zonas en px fijas definidas en constantes al principio de cada archivo).
- `tools/build_project.py` suma como recurso **toda imagen** de `gdevelop/arte/` (subcarpetas incluidas) y arma los Sprites según los nombres de archivo. Si agregás un objeto nuevo, también va en `build_project.py` (y si es un texto sobre un dibujo, en `CON_BORDE` para que tenga borde negro).
- Los números ajustables de animación están en el objeto `MOV` de `src/pantalla.js`.

### Pasos en cada cambio

```
python tools/build_project.py      # rearma gdevelop/game.json (commitearlo siempre)
node tests/core.test.js            # lógica, comparada con la planilla
node tests/pantalla.test.js        # pantallas con objetos simulados
node tests/simular.js 100 2        # opcional: ritmo del juego (horas, clase)
```

Si cambiás la lógica o el ritmo, corré `simular.js` y contale a ella cómo cambian los tiempos (por ejemplo "colmena 10 en ~21 h").

### Balance y planilla

- La planilla está en `balance/abeja_guerrera_balance.xlsx` (22 hojas: Parametros, Rarezas, Colmena, Niveles de abeja, Atributos, Clases, Personajes, Equipamiento, Extras de equipo, Compañeros y habilidades, Niveles de tienda, Habilidades, Compañeros, Razas de compañeros, Mapas, Oleadas, Core loop, Misiones, Evento apertura, Mina, Tecnologia, Jefe infinito).
- Para cambiar números: editá la planilla con openpyxl, **recalculá las fórmulas** con `soffice --headless --convert-to xlsx` (si no, quedan vacías), y después `python tools/export_balance.py balance/abeja_guerrera_balance.xlsx` y `python tools/build_project.py`.
- Antes de cambiar la planilla, guardá una copia de la versión anterior (ella la guarda aparte). Si no tenés LibreOffice, decílo en el PR en vez de commitear una planilla sin recalcular.
- Ojo, si ella te pasa una planilla más nueva que la del repo, usá la de ella.

## Cómo lo abre ella

Con el link del README (abre `gdevelop/game.json` de `main` en el editor web de GDevelop):
https://editor.gdevelop.io/?project=https%3A%2F%2Fraw.githubusercontent.com%2Fsolangebenitez814-boop%2Fabeja-guerrera%2Fmain%2Fgdevelop%2Fgame.json

- Después de mergear un PR tiene que **volver a abrir desde ese link** para ver el cambio.
- Vos no podés abrir GDevelop. Para mostrarle cómo queda algo, armá una vista previa: correr la escena con objetos simulados (como hace `tests/pantalla.test.js`) en Node o en un navegador con Playwright y dibujar en un canvas con las imágenes de `gdevelop/arte/`. Mandale captura o video (mp4) y podés dejar la captura en `docs/capturas/`.
- Si un dibujo no está en los recursos, GDevelop muestra un cuadrado con una "G": `pantalla.test.js` chequea que eso no pase.
- La partida queda guardada en el navegador: para ver algo desde cero, el botón **Reset**. `x1/x2/x5` acelera el juego.

## Arte

- **Estilo:** caricatura **chibi** (cabeza grande, ojos enormes, colores vivos, contorno marrón grueso). Todo temático de abejas, bichos y jardín.
- Ella genera los dibujos **gratis con Gemini** (le pasás los prompts; mejor en español, un chat nuevo por hoja). Vos sacás el fondo blanco, recortás, alineás y lo ponés en el repo.
- **Limpieza obligatoria:** sin bordes blancos (ella dice que "parece pegado"). Comer el blanco pegado al borde, suavizar el borde, y los efectos de luz con "color a transparente".
- **Contorno negro:** todo personaje nuevo (y sus cuadros de animación) lleva un contorno negro de ~2 px alrededor de la silueta: `python tools/arte/contorno.py archivos.png`.
- Los PNG van en `gdevelop/arte/` (fondos grandes en JPG). Se dibujan a escala, normalmente al doble del tamaño en pantalla.
- Personajes miran **a la derecha**; bichos y jefes **a la izquierda**. Pies abajo del lienzo.

### Nombres de archivo (el build los lee por el nombre)

- Skins: `abeja_base.png`, `abeja_aventurera.png`, `abeja_<mago|arquero|espadachin>.png`, `abeja_<clase>_<luz|oscuridad>_<50|70|100|150|200|despertar>.png` (320x320, pies abajo). Los viejos `abeja_<clase>_15/30/70.png` no se usan: ella no los quiere.
- Bichos: `monstruo_01..20.png` (menores) y `jefe_01..10.png`. Cada zona X tiene una pareja de menores, `monstruo_X` y `monstruo_X+10` (uno de cerca y uno de lejos, se turnan en la oleada), y un jefe. Los de lejos están en `A_DISTANCIA` de `src/pantalla.js`; los que vuelan, en `VUELAN`. Cuadros: `arte/animacion/bichos/` con `tools/arte/grilla_bicho.py` (y `bicho_quieto.py` para el dibujo quieto). Jefe de la mazmorra del Oso Mielero: `jefe_oso.png` y sus cuadros `animacion/bichos/joso_<caminar|golpe>_0..7.png` (mira a la DERECHA, escapando de la abeja, pedido de Agustin; corre asustado todo el tiempo; listos para cuando tenga pelea). Fondos de pelea `fondo_mapa_01..10.jpg` (702 de alto, empalman a lo ancho).
- Íconos: `habilidad_01..38.png`, `companero_01..61.png` (224, número = fila en la planilla), `companero_pelea_NN.png` (sin marco), `efecto_<nombre>.png` (efectos de habilidades y tiros).
- Equipo: `gdevelop/arte/equipo/equipo_<pieza>_<rareza 01-12>_<letra>.png` y `arma_<familia>_<rareza>_<letra>.png` (128 px). Familias de arma: aguijón (abeja y aventurera), mago, arquero, espadachín, y cada clase `_luz` / `_oscuridad`.

### Animación de personajes: por CUADROS

Decisión de ella: **de ahora en más todo se anima por cuadros de Gemini** (no por piezas). Las skins que todavía están por piezas (base, aventurera, clases de 30, mago luz 50/70) se van pasando a cuadros de a una.

Por cada skin, 3 cosas (prompts en `docs/arte/prompts_animacion_cuadros.md`):
1. **Quieto**: un video de Gemini; se saca un loop de ~2,3 s a 12 fps → `abeja_<skin>_quieto_00..NN.png`.
2. **Golpe**: grilla 4x2 de 8 cuadros → `abeja_<skin>_golpe_0..7.png` (se pasan en orden 1,2,3,4,4,5,6,7; el tiro sale a los 3/12 s).
3. **Caminar**: grilla 4x2 de 8 cuadros en loop → `abeja_<skin>_caminar_0..7.png`.

Cada cuadro: 320x320, fondo transparente, alineado a la skin por los pies, con contorno negro. Además un `manos.json` con la posición del puño en cada cuadro (para que el arma siga la mano). Para meterlos al repo: `python tools/arte/cuadros_al_repo.py CARPETA` (los achica a 224 px con paleta y actualiza `MANOS` en `src/pantalla.js`), después build y tests. Desde dic 2026 **todas** las skins (base, aventurera y las 3 clases con luz y oscuridad) están en cuadros. Los cuadros tienen prioridad sobre las piezas.

**Solo la skin en uso queda cargada** (pedido de Agustin): los cuadros NO van dentro de ningún Sprite (si no, GDevelop los carga todos al empezar, ~380 MB). `build_project.py` escribe la tabla `gdjs.abeja.CUADROS_SKINS` (cuántos cuadros tiene cada skin) y los Sprites `SprAbeja` / `SprJIAbeja` tienen una animación `v` vacía; `U.cuadrosSkin` (comun.js) carga los cuadros de la skin actual y suelta los de la anterior, y `U.ponerCuadro` le pone al Sprite el dibujo del cuadro. Mientras cargan se ve la skin quieta. No uses "quitar recursos sin usar" en GDevelop: borraría los cuadros.

## Sonido y música

- Archivos en `gdevelop/sonido/<nombre>.mp3` (el build los suma solo y escribe `gdjs.abeja.SONIDOS`). Si falta uno, no suena nada.
- Lista de todos los sonidos, herramienta gratis y prompt de cada uno: `docs/sonido/lista_sonidos.md`. Se hace de a una tanda.
- Solo herramientas gratis que dejen vender el juego: jfxr (dentro de GDevelop), Kenney (CC0) y Stable Audio Open en Hugging Face. **No** MusicGen (no comercial) ni Suno/Udio gratis.
- Código: `U.sonido(rs, nombre)` y la música de cada pantalla en `U.SONIDO` (`src/comun.js`). Solo suena la abeja (tiro, habilidades, poder), la música y la interfaz: **bichos, jefes y compañeros no tienen sonido**, ni tocar botones (pedido de ella). Ella genera sus propios sonidos: **no** poner sonidos de prueba hechos con código (no le gustaron).

## Cosas que ella ya decidió (no las cambies sin preguntar)

- La pantalla Juego tiene la misma distribución que LoM; pelea de costado en la mitad de arriba (abeja a la izquierda).
- Sin franja oscura detrás del cartel "Normal X-Y": el texto se lee por su borde negro.
- Sin cara de dolor al recibir daño; sin tinte rojo (en GDevelop el tinte multiplica y ensucia el color): el golpe se marca con parpadeo.
- El farmeo después de perder con el jefe da **solo oro** (aunque la simulación se trabe un poco ahí).
- En el personaje se ve solo el arma.
- La barra de abajo tiene 5 íconos: Compañeros, Cámara de Mazmorras (entre Compañeros y Clase, lugar que marcó ella), Clase, Pueblo (entre Clase y Tienda, lugar que marcó ella) y Tienda. Sin cuadrado de fondo en el ícono de la pantalla abierta. El jefe infinito se entra desde el Pueblo. A Habilidades se entra desde la pestaña Habilidad de Clase. No hay botón "Pelea": tocar de nuevo el ícono de la pantalla abierta vuelve a Juego.

## Flujo de PR

1. Partí del `main` más nuevo, en una rama nueva.
2. Hacé el cambio, `python tools/build_project.py` y las pruebas. Commiteá también `gdevelop/game.json`.
3. Si el PR choca con `main` en `game.json`, no lo arregles a mano: traé `main`, resolvé los `src/` y volvé a correr el build.
4. PR con título y descripción **en español simple**: qué cambia para ella en el juego, qué supuestos hiciste y cómo probarlo ("abrí el juego con el link del README, tocá la colmena…"). Si es visual, sumá captura o video.
5. Ella revisa y mergea. Después abre de nuevo el juego desde el link.
6. Si ella edita algo directo en GDevelop, tiene que pasarte una copia ("Descargar una copia", .zip) antes de que cambies cosas, porque el build pisa `game.json`.
