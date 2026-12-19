# Prompts: fondos de pelea con más piso para caminar

Pedido de Agustin (19-dic): en LoM el lugar donde caminan los bichos es más ancho. Rehacemos los 10 fondos de pelea
(`fondo_mapa_01..10.jpg`) usando los de ahora como referencia, para que Gemini deje un piso grande y libre.

## Cómo pedirlo

1. Abrí un **chat nuevo de Gemini para cada fondo** (si no, mezcla los anteriores).
2. Adjuntá el fondo de ahora (`fondo_mapa_NN.jpg`, están en `referencias.zip`).
3. Pegá el **texto común** y abajo la **línea de ese fondo**.
4. Si sale cuadrado o vertical, pedile: "Hacela más ancha, el doble de ancha que de alta".
5. Pasame la imagen tal cual sale: yo la recorto al tamaño, la emparejo en los bordes y la pongo en el juego.

## Texto común (pegalo siempre)

```
Usá la imagen adjunta como referencia. Es el fondo de pelea de un juego para celular en estilo caricatura chibi
(colores vivos, contorno marrón, dibujo prolijo). Quiero una versión mejorada del MISMO lugar, con el mismo estilo,
los mismos colores y los mismos elementos, pero con la escena reacomodada así:

- Imagen horizontal muy ancha: el doble de ancha que de alta.
- Vista de costado, un poquito desde arriba, como un escenario de teatro.
- La MITAD DE ABAJO de la imagen (desde un poco arriba del medio hasta abajo) es un PISO GRANDE, PLANO Y LIBRE donde
  caminan y pelean los personajes. Se tiene que notar la profundidad: el piso se ve ancho desde adelante hacia atrás.
- Encima del piso NO va nada que tape: ni piedras grandes, ni plantas altas, ni cajas, ni charcos grandes, ni caminos
  que cambien de altura. Solo detalles chiquitos y planos pintados en el piso (pastito corto, piedritas, hojitas).
- Los elementos característicos del lugar van ATRÁS del piso, en la franja del medio de la imagen, un poco más chicos.
- Arriba de todo, el cielo o el techo del lugar, simple (ahí van los botones del juego).
- Abajo de todo, una franja finita del borde del piso (tierra o piedra) como en la referencia.
- El borde izquierdo y el borde derecho tienen que poder pegarse uno al lado del otro sin que se note el corte
  (la imagen se repite de costado mientras la abeja camina).
- Sin personajes, sin bichos, sin animales, sin texto, sin letras, sin marco.
```

## Línea de cada fondo (va abajo del texto común)

| Fondo | Línea |
|---|---|
| 01 | `Lugar: pradera de primavera con un termitero de tierra grande atrás, colinas verdes y flores. Piso: pasto corto verde con florcitas chiquitas.` |
| 02 | `Lugar: desierto con ruinas antiguas de piedra, un cactus y huesos atrás. Piso: arena lisa y clara, con alguna piedrita y huesito chiquito.` |
| 03 | `Lugar: bosque de bambú con una casita japonesa, cerezos en flor, faroles y un puentecito rojo atrás. Piso: camino de tierra ancho con piedras planas y pastito en los costados.` |
| 04 | `Lugar: cueva verde con raíces colgando, hongos que brillan y un lago atrás. Piso: roca lisa y musgo, con algún hongo chiquito pintado.` |
| 05 | `Lugar: campo de trigo con torres de vigilancia de madera, banderas verdes y bolsas de arena atrás (las trincheras van atrás, no en el piso). Piso: tierra seca y lisa con un poco de paja.` |
| 06 | `Lugar: mesa de costura gigante con carreteles de hilo, tijeras, dedal, agujas y botones atrás, y una tela a cuadros roja de fondo. Piso: un mantel de retazos grande y liso, con algún botón chiquito pintado.` |
| 07 | `Lugar: granja al atardecer con un granero rojo, cercas de madera, fardos de paja y bolitas de estiércol atrás. Piso: tierra lisa de corral con un poco de paja.` |
| 08 | `Lugar: bosque soleado con árboles grandes de tronco claro (con cigarras pegadas en los troncos) y un sol fuerte atrás. Piso: pasto seco amarillo y liso con alguna ramita chiquita.` |
| 09 | `Lugar: jardín de noche con una luna roja enorme, faroles, un arco de rosas oscuras y niebla violeta atrás. Piso: patio grande de baldosas de piedra oscura, liso.` |
| 10 | `Lugar: castillo oscuro flotando en el espacio, con galaxias violetas, cristales violetas y rocas flotando atrás. Piso: plataforma grande de baldosas de piedra, lisa, con alguna grieta violeta chiquita.` |

## Después (lo hago yo)

- Recortar a 702 de alto y el ancho que salga (hoy 1318 a 1418), emparejar los bordes para que el loop no se note.
- Actualizar `ANCHO_FONDO` en `src/pantalla.js`, build y vista previa con la abeja y los bichos encima.
