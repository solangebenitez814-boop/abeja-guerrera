# Sonido y música de Abeja Guerrera

**Regla de Agustin (18-dic):** solo suena la abeja (su tiro, sus habilidades y su poder), la música y la interfaz.
Los bichos, los jefes y los compañeros **no tienen sonido** (ni al pegar, ni al recibir, ni al morir). Tocar botones o abrir ventanas tampoco suena.

Lista de todos los sonidos del juego, con qué herramienta gratis hacer cada uno y el texto (prompt) para pedirlo.
Vamos **de a una tanda**. Cada archivo va en `gdevelop/sonido/` con el nombre exacto de la tabla: el juego lo toca solo.
Si un sonido todavía no está, no suena nada (no hay error).

## Herramientas gratis que dejan vender el juego (revisado el 17-dic-2026)

| Herramienta | Para qué | Licencia | Cómo se usa |
|---|---|---|---|
| **jfxr** (viene dentro de GDevelop) | Efectos cortos estilo juego: golpes, monedas, botones, explosiones | Gratis; el sonido que armás es tuyo | En GDevelop: Recursos → agregar sonido → "Crear con jfxr". Tiene botones de ejemplo (Coin, Hit, Explosion, Powerup) que se tocan y se ajustan. [Guía](https://wiki.gdevelop.io/gdevelop5/all-features/audio/using-jfxr) |
| **Kenney** (kenney.nl) | Packs de efectos y jingles listos | **CC0**: libre para todo, sin poner créditos | Bajar el pack, escuchar, elegir. Packs útiles: [Interface Sounds](https://kenney.nl/assets/interface-sounds), [UI Audio](https://kenney.nl/assets/ui-audio), [Music Jingles](https://kenney.nl/assets/music-jingles) (85 jingles), Impact Sounds, RPG Audio |
| **Stable Audio Open** (en Hugging Face) | Efectos con IA y loops de música de hasta 47 s | Stability AI Community License: uso comercial **gratis** mientras el juego facture menos de US$ 1 millón por año; lo que sale es tuyo ([licencia](https://stability.ai/license)) | Entrar a huggingface.co/spaces, buscar "Stable Audio Open", escribir el prompt (en inglés sale mejor), Generate y bajar el audio |

**No usar** para el juego (no dejan uso comercial gratis):
- **MusicGen** (Meta): el modelo tiene licencia CC-BY-NC, o sea "no comercial" ([ficha del modelo](https://facebookresearch.github.io/audiocraft/model_cards/MUSICGEN_MODEL_CARD.html)).
- **Suno / Udio** con plan gratis: el plan gratis no deja vender lo que sale.
- La página stableaudio.com con plan gratis: el uso comercial es de los planes pagos. Usar la versión abierta de Hugging Face.

## Cómo pasarme los sonidos

Subilos al chat (mp3, wav u ogg, como salgan). Yo los recorto, les saco el silencio, los igualo de volumen, los paso a
mp3 (suena en todos los celulares) y los pongo con el nombre que va.

Consejo para Stable Audio: generá 3 o 4 por prompt y quedate con el mejor. Si sale muy largo, no importa: yo lo corto.

---

## Tanda 1: la pelea de la pantalla Juego (el juego ya los toca apenas estén los archivos)

El juego ya sabe cuándo tocar cada uno. Falta generarlos (Agustin quiere hacer los suyos: sin sonidos de prueba hechos con código).

| Archivo | Cuándo suena | Herramienta | Prompt (Stable Audio) |
|---|---|---|---|
| `disparo` | Sale el tiro de la abeja | jfxr (Laser/Shoot) | `cute small magic shot, short pew, cartoon game sound effect, no music` |
| `monedas` | Caen las monedas (supuesto mío: es el premio, no el bicho) | jfxr (Coin) o Kenney | `gold coins clinking, small coin pickup, bright, short game sound effect` |
| `colmena_abre` | Tocás la colmena y sale un ítem | Stable Audio | `wooden beehive shakes with buzzing bees then a soft magic poof of honey smoke, short game sound effect` |
| `item_raro` | Sale un ítem Épico o mejor | Stable Audio | `magical sparkle reveal, rare item shine, rising chimes, fantasy game sound effect` |
| `equipar` | Equipás el ítem | Kenney RPG Audio | `equip armor, light metal clink and leather, short game sound effect` |
| `vender` | Vendés el ítem: **usa el mismo sonido que `monedas`** (pedido de Agustin) | — | — |
| `nivel_sube` | La abeja sube de nivel | Kenney Music Jingles | `level up fanfare, short bright cheerful chiptune jingle, 2 seconds` |
| `victoria` | Le ganás al jefe | Kenney Music Jingles | `victory fanfare, short happy orchestral jingle, cartoon fantasy game, 3 seconds` |
| `derrota` | Perdés con el jefe | Kenney Music Jingles | `defeat jingle, sad descending notes, cartoon game over, short, 3 seconds` |

## Tanda 2: música (lo que sigue)

Loops que se repiten sin corte. Generá de 30 a 47 s; yo los empalmo para que el final se una con el principio.
La música sigue sonando al cambiar de pantalla si es la misma.

| Archivo | Dónde suena | Prompt (Stable Audio) |
|---|---|---|
| `musica_pelea` | Pantalla Juego y toda pantalla que no tenga música propia. **Ya está** (de Agustin, x0,8) | `cheerful adventure loop for a cute idle RPG mobile game, light orchestra with marimba, pizzicato strings and flute, garden and bees theme, 110 BPM, seamless loop, no vocals` |
| `musica_jefe` | Pelea contra el jefe de cada etapa y las peleas de mazmorra (Caza del Oso, Tesoro de las Termitas, Escarabajo Infinito). **Ya está** (de Agustin) | `energetic boss battle loop for a cute fantasy mobile game, drums, staccato strings and brass, tense but fun, 140 BPM, seamless loop, no vocals` |
| `musica_menu` | Tienda, Compañeros, Habilidades, Clase, Mapa, Mazmorras | `calm cozy menu music, soft music box and acoustic guitar, warm and happy, 90 BPM, seamless loop, no vocals` |
| `musica_pueblo` | Pueblo, Centro de Tecnología y Mina (mientras no haya `musica_mina`). **Ya está** (de Agustin) | `peaceful village theme for a cute fantasy game, accordion, flute and light percussion, sunny meadow, 100 BPM, seamless loop, no vocals` |
| `musica_mina` | Mina de las Termitas | `mysterious underground cave music, plucked bass, wooden percussion, dripping water ambience, playful, 95 BPM, seamless loop, no vocals` |

## Tanda 3: otras pantallas (más adelante)

| Archivo | Cuándo suena | Herramienta | Prompt (Stable Audio) |
|---|---|---|---|
| `mision_cobrar` | Cobrás una misión | Kenney | `reward collected, happy chime, short game sound effect` |
| `diamantes` | Ganás diamantes | jfxr (Powerup) | `crystal gems sparkle, glassy chime, short game sound effect` |
| `evolucion` | La abeja cambia de clase | Stable Audio | `magical transformation, rising shimmer and choir swell ending in a bright burst, fantasy game sound effect` |
| `habilidad` | Cualquier habilidad que no tenga sonido propio ni de su molde. **Ya está** (de Agustin) | Stable Audio | `magic spell cast, sparkly whoosh, short fantasy game sound effect` |
| `habilidad_disparo` | Habilidad molde disparo. **No hace falta**: usa el mismo sonido que el tiro de la abeja (`disparo`, pedido de Agustin) | jfxr | `magic projectile whoosh, short game sound effect` |
| `habilidad_lluvia` | Habilidad molde lluvia. **Ya está** (Freesound 815621, de Agustin) | Stable Audio | `rain of magic arrows falling, multiple whooshes and small impacts, game sound effect` |
| `habilidad_enjambre` | Habilidad molde enjambre (5 s). **Ya está** (Freesound 525076, de Agustin; la Guardia de Zánganos tiene `habilidad_26` de 10 s) | Stable Audio | `swarm of cartoon bees buzzing fast, whoosh past, game sound effect` |
| `habilidad_piso` | Habilidad molde piso | Stable Audio | `magic circle on the ground, rumble and sparkle, game sound effect` |
| `habilidad_rayo` | Habilidad molde rayo | Stable Audio | `magic beam laser, energy charge and zap, fantasy game sound effect` |
| `habilidad_onda` | Habilidad molde onda. **Ya está** (Freesound 880777, de Agustin) | Stable Audio | `magic shockwave blast, deep whoosh pulse, game sound effect` |
| `habilidad_aura` | Habilidad molde aura | Stable Audio | `magic aura power up, warm shimmering hum rising, game sound effect` |
| `habilidad_exotica` | Las 11 habilidades Exóticas | Stable Audio | `legendary magic spell, huge sparkling explosion with choir, epic fantasy game sound effect` |
| `habilidad_01` … `habilidad_38` | (opcional) una habilidad con su sonido propio: el número es el de su ícono | La que quieras | — |
| `poder` | Poder del personaje (en todas las peleas) | Stable Audio | `powerful special attack, charge up then big magic blast, fantasy game sound effect` |
| `gacha_tirada` | Tirás en la tienda | Stable Audio | `gacha machine spin, mechanical crank and rattling capsules, cute game sound effect` |
| `gacha_mitico` | Sale Mítico o mejor | Stable Audio | `legendary item reveal, epic magical burst with choir and bells, fantasy game sound effect` |
| `cueva_abre` | Se abre una cueva de la mina | Stable Audio | `rocky cave entrance opening, stones sliding and rumble, game sound effect` |
| `ambar_golpe` | El pico pega en la mena. **Ya está** (de Agustin) | Kenney Impact | `pickaxe hitting rock, stone clink, short game sound effect` |
| `ambar_roto` | Se rompe la mena (con el pico o la dinamita). **Ya está** (de Agustin) | Stable Audio | `rock breaking apart, crumbling stones and crystal shards, game sound effect` |
| `dinamita` | Explota la dinamita. **Ya está** (de Agustin) | jfxr (Explosion) | `cartoon dynamite explosion, boom with debris, game sound effect` |
| `jackpot` | ¡JACKPOT! del Oso. **Ya está** (de Agustin) | Kenney Music Jingles | `jackpot win, slot machine bells and coins shower, cheerful fanfare, game sound effect` |
| `ambar` | Ganás ámbar | jfxr (Coin) | `amber gem pickup, warm glassy chime, short game sound effect` |
| `investigar` | Empieza una investigación en Tecnología | Kenney | `machine starts working, gears and soft beep, short` |
| `investigacion_lista` | Termina una investigación | Kenney | `task complete chime, positive ding, short` |

## Para Claude (cómo está armado)

- Archivos: `gdevelop/sonido/<nombre>.mp3` (también acepta .ogg y .wav). `tools/build_project.py` los suma como recursos de audio
  y escribe la tabla `gdjs.abeja.SONIDOS`. Los que empiezan con `musica_` se cargan como música.
- `U.sonido(rs, nombre, vol)` toca un efecto (con un mínimo entre repeticiones, tabla `U.SONIDO.cada`) y
  `U.musicaDeEscena(rs)` (lo llama `U.avanzar`) pone la música de cada pantalla (tabla `U.SONIDO.musica`).
  Volúmenes en `U.SONIDO` (src/comun.js). Prender/apagar: `U.cambiarSonido(rs, "efectos" | "musica", si)`, queda guardado.
- Cada habilidad busca primero su sonido propio (`habilidad_05`), después el de su molde y después `habilidad`.
- Para un sonido nuevo: recortar silencio, normalizar (`ffmpeg -af loudnorm`), mono 44,1 kHz, mp3 96 kbps (música: estéreo 128 kbps).
