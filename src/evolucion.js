// =====================================================================
// PANTALLA "Evolucion" (Progreso de Evolución, como la de Legend of Mushroom).
// Árbol horizontal que se arrastra con el dedo: Abeja → Aventurera → 3 clases → luz u oscuridad
// → 50 / 70 / 100 / 150 / 200 / Despertar. Se ven SIEMPRE los 40 personajes (pedido de Macarena):
// los bloqueados oscurecidos y con candado; el actual sobre el pedestal dorado.
// Posiciones = maqueta aprobada (arte/evolucion_prueba.jpg, 2290 x 1280 px).
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };

U.avanzar(runtimeScene); // la pelea sigue mientras mirás el árbol

const ANCHO = 2290; // ancho del árbol
const S = 128;      // tamaño de cada personaje (los dibujos son de 320)
const FILAS = [250, 435, 620, 805, 990, 1175]; // dónde apoyan los pies (luz arriba y oscuridad abajo de cada clase)
const MEDIO = (FILAS[2] + FILAS[3]) / 2;
const CLASE_Y = [(FILAS[0] + FILAS[1]) / 2, (FILAS[2] + FILAS[3]) / 2, (FILAS[4] + FILAS[5]) / 2];
const FASE_X = [960, 1200, 1440, 1680, 1920, 2160];
const FASES = [50, 70, 100, 150, 200];
const CLASES = ["mago", "arquero", "espadachin"];
// Nombres cortos para el cartelito (el nombre largo está en la planilla, hoja Personajes)
const CORTOS = {
  mago_luz: ["Clérigo", "Sacerdote", "Sabio", "Obispo", "Soberano", "Azrael"],
  mago_oscuridad: ["Arcano", "Hechicero", "Archimago", "Vidente", "Nigromante", "Lucifer"],
  arquero_luz: ["Iniciado", "Consagrado", "Vigía", "Serafín", "Soberano", "Uriel"],
  arquero_oscuridad: ["Ballestero", "Acechador", "Nocturno", "del Abismo", "Cazador", "Belial"],
  espadachin_luz: ["Consagrado", "Caballero", "Paladín", "Templario", "Soberano", "Miguel"],
  espadachin_oscuridad: ["Berserker", "Bruto", "Segador", "Verdugo", "Devorador", "Azazel"],
};

// ---------- El árbol (se arma una sola vez): personajes, flechas y barras ----------
if (!estado.evoArbol) {
  const pj = [], flechas = [], barras = [];
  const PJ = A.BALANCE.personajes || [];
  const buscar = function (skin) { return PJ.find(function (f) { return f.skin === skin; }) || null; };
  const flecha = function (x0, y0, x1, y1) { flechas.push([x0, y0, x1, y1]); };
  const barra = function (x, y0, y1, hasta, ys) {
    barras.push([x, y0, y1]);
    ys.forEach(function (y) { flecha(x + 4, y - 14, hasta, y + 12); });
  };
  pj.push({ skin: "base", nombre: "Abeja", x: 110, y: MEDIO, fase: buscar("base") });
  flecha(185, MEDIO - 50, 265, MEDIO - 25);
  pj.push({ skin: "aventurera", nombre: "Aventurera", x: 340, y: MEDIO, fase: buscar("aventurera") });
  flecha(405, MEDIO - 50, 470, MEDIO - 25);
  barra(480, CLASE_Y[0] - 38, CLASE_Y[2] - 38, 575, CLASE_Y.map(function (y) { return y - 38; }));
  ["Mago", "Arquero", "Espadachín"].forEach(function (nombre, c) {
    pj.push({ skin: CLASES[c], nombre: nombre, x: 650, y: CLASE_Y[c], fase: buscar(CLASES[c]) });
    flecha(715, CLASE_Y[c] - 50, 775, CLASE_Y[c] - 25);
    barra(785, FILAS[2 * c] - 38, FILAS[2 * c + 1] - 38, 885, [FILAS[2 * c] - 38, FILAS[2 * c + 1] - 38]);
    ["luz", "oscuridad"].forEach(function (camino, k) {
      const y = FILAS[2 * c + k], clave = CLASES[c] + "_" + camino;
      FASES.concat(["despertar"]).forEach(function (fase, i) {
        const skin = clave + "_" + fase;
        pj.push({ skin: skin, nombre: CORTOS[clave][i], x: FASE_X[i], y: y, fase: buscar(skin) });
        if (i < 5) flecha(FASE_X[i] + 75, y - 48, FASE_X[i] + 160, y - 28);
      });
    });
  });
  const niveles = [[110, "Nv 1"], [340, "Nv 15"], [650, "Nv 30"]].concat(FASE_X.map(function (x, i) { return [x, i < 5 ? "Nv " + FASES[i] : "Despertar"]; }));
  estado.evoArbol = { pj: pj, flechas: flechas, barras: barras, niveles: niveles };
}
const T = estado.evoArbol;

// ¿Ya llegó a ese personaje? (por nivel, y en su clase y su camino)
const faseActual = j.fase();
const desbloqueado = function (p) {
  const f = p.fase;
  if (!f) return false;
  if (f.nivel > g.nivel) return false;
  return f.clase === 0 || (f.clase === g.clase && (f.camino === 0 || f.camino === g.camino));
};

// ---------- Arrastre horizontal y toques ----------
const scrollMaximo = ANCHO - 720;
if (estado.evoScroll === undefined) { // al entrar, centrado en el personaje actual
  const actual = T.pj.find(function (p) { return p.fase && p.fase === faseActual; }) || T.pj[0];
  estado.evoScroll = actual.x - 360;
}
let toque = null;
{
  const entrada = runtimeScene.getGame().getInputManager();
  const xy = runtimeScene.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
  if (entrada.isMouseButtonPressed && entrada.isMouseButtonPressed(0)) {
    if (!estado.arrastreEvo) estado.arrastreEvo = { x: xy[0], scroll: estado.evoScroll, movio: false };
    const d = xy[0] - estado.arrastreEvo.x;
    if (Math.abs(d) > 12) estado.arrastreEvo.movio = true;
    if (estado.arrastreEvo.movio) estado.evoScroll = estado.arrastreEvo.scroll - d;
  } else {
    const t = U.toque(runtimeScene);
    if (t && !(estado.arrastreEvo && estado.arrastreEvo.movio)) toque = t;
    estado.arrastreEvo = null;
  }
  if (entrada.getMouseWheelDelta && entrada.getMouseWheelDelta()) estado.evoScroll -= entrada.getMouseWheelDelta() / 2;
  estado.evoScroll = Math.max(0, Math.min(scrollMaximo, estado.evoScroll));
}
const ox = -estado.evoScroll; // corrimiento de todo el árbol

const btnVolver = obj("BtnVolver");
if (toque && U.tocado(toque, btnVolver)) { estado.evoScroll = undefined; return U.irA(runtimeScene, "Clase"); } // vuelve a la pantalla Clase

// ---------- Dibujo ----------
const fondo = obj("SprEvoFondo");
if (fondo) { fondo.setX(ox); fondo.setY(0); }

const pintor = obj("Dibujo");
T.barras.forEach(function (b) { // barra color miel con borde marrón, de donde salen las flechas
  U.rect(pintor, ox + b[0] - 10, b[1] - 10, ox + b[0] + 10, b[2] + 10, "110;60;20");
  U.rect(pintor, ox + b[0] - 6, b[1] - 6, ox + b[0] + 6, b[2] + 6, "245;180;40");
});

const estirar = function (spr, x0, y0, x1, y1, w, h) { // pone el dibujo (de w x h) ocupando la caja
  if (!spr) return;
  U.mostrar(spr, true);
  if (spr.setScaleX) { spr.setScaleX((x1 - x0) / w); spr.setScaleY((y1 - y0) / h); } else spr.setScale((x1 - x0) / w);
  spr.setX(x0); spr.setY(y0);
};
todos("SprEvoFlecha").forEach(function (s, i) {
  const fl = T.flechas[i];
  if (!fl) return U.mostrar(s, false);
  estirar(s, ox + fl[0], fl[1], ox + fl[2], fl[3], 217, 67);
});
todos("SprEvoEtiqueta").forEach(function (s, i) {
  const n = T.niveles[i];
  if (!n) return U.mostrar(s, false);
  estirar(s, ox + n[0] - 65, 28, ox + n[0] + 65, 112, 191, 123);
});
todos("TxtEvoNivel").forEach(function (t, i) {
  const n = T.niveles[i];
  U.mostrar(t, !!n);
  if (n) U.centrarEn(t, n[1], ox + n[0], 80);
});

const skins = todos("SprEvoSkin"), pedestales = todos("SprEvoPedestal"), carteles = todos("SprEvoCartel");
const candados = todos("SprEvoCandado"), nombres = todos("TxtEvoNombre");
const pedActual = obj("SprEvoPedestalActual");
let hayActual = false;
T.pj.forEach(function (p, i) {
  const x = ox + p.x, y = p.y, libre = desbloqueado(p), esActual = !!p.fase && p.fase === faseActual;
  const visible = x > -200 && x < 920;
  [skins[i], pedestales[i], carteles[i], candados[i], nombres[i]].forEach(function (o) { if (o && !visible) U.mostrar(o, false); });
  if (!visible) return;
  // pedestal (el actual, con aro dorado)
  if (esActual && pedActual) {
    hayActual = true;
    estirar(pedActual, x - 70.5, y - 69 - 22, x + 70.5, y + 69 - 22, 300, 294);
    U.mostrar(pedestales[i], false);
  } else estirar(pedestales[i], x - 51.5, y - 27.5, x + 51.5, y + 27.5, 220, 117);
  // personaje: oscurecido si está bloqueado (brillo 0,6)
  const s = skins[i];
  if (s) {
    if (s.__anim !== p.skin) { s.__anim = p.skin; s.setAnimationName(p.skin); }
    estirar(s, x - S / 2, y - S + 8, x + S / 2, y + 8, 320, 320);
    U.ponerColor(s, libre ? "255;255;255" : "153;153;153");
  }
  estirar(carteles[i], x - 71, y + 12, x + 71, y + 63, 258, 121);
  U.mostrar(nombres[i], true);
  U.centrarEn(nombres[i], p.nombre, x, y + 37);
  if (libre) U.mostrar(candados[i], false);
  else estirar(candados[i], x + 28, y - 56, x + 66, y - 4, 105, 145);
});
if (pedActual && !hayActual) U.mostrar(pedActual, false);
for (let i = T.pj.length; i < skins.length; i++) U.mostrar(skins[i], false);

U.centrarEn(btnVolver, "X", 682, 34); // arriba a la derecha (abajo está la última fila del árbol)
if (!U.cerrarX(runtimeScene, 682, 34, 60, btnVolver)) U.fondoBoton(pintor, btnVolver, true, "255;209;26");
