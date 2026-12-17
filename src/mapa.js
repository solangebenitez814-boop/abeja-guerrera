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
const ZONAS = [[365, 1470], [470, 1300], [165, 1150], [440, 1010], [215, 775], [440, 690], [500, 420], [220, 440], [440, 230], [265, 115]];
const CAMINO = [ // puntos del camino de tierra dibujado entre la zona k y la k+1 (medidos sobre el dibujo)
  [[395, 1440], [370, 1405], [375, 1375], [410, 1335], [440, 1305]],
  [[400, 1290], [330, 1280], [290, 1235], [265, 1195], [225, 1165]],
  [[230, 1165], [275, 1185], [300, 1130], [310, 1075], [340, 1030], [395, 1012]],
  [[380, 990], [335, 955], [285, 920], [240, 895], [195, 880], [150, 850], [150, 810], [185, 785]],
  [[270, 765], [330, 735], [380, 712]],
  [[370, 665], [300, 630], [250, 600], [265, 545], [330, 500], [420, 462]],
  [[430, 430], [330, 445]],
  [[320, 445], [425, 425], [445, 370], [415, 330], [345, 300], [285, 282], [268, 250], [305, 225], [370, 228]],
  [[370, 228], [320, 212], [305, 175], [285, 140]],
];
const MAPA = ["Normal", "Medio", "Difícil", "HARD", "Infierno 1", "Infierno 2", "Infierno 3", "Infierno 4", "Infierno 5", "Infinito"];

const bloque = Math.floor((g.etapa - 1) / 10);         // 0 = Normal 1-x, 1 = Normal 2-x …
const grupoActual = bloque % 10 + 1, dificultad = Math.floor(bloque / 10);

// Viaje: la abeja corre de una zona a la siguiente (lo arma la pelea al pasar el X-10)
const V = estado.viaje;
const QUIETA = 0.5, VELOCIDAD = 170, LLEGO = 0.9; // px por segundo por el camino
let puntoAbeja = ZONAS[grupoActual - 1], mirandoIzq = false, saltito = 0, corriendo = false;
if (V) {
  V.t += dt;
  const ruta = [ZONAS[V.de - 1]].concat(V.a === V.de + 1 ? CAMINO[V.de - 1] : []).concat([ZONAS[V.a - 1]]);
  const largos = [];
  let total = 0;
  for (let k = 1; k < ruta.length; k++) { const l = Math.hypot(ruta[k][0] - ruta[k - 1][0], ruta[k][1] - ruta[k - 1][1]); largos.push(l); total += l; }
  const CORRE = Math.max(1.5, total / VELOCIDAD); V.corre = CORRE;
  const avance = Math.max(0, Math.min(1, (V.t - QUIETA) / CORRE));
  const suave = avance * avance * (3 - 2 * avance);
  let d = suave * total, k = 0;
  while (k < largos.length - 1 && d > largos[k]) { d -= largos[k]; k++; }
  const f = largos[k] ? d / largos[k] : 1;
  puntoAbeja = [ruta[k][0] + (ruta[k + 1][0] - ruta[k][0]) * f, ruta[k][1] + (ruta[k + 1][1] - ruta[k][1]) * f];
  mirandoIzq = ruta[k + 1][0] < ruta[k][0] - 2;
  if (avance > 0 && avance < 1) { corriendo = true; saltito = Math.abs(Math.sin(V.t * 14)) * 6; }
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
const abiertas = V && V.t < QUIETA + (V.corre || 2) ? V.de : grupoActual;
ZONAS.forEach(function (z, i) {
  const x = z[0], y = z[1] + oy, abierta = i + 1 <= abiertas, actual = i + 1 === abiertas;
  const t = textos[i];
  if (t) {
    U.centrarEn(t, (i + 1) + "-1", x, y + 26);
    const a = t.getAABB();
    U.rect(pintor, a.min[0] - 12, a.min[1] - 4, a.max[0] + 12, a.max[1] + 4, actual ? "200;120;20" : "30;25;30", actual ? 235 : 200);
    U.ponerColor(t, abierta ? "255;255;255" : "150;150;150");
  }
  if (candados[i]) U.mostrar(candados[i], false); // sin candados (pedido de Macarena): las que faltan solo con el cartel gris
});
for (let i = ZONAS.length; i < textos.length; i++) U.mostrar(textos[i], false);

// la abeja (con la skin actual), parada en su zona o corriendo por el camino.
// La abeja base va en piezas como en la pelea: aletea y mueve las piernas al correr (pedido de Macarena).
{
  const abeja = obj("SprMapaAbeja"), alas = obj("SprMapaAlas"), brazo = obj("SprMapaBrazo");
  const piernas = [obj("SprMapaPiernaAtras"), obj("SprMapaPiernaAdelante")];
  const skin = j.skinAbeja(), enPiezas = skin === "base" && !!alas && !!brazo && !!piernas[0] && !!piernas[1];
  if (abeja) {
    const anim = enPiezas ? "cuerpo" : skin;
    if (abeja.__skin !== anim) {
      abeja.__skin = anim;
      const probar = enPiezas ? ["cuerpo", "base"] : [skin].concat(j.skinsAlternativas ? j.skinsAlternativas() : []).concat(["base"]);
      for (let k = 0; k < probar.length; k++) { abeja.setAnimationName(probar[k]); if (abeja.getAnimationName() === probar[k]) break; }
    }
    const tiempo = estado.tiempoMapa = (estado.tiempoMapa || 0) + dt;
    const TAM = 100, base = TAM / 320, dir = mirandoIzq ? -1 : 1;
    const paso = tiempo * 15, pisa = corriendo ? Math.abs(Math.sin(paso)) : 0;
    const aplasta = corriendo ? 0.07 * (1 - pisa) : 0.02 * Math.sin(tiempo * 3);
    const sx = base * (1 + aplasta), sy = base * (1 - aplasta);
    const giro = corriendo ? dir * (7 + Math.sin(paso) * 3) : 0, g0 = giro * Math.PI / 180;
    const fx = puntoAbeja[0], fy = puntoAbeja[1] + oy - saltito;
    const rot = function (vx, vy, a) { return [vx * Math.cos(a) - vy * Math.sin(a), vx * Math.sin(a) + vy * Math.cos(a)]; };
    const punto = function (px, py) { const v = rot(dir * (px - 160) * sx, (py - 318) * sy, g0); return [fx + v[0], fy + v[1]]; };
    const poner = function (spr, ang, px, py) { // pieza de 320x320 girada "ang" grados alrededor de (px, py), espejada si va a la izquierda
      if (!spr) return;
      U.mostrar(spr, true);
      const P = punto(px, py), a2 = g0 + dir * ang * Math.PI / 180, v = rot(dir * (160 - px) * sx, (160 - py) * sy, a2);
      if (spr.setScaleX) { spr.setScaleX(sx); spr.setScaleY(sy); } else spr.setScale(sx);
      if (spr.flipX) spr.flipX(dir < 0);
      spr.setX(P[0] + v[0] - 160 * sx); spr.setY(P[1] + v[1] - 160 * sy);
      if (spr.setAngle) spr.setAngle(giro + dir * ang);
    };
    poner(abeja, 0, 160, 160);
    [alas, brazo].concat(piernas).forEach(function (p) { U.mostrar(p, enPiezas); });
    if (enPiezas) {
      const aleteo = (1 - Math.cos(tiempo * (corriendo ? 36 : 24))) / 2 * 12; // aletea (más rápido corriendo)
      const zancada = corriendo ? Math.sin(paso) * 26 : 0;                    // una pierna adelante y la otra atrás
      poner(alas, aleteo, 139, 186);
      poner(piernas[0], -zancada, 123, 262);
      poner(piernas[1], zancada, 188, 262);
      poner(brazo, corriendo ? -Math.sin(paso) * 18 : 0, 196, 198);           // el brazo se balancea al correr
    }
  }
}

// título con la dificultad, y la X para volver (no durante el viaje)
U.centrarEn(obj("TxtMapaTitulo"), "Mapa · " + MAPA[Math.min(dificultad, MAPA.length - 1)], 360, 34);
U.mostrar(btnVolver, !V);
if (!V) { U.centrarEn(btnVolver, "X", 682, 34); if (!U.cerrarX(runtimeScene, 682, 34, 60, btnVolver)) U.fondoBoton(pintor, btnVolver, true, "255;209;26"); }
else U.ocultarCerrarX(runtimeScene);
