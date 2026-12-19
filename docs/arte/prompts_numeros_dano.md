# Prompts: números de daño y palabras (Crítico, Combo, Contraataque…)

Pedido de Agustin (19-dic): los números de daño de ahora (letra común) no le convencen. Los hacemos con Gemini.

## Cómo pedirlo

1. Un **chat nuevo de Gemini para cada hoja** (son 6 hojas de números + 1 de palabras).
2. Pegá el **texto común** y abajo la **línea de esa hoja**.
3. Pasame la imagen tal cual sale. Yo saco el fondo, corto cada número y los pongo en el juego.

## Texto común de los NÚMEROS (pegalo siempre)

```
Hacé una hoja de números para un juego de celular en estilo caricatura chibi (colores vivos, dibujo prolijo).
Los números del 0 al 9 en UNA SOLA FILA, en orden: 0 1 2 3 4 5 6 7 8 9, y al final el signo +.
- Letra de juego, muy gruesa, redondeada y un poquito inclinada, como los números de daño de los juegos de rol.
- Cada número con un contorno grueso oscuro alrededor y un brillito arriba (como caramelo o miel).
- Todos del mismo alto y bien separados entre sí, sin tocarse.
- Fondo blanco liso, sin sombras, sin nada más.
- Sin letras, sin dibujos, sin marco.
```

## Línea de cada hoja

| Hoja | Para qué | Línea |
|---|---|---|
| numeros_blanco | daño normal de la abeja | `Color: blanco con un poco de crema, contorno marrón oscuro.` |
| numeros_critico | golpe crítico (más grande) | `Color: rojo fuerte con brillo naranja, contorno blanco crema bien grueso.` |
| numeros_dorado | habilidades y poder | `Color: dorado miel con brillo amarillo, contorno marrón oscuro.` |
| numeros_celeste | compañeros y clon | `Color: celeste claro, contorno azul oscuro.` |
| numeros_bicho | daño que hacen los bichos | `Color: rojo oscuro, contorno negro.` |
| numeros_verde | curación | `Color: verde lima brillante, contorno verde oscuro.` |

## Hoja de PALABRAS

```
Hacé una hoja de palabras para un juego de celular en estilo caricatura chibi (colores vivos, dibujo prolijo).
Escribí estas 5 palabras, una abajo de la otra, bien separadas, en este orden:
CRÍTICO
COMBO
CONTRAATAQUE
ESQUIVA
ATURDIDO
- Letra de juego, muy gruesa, redondeada y un poquito inclinada, con contorno grueso.
- CRÍTICO en rojo con brillo naranja; COMBO en naranja dorado; CONTRAATAQUE en violeta; ESQUIVA en celeste; ATURDIDO en amarillo.
- Cada palabra con un brillito arriba, como caramelo o miel. Las letras bien escritas, sin errores.
- Fondo blanco liso, sin sombras, sin dibujos, sin marco.
```

## Después (lo hago yo)

- Sacar el fondo blanco, cortar cada número (`num_<hoja>_0..9.png`, `num_<hoja>_mas.png`) y cada palabra (`palabra_<critico|combo|contraataque|esquiva|aturdido>.png`).
- Dibujarlos con Sprites en lugar del texto, con el mismo movimiento de ahora (salen grandes, se achican, suben y se desvanecen).
