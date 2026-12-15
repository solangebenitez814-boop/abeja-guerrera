// =====================================================================
// PANTALLA "Mapa" (mapa del mundo, como el de Legend of Mushroom; dibujo de Macarena).
// 10 zonas = los 10 grupos de cada dificultad (Normal 1-1 … 10-10): mismo fondo y jefe que en la pelea.
// Cartel "X-1" en cada zona, candado en las que todavía no llegaste, la abeja parada en la zona actual.
// Al pasar el X-10 se abre solo: la abeja corre por el camino a la zona siguiente y vuelve a la pelea.
// También se abre tocando el cartel "Normal X-Y" de la pelea (la X de arriba vuelve).
// El dibujo mide 720 x 1521: se arrastra para arriba y abajo.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };

U.avanzar(runtimeScene); // la pelea sigue mientras mirás el mapa
const dt = Math.min(0.25, runtimeScene.getTimeManager().getElapsedTime() / 1000);

const ALTO = 1521;
// Dónde está cada zona en el dibujo (pie de la abeja) y por dónde va el camino hasta la siguiente
const ZONAS = [[270, 1446], [496, 1265], [165, 1126], [470, 992], [207, 739], [455, 640], [548, 398], [207, 413], [455, 181], [240, 88]];
const CAMINO = [ // puntos intermedios del camino entre la zona k y la k+1
  [[380, 1360], [460, 1280]],
  [[340, 1200], [220, 1160]],
  [[220, 1080], [300, 1000], [400, 990]],
  [[380, 880], [210, 840], [200, 760]],
  [[320, 680], [420, 660]],
  [[440, 560], [480, 480]],
  [[420, 430], [300, 430]],
  [[300, 360], [400, 240]],
  [[360, 140], [280, 100]],
];
const MAPA = ["Normal", "Medio", "Difícil", "HARD", "Infierno 1", "Infierno 2", "Infierno 3", "Infierno 4", "Infierno 5", "Infinito"];

const bloque = Math.floor((g.etapa - 1) / 10);         // 0 = Normal 1-x, 1 = Normal 2-x …
const grupoActual = bloque % 10 + 1, dificultad = Math.floor(bloque / 10);

// Viaje: la abeja corre de una zona a la siguiente (lo arma la pelea al pasar el X-10)
const V = estado.viaje;
const QUIETA = 0.5, CORRE = 2.4, LLEGO = 0.9;
let puntoAbeja = ZONAS[grupoActual - 1], mirandoIzq = false, saltito = 0;
if (V) {
  V.t += dt;
  const ruta = [ZONAS[V.de - 1]].concat(V.a === V.de + 1 ? CAMINO[V.de - 1] : []).concat([ZONAS[V.a - 1]]);
  const largos = [];
  let total = 0;
  for (let k = 1; k < ruta.length; k++) { const l = Math.hypot(ruta[k][0] - ruta[k - 1][0], ruta[k][1] - ruta[k - 1][1]); largos.push(l); total += l; }
  const avance = Math.max(0, Math.min(1, (V.t - QUIETA) / CORRE));
  const suave = avance * avance * (3 - 2 * avance);
  let d = suave * total, k = 0;
  while (k < largos.length - 1 && d > largos[k]) { d -= largos[k]; k++; }
  const f = largos[k] ? d / largos[k] : 1;
  puntoAbeja = [ruta[k][0] + (ruta[k + 1][0] - ruta[k][0]) * f, ruta[k][1] + (ruta[k + 1][1] - ruta[k][1]) * f];
  mirandoIzq = ruta[k + 1][0] < ruta[k][0] - 2;
  if (avance > 0 && avance < 1) saltito = Math.abs(Math.sin(V.t * 14)) * 10;
  if (V.t > QUIETA + CORRE + LLEGO) { estado.viaje = null; estado.mapaScroll = undefined; return U.irA(runtimeScene, "Juego"); }
}

// ---------- Arrastre vertical (y la cámara sigue a la abeja durante el viaje) ----------
const scrollMaximo = ALTO - 1280;
if (estado.mapaScroll === undefined || V) estado.mapaScroll = puntoAbeja[1] - 700;
let toque = null;
{
  const entrada = runtimeScene.getGame().getInputManager();
  const xy = runtimeScene.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
  if (!V && entrada.isMouseButtonPressed && entrada.isMouseButtonPressed(0)) {
    if (!estado.arrastreMapa) estado.arrastreMapa = { y: xy[1], scroll: estado.mapaScroll, movio: false };
    const d = xy[1] - estado.arrastreMapa.y;
    if (Math.abs(d) > 12) estado.arrastreMapa.movio = true;
    if (estado.arrastreMapa.movio) estado.mapaScroll = estado.arrastreMapa.scroll - d;
  } else {
    const t = U.toque(runtimeScene);
    if (t && !(estado.arrastreMapa && estado.arrastreMapa.movio)) toque = t;
    estado.arrastreMapa = null;
  }
  if (!V && entrada.getMouseWheelDelta && entrada.getMouseWheelDelta()) estado.mapaScroll -= entrada.getMouseWheelDelta() / 2;
  estado.mapaScroll = Math.max(0, Math.min(scrollMaximo, estado.mapaScroll));
}
const oy = -estado.mapaScroll;

const btnVolver = obj("BtnVolver");
if (!V && toque && U.tocado(toque, btnVolver)) { estado.mapaScroll = undefined; return U.irA(runtimeScene, "Juego"); }

// ---------- Dibujo ----------
const fondo = obj("SprMapaFondo");
if (fondo) { fondo.setX(0); fondo.setY(oy); }
const pintor = obj("Dibujo");
const textos = todos("TxtZona"), candados = todos("SprMapaCandado");
// hasta qué zona llegaste en esta dificultad (durante el viaje, la nueva se abre cuando la abeja llega)
const abiertas = V && V.t < QUIETA + CORRE ? V.de : grupoActual;
ZONAS.forEach(function (z, i) {
  const x = z[0], y = z[1] + oy, abierta = i + 1 <= abiertas, actual = i + 1 === abiertas;
  const t = textos[i];
  if (t) {
    U.centrarEn(t, (i + 1) + "-1", x, y + 26);
    const a = t.getAABB();
    U.rect(pintor, a.min[0] - 12, a.min[1] - 4, a.max[0] + 12, a.max[1] + 4, actual ? "200;120;20" : "30;25;30", actual ? 235 : 200);
    U.ponerColor(t, abierta ? "255;255;255" : "150;150;150");
  }
  const c = candados[i];
  if (c) {
    U.mostrar(c, !abierta);
    if (!abierta) { const e = 34 / 105; c.setScale(e); c.setX(x - 105 * e / 2); c.setY(y - 60); }
  }
});
for (let i = ZONAS.length; i < textos.length; i++) U.mostrar(textos[i], false);

// la abeja (con la skin actual), parada en su zona o corriendo por el camino
const abeja = obj("SprMapaAbeja");
if (abeja) {
  const nombre = j.skinAbeja();
  if (abeja.__skin !== nombre) {
    abeja.__skin = nombre;
    const probar = [nombre].concat(j.skinsAlternativas ? j.skinsAlternativas() : []).concat(["base"]);
    for (let k = 0; k < probar.length; k++) { abeja.setAnimationName(probar[k]); if (abeja.getAnimationName() === probar[k]) break; }
  }
  const TAM = 96, e = TAM / 320, respira = V ? 0 : Math.sin((estado.tiempo || 0) * 3) * 2;
  abeja.setScale(e);
  if (abeja.flipX) abeja.flipX(mirandoIzq);
  abeja.setX(puntoAbeja[0] - TAM / 2); abeja.setY(puntoAbeja[1] + oy - TAM + 6 - saltito - respira);
}

// título con la dificultad, y la X para volver (no durante el viaje)
U.centrarEn(obj("TxtMapaTitulo"), "Mapa · " + MAPA[Math.min(dificultad, MAPA.length - 1)], 360, 34);
U.mostrar(btnVolver, !V);
if (!V) { U.centrarEn(btnVolver, "X", 682, 34); U.fondoBoton(pintor, btnVolver, true, "255;209;26"); }
