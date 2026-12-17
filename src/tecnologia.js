// =====================================================================
// PANTALLA "Tecnologia": el Centro de Tecnología de la Reina Abeja (como el de Legend of Mushroom). Se entra desde el Pueblo.
//   arriba:  la máquina (dibujo) y el ámbar que hay para gastar
//   medio:   el árbol de mejoras (37, como el de LoM), unidas por líneas. Se arrastra para abajo con el dedo.
//   abajo:   la ficha de la mejora tocada y el botón Mejorar
// Los números salen de la hoja Tecnologia. El ámbar se junta en la Mina de las Termitas.
// Arte (dibujos de Agustin): fondo_tecnologia.jpg (720x300), tecnologia_panel.jpg (688x650), tecnologia_marco_<bloqueada|abierta|max>.png y tecnologia_01..37.png (256, uno por fila de la hoja).
// Medidas en píxeles de la pantalla de 720 x 1280.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, f = j.formato;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return U.todos(runtimeScene, n); };
const toque = U.toque(runtimeScene);
const dentro = function (c) { return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2; };

U.avanzar(runtimeScene);

const pintor = obj("Dibujo");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };
const circulo = function (x, y, r, c) { if (pintor && pintor.drawCircle) { pintor.setFillColor(c); pintor.setFillOpacity(255); pintor.drawCircle(x, y, r); } else R(x - r, y - r, x + r, y + r, c); };
const ubicar = function (spr, x, y, esc) { if (!spr) return; U.mostrar(spr, true); spr.setScale(esc); spr.setX(x); spr.setY(y); };
const m = j.mina();
const mejoras = j.TECNOLOGIA;

// ---------- Zonas ----------
const PANEL = { x1: 16, y1: 310, x2: 704, y2: 960 };
const FILA = 150, ARRIBA = 80, RADIO = 52;              // el árbol baja de a filas de 150 px (lugar x de cada mejora en la hoja)
const filas = mejoras.reduce(function (a, t) { return Math.max(a, t.fila); }, 0) + 1;
const maxScroll = Math.max(0, ARRIBA + (filas - 1) * FILA + RADIO + 70 - (PANEL.y2 - PANEL.y1));
const yDe = function (t) { return PANEL.y1 + ARRIBA + t.fila * FILA - (estado.tecScroll || 0); };
const nodo = function (t) { const y = yDe(t); return { x1: t.x - RADIO, y1: y - RADIO, x2: t.x + RADIO, y2: y + RADIO, cx: t.x, cy: y }; };
const seVe = function (c) { return c.y1 - 26 >= PANEL.y1 && c.y2 + 30 <= PANEL.y2; };   // solo se dibujan las que entran enteras
const BOTON = { x1: 200, y1: 1160, x2: 520, y2: 1250 };
const SALIR = { x1: 600, y1: 1160, x2: 700, y2: 1255 };
// la primera vez: elegida y a la vista la primera mejora que todavía se puede subir
if (estado.tecScroll === undefined || !mejoras.some(function (t) { return t.n === estado.tecElegida; })) {
  const prox = mejoras.filter(function (t) { return j.tecAbierta(t) && j.nivelTec(t) < t.niveles; })[0] || mejoras[0];
  estado.tecElegida = prox ? prox.n : 1;
  estado.tecScroll = prox ? Math.max(0, Math.min(maxScroll, prox.fila * FILA - FILA)) : 0;
}

// ---------- Arrastre del árbol (dedo o ruedita) ----------
let arrastro = false;
{
  const entrada = runtimeScene.getGame().getInputManager();
  const xy = runtimeScene.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
  if (entrada.isMouseButtonPressed && entrada.isMouseButtonPressed(0)) {
    if (!estado.arrastreTec && xy[1] >= PANEL.y1 && xy[1] <= PANEL.y2) estado.arrastreTec = { y: xy[1], scroll: estado.tecScroll || 0, movio: false };
    if (estado.arrastreTec) {
      const d = xy[1] - estado.arrastreTec.y;
      if (Math.abs(d) > 12) estado.arrastreTec.movio = true;
      if (estado.arrastreTec.movio) estado.tecScroll = estado.arrastreTec.scroll - d;
    }
  } else { arrastro = !!(estado.arrastreTec && estado.arrastreTec.movio); estado.arrastreTec = null; }
  if (entrada.getMouseWheelDelta && entrada.getMouseWheelDelta()) estado.tecScroll = (estado.tecScroll || 0) - entrada.getMouseWheelDelta() / 2;
  estado.tecScroll = Math.max(0, Math.min(maxScroll, estado.tecScroll || 0));
}
let elegida = mejoras.filter(function (t) { return t.n === estado.tecElegida; })[0];

// ---------- Toques ----------
const avisar = function (s) { estado.tecAviso = s; estado.tecTimer = 0; };
if (toque && !arrastro) {
  if (dentro(SALIR)) { estado.tecAviso = ""; estado.tecScroll = undefined; return U.irA(runtimeScene, "Pueblo"); }
  const t = mejoras.filter(function (x) { return seVe(nodo(x)) && dentro(nodo(x)); })[0];
  if (t) { estado.tecElegida = t.n; estado.tecAviso = ""; elegida = t; }
  else if (dentro(BOTON) && j.investigando()) { const t = j.investigando(), r = j.terminarTecYa(); avisar(r || "¡" + t.nombre + " lista!"); }
  else if (dentro(BOTON) && elegida) { const r = j.mejorarTec(elegida); avisar(r || "Investigando " + elegida.nombre + "…"); }
}

// ---------- Texto del efecto de una mejora ----------
const ATR = {}; (A.BALANCE.atributos || []).forEach(function (a) { ATR[a.codigo] = a; });
const efecto = function (t, valor) {
  if (t.codigo === "piquetasMax") return "+" + f(valor) + " picos por día en la mina";
  if (t.codigo === "ambarExtra") return "+" + Math.round(valor * 100) + " % de ámbar en la mina";
  if (t.codigo === "piquetaVelocidad") return "Vel. de obtención de piquetas +" + Math.round(valor * 100) + " % (con la mina nueva todavía no hace nada)";
  const pc = function (v) { return f(Math.round(v * 100)) + " %"; };
  if (t.codigo === "oroExtra") return "Recompensas por estar en línea +" + pc(valor);
  if (t.codigo === "hpBasica") return "Vida básica +" + pc(valor);
  if (t.codigo === "atkBasica") return "Ataque básico +" + pc(valor);
  if (t.codigo === "defBasica") return "Defensa básica +" + pc(valor);
  if (t.codigo === "velInvestigacion") return "Vel. de investigación +" + pc(valor);
  if (t.codigo === "velCompaneros") return "Vel. ATK de compañeros +" + pc(valor);
  if (t.codigo === "atributo") return "Daño de compañeros +" + pc(valor);
  if (t.codigo === "danoHab") return "Daño de habilidades +" + pc(valor);
  if (t.codigo === "offlineExtra") return "Recompensas fuera de línea +" + pc(valor) + " (próximamente)";
  if (t.codigo === "offlineHoras") return "Tiempo de ganancias fuera de línea +" + f(valor) + " h (próximamente)";
  const a = ATR[t.codigo] || { nombre: t.codigo, tipo: "%" };
  return a.nombre + " +" + (a.tipo === "%" ? Math.round(valor * 1000) / 10 + " %" : f(valor));
};

// =====================================================================
// Máquina de arriba (el dibujo o una cúpula hecha con formas) y ámbar
// =====================================================================
// fondo de toda la pantalla (sin tapar los dibujos de arriba y del pergamino, que están debajo del pintor)
const sprPanel = obj("SprTecPanel");
if (sprPanel) { R(0, 300, 720, PANEL.y1, "215;190;150"); R(0, PANEL.y1, PANEL.x1, PANEL.y2, "215;190;150"); R(PANEL.x2, PANEL.y1, 720, PANEL.y2, "215;190;150"); R(0, PANEL.y2, 720, 1280, "215;190;150"); }
else R(0, obj("SprFondoTec") ? 300 : 0, 720, 1280, "215;190;150");
if (!obj("SprFondoTec")) { // lugar libre para el dibujo de la máquina (fondo_tecnologia.jpg): mientras, un marco liso
  R(0, 0, 720, 300, "120;95;65"); R(10, 10, 710, 290, "170;140;100");
}
{
  const x = 20, y = 20;
  R(x + 20, y, x + 200, y + 44, "20;12;8", 200);
  const spr = obj("SprTecAmbar");
  if (spr) ubicar(spr, x - 6, y - 8, 60 / 128);
  else { circulo(x + 22, y + 22, 24, "150;80;10"); circulo(x + 22, y + 22, 19, "255;170;40"); circulo(x + 16, y + 16, 6, "255;230;150"); }
  U.centrarEn(obj("TxtTecAmbar"), f(m.ambar), x + 120, y + 22);
}
U.centrarEn(obj("TxtTecTitulo"), "Centro de Tecnología de la Reina Abeja", 360, 270);

// =====================================================================
// Árbol de mejoras
// =====================================================================
{
  const P = PANEL;
  if (sprPanel) ubicar(sprPanel, P.x1, P.y1, 1); // tecnologia_panel.jpg ya viene del tamaño del panel (688x650)
  else { R(P.x1, P.y1, P.x2, P.y2, "150;120;80"); R(P.x1 + 6, P.y1 + 6, P.x2 - 6, P.y2 - 6, "240;228;200"); }
  // líneas: de cada mejora a las que pide (doradas si la de arriba está al máximo), recortadas al panel
  const grosor = 5, Y1 = P.y1 + 8, Y2 = P.y2 - 8;
  const L = function (x1, y1, x2, y2, col) { const a = Math.max(Y1, Math.min(y1, y2)), b = Math.min(Y2, Math.max(y1, y2)); if (b > a) R(x1, a, x2, b, col); };
  mejoras.forEach(function (t) {
    const b = nodo(t);
    t.pide.forEach(function (n) {
      const o = mejoras.filter(function (x) { return x.n === n; })[0]; if (!o) return;
      const a = nodo(o), col = j.nivelTec(o) >= o.niveles ? "245;175;40" : "180;170;150", ym = b.cy - FILA / 2 + 10;
      L(a.cx - grosor, a.cy, a.cx + grosor, ym + grosor, col);
      L(Math.min(a.cx, b.cx) - grosor, ym - grosor, Math.max(a.cx, b.cx) + grosor, ym + grosor, col);
      L(b.cx - grosor, ym - grosor, b.cx + grosor, b.cy, col);
    });
  });
  const niveles = todos("TxtTecNivel"), maxs = todos("TxtTecMax"), nombres = todos("TxtTecNombre"), iconos = runtimeScene.getObjects("SprTecIcono") || [], marcos = runtimeScene.getObjects("SprTecMarco") || [];
  [niveles, maxs, nombres, iconos, marcos].forEach(function (l) { l.forEach(function (o) { U.mostrar(o, false); }); });
  let i = 0;
  mejoras.forEach(function (t) {
    const c = nodo(t), n = j.nivelTec(t), lleno = n >= t.niveles, abierta = j.tecAbierta(t);
    if (!seVe(c) || i >= niveles.length) return;
    const mc = marcos[i], invest = j.investigando() === t;
    if (estado.tecElegida === t.n || invest) circulo(c.cx, c.cy, RADIO + (mc ? 14 : 10), invest ? "90;200;70" : "255;255;255"); // elegida en blanco, investigando en verde
    if (mc) { // marcos dibujados: piedra con candado (bloqueada), madera con miel (abierta), dorado (al máximo)
      const am = lleno ? "max" : abierta ? "abierta" : "bloqueada";
      if (mc.__anim !== am) { mc.__anim = am; mc.setAnimationName(am); }
      const lado = RADIO * 2 * 1.25; ubicar(mc, c.cx - lado / 2, c.cy - lado / 2, lado / 256);
    } else {
      circulo(c.cx, c.cy, RADIO, lleno ? "245;175;40" : abierta ? "60;120;200" : "150;145;140");
      circulo(c.cx, c.cy, RADIO - 8, abierta || lleno ? "150;90;50" : "110;105;100");
      if (invest) circulo(c.cx, c.cy, RADIO - 8, "90;170;60");
    }
    const ic = iconos[i], fila = mejoras.indexOf(t) + 1;
    if (ic) {
      const anim = "t" + String(fila).padStart(2, "0");
      if (ic.__anim !== anim) { ic.__anim = anim; ic.setAnimationName(anim); }
      const li = mc ? RADIO * 1.5 : 80; ubicar(ic, c.cx - li / 2, c.cy - li / 2 - (mc ? 4 : 6), li / 256);
      if (ic.setOpacity) ic.setOpacity(abierta || lleno ? 255 : 150); // bloqueada: el ícono apagado
    } else { circulo(c.cx, c.cy - 8, 22, abierta || lleno ? "250;235;200" : "180;175;170"); }
    U.mostrar(niveles[i], true); U.centrarEn(niveles[i], n + "/" + t.niveles, c.cx, c.cy + (marcos[i] ? RADIO - 4 : 28));
    U.mostrar(maxs[i], lleno); if (lleno) U.centrarEn(maxs[i], "MAX", c.cx, c.cy - RADIO - 6);
    U.mostrar(nombres[i], true); U.centrarEn(nombres[i], t.nombre, c.cx, c.cy + RADIO + (marcos[i] ? 24 : 16));
    i++;
  });
  // barrita de arrastre a la derecha
  if (maxScroll > 0) { const alto = (P.y2 - P.y1 - 20) * (P.y2 - P.y1) / (P.y2 - P.y1 + maxScroll), y = P.y1 + 10 + (P.y2 - P.y1 - 20 - alto) * (estado.tecScroll / maxScroll); R(P.x2 - 14, y, P.x2 - 8, y + alto, "150;120;80"); }
}

// =====================================================================
// Ficha de la mejora elegida y botón
// =====================================================================
{
  R(0, 975, 720, 1145, "150;120;80"); R(6, 981, 714, 1139, "245;235;210");
  const t = elegida;
  if (t) {
    const n = j.nivelTec(t), lleno = n >= t.niveles;
    const inv = j.investigando() === t, hms = function (sg) { sg = Math.ceil(sg); const d = function (x) { return String(x).padStart(2, "0"); }; return Math.floor(sg / 3600) + ":" + d(Math.floor(sg / 60) % 60) + ":" + d(sg % 60); };
    U.centrarEn(obj("TxtTecDetNombre"), t.nombre + "   Nv " + n + "/" + t.niveles + (lleno ? "" : "   Tiempo " + hms(inv ? j.restaTec() : j.tiempoTec(t))), 360, 1010);
    R(40, 1036, 680, 1124, "220;210;190");
    U.centrarEn(obj("TxtTecDetEfecto"), (lleno ? "Ahora: " : "Próximo nivel: ") + efecto(t, t.valor * (lleno ? n : n + 1)) + (n > 0 && !lleno ? "\nAhora: " + efecto(t, t.valor * n) : ""), 360, 1080);
  }
  // botón (verde = se puede; gris = no)
  const b = BOTON;
  let texto, activo;
  const inv = j.investigando();
  if (inv) { const d = j.diamantesTec(); texto = "Terminar ya\n" + f(d) + " diamantes"; activo = j.guardado.diamantes >= d; }
  else if (!t || j.nivelTec(t) >= t.niveles) { texto = "MAX"; activo = false; }
  else if (!j.tecAbierta(t)) { texto = "Bloqueada"; activo = false; }
  else { const costo = j.costoTec(t); texto = "Mejorar\n" + f(costo) + " ámbar"; activo = m.ambar >= costo; }
  const sb = obj("SprTecBoton"); // el botón dibujado de siempre: verde si se puede, gris si no
  if (sb) { U.mostrar(sb, true); sb.setAnimationName(activo ? "verde" : "gris"); sb.setScale((b.x2 - b.x1) / 320); sb.setX(b.x1); sb.setY((b.y1 + b.y2) / 2 - 64 * (b.x2 - b.x1) / 320); }
  else {
    R(b.x1, b.y1, b.x2, b.y2, "90;60;20"); R(b.x1 + 4, b.y1 + 4, b.x2 - 4, b.y2 - 4, activo ? "245;180;40" : "150;150;150");
    R(b.x1 + 4, b.y1 + 4, b.x2 - 4, b.y1 + 30, activo ? "255;215;110" : "180;180;180");
  }
  U.centrarEn(obj("TxtTecBoton"), texto, (b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2);
  // salir (puerta roja, como LoM)
  const c = SALIR, cx = (c.x1 + c.x2) / 2, cy = (c.y1 + c.y2) / 2;
  if (!U.cerrarX(runtimeScene, cx, cy, 92)) { // salir: la X de las ventanas (dibujo)
    circulo(cx, cy, 46, "120;20;20"); circulo(cx, cy, 41, "220;60;50");
    R(cx - 22, cy - 22, cx + 4, cy + 22, "255;255;255"); R(cx - 16, cy - 16, cx - 2, cy + 16, "220;60;50");
    R(cx - 4, cy - 5, cx + 18, cy + 5, "255;255;255"); R(cx + 14, cy - 12, cx + 22, cy + 12, "255;255;255");
  }
}
// ---------- Aviso (se borra solo a los 2,5 segundos) ----------
{
  estado.tecTimer = (estado.tecTimer || 0) + runtimeScene.getTimeManager().getElapsedTime() / 1000;
  if (estado.tecTimer > 2.5) estado.tecAviso = "";
  const av = obj("TxtTecAviso");
  U.mostrar(av, !!estado.tecAviso);
  if (av && estado.tecAviso) { U.centrarEn(av, estado.tecAviso, 360, 940); const c = U.caja(av, 10); U.rect(obj("DibujoArriba"), c.x1, c.y1, c.x2, c.y2, "0;0;0", 180); }
}
