// =====================================================================
// PANTALLA "Mazmorras": la Cámara de Mazmorras (como la "Cámara del Oro" de Legend of Mushroom).
//   arriba:  cinta con el título y el cartel "las llaves se reponen cada día" con el tiempo que falta
//   lista:   una tarjeta por mazmorra (jefe dibujado, nombre, llaves y botón). Se arrastra con el dedo.
//   abajo:   pestañas (la Cámara marcada; tocarla de nuevo vuelve a la pelea)
// Las mazmorras todavía no existen (las define Agustin más adelante): por ahora las tarjetas dicen "Próximamente".
// Medidas en píxeles de la pantalla de 720 x 1280.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return U.todos(runtimeScene, n); };
const toque = U.toque(runtimeScene);
const dentro = function (c) { return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2; };

U.avanzar(runtimeScene);

const pintor = obj("Dibujo");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };
const tarjeta = obj("DibujoTarjeta") || pintor; // encima del cartel de la tarjeta (llaves y botón), debajo de los textos
const RT = function (x1, y1, x2, y2, c, op) { U.rect(tarjeta, x1, y1, x2, y2, c, op); };
const circulo = function (x, y, r, c, p) { p = p || pintor; if (p && p.drawCircle) { p.setFillColor(c); p.setFillOpacity(255); p.drawCircle(x, y, r); } };
const ubicar = function (spr, x, y, esc) { if (!spr) return; U.mostrar(spr, true); spr.setScale(esc); spr.setX(x); spr.setY(y); };

// ---------- Las mazmorras (las 2 que pidió Agustin; nombres cortos y dificultad máxima son supuestos) ----------
// arte = dibujo propio de la tarjeta (mazmorra_NN.png de 400x400, si existe); si no, el jefe (jefe_NN.png, o el nombre: "oso" = jefe_oso.png).
// color = fondo de la tarjeta; llave = color de la llave; texto = lo que dice la (i)
const MAZMORRAS = [
  { nombre: "Caza del Oso Mielero", id: "oso", escena: "CazaOso", jefe: "oso", color: "150;100;30", llave: "255;205;50", maxima: 150,
    texto: "¡Derrota al Oso Mielero en el menor\ntiempo posible y recupera la miel!" },
  { nombre: "Tesoro de las Termitas", id: "termitas", escena: "TesoroTermitas", jefe: "rey", color: "120;60;40", llave: "255;150;50", maxima: 150,
    texto: "¡Derrota a los jefes de cada nivel\ny consigue el tesoro de las termitas!" },
];
const LLAVES_POR_DIA = 3; // supuesto (como LoM: 3/3)
// lo de cada mazmorra abierta: la dificultad más alta que se puede elegir, el "Superar" y cómo se entra a la pelea
const DE = {
  oso: { maxE: function () { return j.osoMaxElegible(); }, superar: function () { return j.osoSuperar(); },
    entrar: function (d) { estado.cazaOso = { fase: "empezar", dif: d }; return "CazaOso"; },
    premios: function (pr) { return [{ que: "colmena", cant: pr.colmenas }]; } },
  termitas: { maxE: function () { return j.termMaxElegible(); }, superar: function () { return j.termSuperar(); },
    entrar: function (d) { estado.tesoro = { fase: "empezar", dif: d }; return "TesoroTermitas"; },
    premios: function (pr) { return [{ que: "diamante", cant: pr.diamantes }, { que: "ticket_habilidades", cant: pr.ticketsHabilidad }, { que: "ticket_companeros", cant: pr.ticketsCompanero }]; } },
};
const mazDe = function (id) { for (let i = 0; i < MAZMORRAS.length; i++) if (MAZMORRAS[i].id === id) return MAZMORRAS[i]; return MAZMORRAS[0]; };

// ---------- Zonas ----------
const CINTA = { x: 41, y: 18, esc: 0.55 };                        // cinta_titulo.png (1160x220) → 638x121
const INFO = { x1: 24, y1: 150, x2: 696, y2: 226 };              // cartel de las llaves y el reloj
const LISTA = { x1: 24, y1: 244, x2: 696, y2: 1196 };            // donde van las tarjetas
const TARJETA = { alto: 220, paso: 236 };
const BOTON = function (y) { return { x1: LISTA.x2 - 250, y1: y + 120, x2: LISTA.x2 - 22, y2: y + 196 }; };
// Ventana "Seleccionar Dificultad" de la Caza del Oso Mielero (dibujo de Agustin ventana_dificultad.png, 681x1181,
// como la de LoM: chica, se ve la Cámara detrás). Las zonas se miden en el dibujo original (zv) y se pasan a la pantalla.
const VD = { S: 0.82, X0: 81, Y0: 140, ox: 43, oy: 58 };
const pv = function (ox, oy) { return [VD.X0 + (ox - VD.ox) * VD.S, VD.Y0 + (oy - VD.oy) * VD.S]; };
const zv = function (x1, y1, x2, y2) { const a = pv(x1, y1), b = pv(x2, y2); return { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }; };
const VD_MENOS = zv(200, 540, 285, 640), VD_MAS = zv(482, 540, 567, 640), VD_SUPERAR = zv(165, 967, 372, 1045), VD_ACCESO = zv(395, 967, 602, 1045);
const VD_INFO = zv(578, 282, 638, 342), VD_X = zv(328, 1112, 438, 1228), VD_VENT = zv(95, 250, 670, 1230);
const NAV = function (i) { return i === 0 ? { x1: -999, y1: -999, x2: -998, y2: -998 } : { x1: 240 * (i - 1) + 30, y1: 1214, x2: 240 * (i - 1) + 210, y2: 1280 }; };

// ---------- Arrastre de la lista (dedo o ruedita) ----------
let arrastro = false;
{
  const entrada = runtimeScene.getGame().getInputManager();
  const xy = runtimeScene.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
  if (entrada.isMouseButtonPressed && entrada.isMouseButtonPressed(0)) {
    if (!estado.arrastreMaz && !estado.mazDif && xy[1] >= LISTA.y1 && xy[1] <= LISTA.y2) estado.arrastreMaz = { y: xy[1], scroll: estado.mazScroll || 0, movio: false };
    if (estado.arrastreMaz) {
      const d = xy[1] - estado.arrastreMaz.y;
      if (Math.abs(d) > 12) estado.arrastreMaz.movio = true;
      if (estado.arrastreMaz.movio) estado.mazScroll = estado.arrastreMaz.scroll - d;
    }
  } else { arrastro = !!(estado.arrastreMaz && estado.arrastreMaz.movio); estado.arrastreMaz = null; }
  if (entrada.getMouseWheelDelta && entrada.getMouseWheelDelta()) estado.mazScroll = (estado.mazScroll || 0) - entrada.getMouseWheelDelta() / 2;
  const maximo = Math.max(0, MAZMORRAS.length * TARJETA.paso - TARJETA.paso + TARJETA.alto - (LISTA.y2 - LISTA.y1));
  estado.mazScroll = Math.max(0, Math.min(maximo, estado.mazScroll || 0));
}
const yTarjeta = function (i) { return LISTA.y1 + i * TARJETA.paso - (estado.mazScroll || 0); };
const entera = function (y) { return y >= LISTA.y1 - 1 && y + TARJETA.alto <= LISTA.y2 + 1; }; // solo se dibujan las tarjetas enteras

// ---------- Toques ----------
const NOTI = { x1: 50, y1: 380, x2: 670, y2: 860, aceptar: { x1: 230, y1: 740, x2: 490, y2: 830 } };
const INFO_BTN = function (y) { return { x1: LISTA.x2 - 92, y1: y + 14, x2: LISTA.x2 - 30, y2: y + 76 }; };
if (estado.mazPremio && toque) estado.mazPremio = null; // el cartel de premio: tocar en cualquier lado lo cierra
else if (estado.mazInfo !== undefined && estado.mazInfo !== null && toque) {
  // ventana "Notificación": Aceptar o tocar afuera la cierra
  if (dentro(NOTI.aceptar) || !dentro(NOTI)) estado.mazInfo = null;
} else if (estado.mazDif && toque) {
  // ventana de dificultad abierta: flechas, Superar, Acceso, (i) y X (o tocar afuera) para cerrar
  const D = estado.mazDif, id = D.id || "oso", M = j.mazmorra(id), maxE = DE[id].maxE();
  const avisoD = function (t) { D.aviso = t; D.timer = 0; };
  if (dentro(VD_X)) estado.mazDif = null;
  else if (dentro(VD_INFO)) estado.mazInfo = MAZMORRAS.indexOf(mazDe(id));
  else if (dentro(VD_MENOS)) { if (D.dif > 1) D.dif--; }
  else if (dentro(VD_MAS)) { if (D.dif < maxE) D.dif++; else avisoD(D.dif >= j.MAZ.maxima ? "Es la dificultad máxima" : "Primero vencé la dificultad " + D.dif); }
  else if (dentro(VD_ACCESO)) {
    if (M.llaves > 0) { const escena = DE[id].entrar(D.dif); estado.mazDif = null; return U.irA(runtimeScene, escena); }
    avisoD("No te quedan llaves: se reponen cada día");
  } else if (dentro(VD_SUPERAR)) {
    if (M.llaves <= 0) avisoD("No te quedan llaves: se reponen cada día");
    else if (!(M.mejor > 0)) avisoD(id === "oso" ? "Primero vencé al oso una vez con Acceso" : "Primero vencé a los jefes una vez con Acceso");
    else { const r = DE[id].superar(); estado.mazPremio = { premios: r && r.premios ? DE[id].premios(r.premios) : [], t: 0 }; U.guardar(); } // Superar: el premio sale acá mismo
  } else if (!dentro(VD_VENT)) estado.mazDif = null;
} else if (toque && !arrastro) {
  estado.avisoMaz = "";
  let boton = -1, info = -1;
  MAZMORRAS.forEach(function (m, i) { const y = yTarjeta(i); if (entera(y) && dentro(BOTON(y))) boton = i; if (entera(y) && dentro(INFO_BTN(y))) info = i; });
  if (info >= 0) estado.mazInfo = info;
  else if (boton >= 0 && MAZMORRAS[boton].escena) estado.mazDif = { id: MAZMORRAS[boton].id, dif: DE[MAZMORRAS[boton].id].maxE() }; // abierta: ventana de dificultad
  else if (boton >= 0) { estado.avisoMaz = "¡Muy pronto! " + MAZMORRAS[boton].nombre + " todavía no está abierta."; estado.timerMaz = 0; }
  else if (U.tocoJefe(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "JefeInfinito"); } // jefe infinito (esquina de abajo a la derecha)
  else if (U.tocoMazmorras(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "Juego"); } // tocarla de nuevo vuelve a la pelea
  else if (U.tocoPueblo(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "Pueblo"); }
  else if (dentro(NAV(1))) { estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (dentro(NAV(2))) { estado.mensaje = ""; return U.irA(runtimeScene, "Clase"); }
  else if (dentro(NAV(3))) { estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); }
}

// =====================================================================
// Fondo, cinta con el título y cartel de las llaves
// =====================================================================
if (!obj("SprFondoMadera")) R(0, 0, 720, 1280, "70;45;25");
R(LISTA.x1 - 8, LISTA.y1 - 10, LISTA.x2 + 8, LISTA.y2 + 8, "45;30;20", 200); // fondo oscuro detrás de la lista
const cinta = obj("SprCinta");
if (cinta) ubicar(cinta, CINTA.x, CINTA.y, CINTA.esc); else { R(60, 30, 660, 128, "120;30;25"); R(66, 36, 654, 122, "200;55;40"); }
U.centrarEn(obj("TxtMazTitulo"), "Cámara de Mazmorras", 360, CINTA.y + 58);
R(INFO.x1, INFO.y1, INFO.x2, INFO.y2, "110;70;35");
R(INFO.x1 + 4, INFO.y1 + 4, INFO.x2 - 4, INFO.y2 - 4, "60;40;25");
R(INFO.x1 + 10, INFO.y1 + 10, 430, INFO.y2 - 10, "40;28;18");
{
  const ti = obj("TxtMazInfo");
  U.texto(ti, "Las llaves de entrada a la mazmorra\nse reponen al máximo cada día.");
  if (ti) { ti.setX(INFO.x1 + 22); ti.setY(INFO.y1 + 14); }
  // reloj de arena (el mismo dibujo del reloj del jefe) y tiempo hasta la medianoche (hora del celular)
  const hx = 456, hy = (INFO.y1 + INFO.y2) / 2, rel = obj("SprMazReloj"), eR = 60 / 186;
  if (rel) ubicar(rel, hx - 103 * eR / 2, hy - 186 * eR / 2, eR);
  else {
    R(hx - 11, hy - 24, hx + 11, hy - 19, "200;150;80"); R(hx - 11, hy + 19, hx + 11, hy + 24, "200;150;80");
    R(hx - 8, hy - 19, hx + 8, hy - 4, "230;220;200"); R(hx - 3, hy - 4, hx + 3, hy + 4, "230;220;200"); R(hx - 8, hy + 4, hx + 8, hy + 19, "230;220;200");
  }
  const ahora = new Date(), manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
  const s = Math.max(0, Math.floor((manana - ahora) / 1000)), dos = function (n) { return String(n).padStart(2, "0"); };
  const te = obj("TxtMazRelojEtiqueta"), tr = obj("TxtMazReloj");
  U.texto(te, "Tiempo\nrestante:"); if (te) { te.setX(478); te.setY(INFO.y1 + 14); }
  U.texto(tr, dos(Math.floor(s / 3600)) + ":" + dos(Math.floor(s / 60) % 60) + ":" + dos(s % 60)); if (tr) { tr.setX(590); tr.setY(INFO.y1 + 24); }
}

// =====================================================================
// Tarjetas de las mazmorras
// =====================================================================
{
  const jefes = runtimeScene.getObjects("SprMazJefe") || [], infos = runtimeScene.getObjects("SprMazInfo") || [];
  const nombres = todos("TxtMazNombre"), llaves = todos("TxtMazLlaves"), botones = todos("TxtMazBoton");
  const llavesDib = runtimeScene.getObjects("SprMazLlave") || []; // llave dibujada de cada mazmorra (si no tiene, se dibuja con código)
  [jefes, infos, nombres, llaves, botones, llavesDib].forEach(function (l) { l.forEach(function (o) { U.mostrar(o, false); }); });
  let k = 0;
  MAZMORRAS.forEach(function (m, i) {
    const y = yTarjeta(i);
    if (!entera(y) || k >= nombres.length) return;
    const x1 = LISTA.x1 + 6, x2 = LISTA.x2 - 6, y2 = y + TARJETA.alto;
    // marco dorado y fondo del color de la mazmorra (más oscuro abajo)
    R(x1, y, x2, y2, "120;85;35"); R(x1 + 4, y + 4, x2 - 4, y2 - 4, "225;180;90");
    R(x1 + 8, y + 8, x2 - 8, y2 - 8, m.color);
    R(x1 + 8, y + TARJETA.alto / 2, x2 - 8, y2 - 8, "0;0;0", 60);
    // cartel propio de la mazmorra (mazmorra_NN.jpg, 1288x408, ocupa toda la tarjeta); si no hay, el jefe del lado izquierdo
    const arte = obj("SprMazArte" + (i + 1)), jf = arte ? null : jefes[k];
    if (arte) { ubicar(arte, x1 + 8, y + 8, (x2 - x1 - 16) / 1288); RT(x1 + 8, y + 8, x2 - 8, y + 62, "0;0;0", 90); } // franja oscura para leer el nombre
    if (jf) {
      const anim = typeof m.jefe === "string" ? m.jefe : "j" + String(m.jefe).padStart(2, "0"); // "oso" = jefe_oso.png
      if (jf.__anim !== anim) { jf.__anim = anim; jf.setAnimationName(anim); }
      ubicar(jf, x1 + 30, y + 22, (TARJETA.alto - 26) / 400);
    }
    // nombre arriba
    const tn = nombres[k]; U.mostrar(tn, true); U.texto(tn, m.nombre); if (tn) { tn.setX(x1 + 220); tn.setY(y + 30); }
    // (i) con la explicación de la mazmorra
    const bi = INFO_BTN(y), si = infos[k];
    if (si) ubicar(si, bi.x1, bi.y1, (bi.x2 - bi.x1) / 96);
    else { circulo((bi.x1 + bi.x2) / 2, (bi.y1 + bi.y2) / 2, 28, "120;80;30", tarjeta); circulo((bi.x1 + bi.x2) / 2, (bi.y1 + bi.y2) / 2, 24, "240;220;170", tarjeta); }
    // llaves: pastilla oscura con la llave del color de la mazmorra y "3/3"
    const lx1 = x2 - 250, lx2 = x2 - 22, ly = y + 78;
    RT(lx1, ly, lx2, ly + 34, "25;20;30"); RT(lx1 + 3, ly + 3, lx2 - 3, ly + 31, "45;40;60");
    const llaveDib = llavesDib[k];
    if (llaveDib && m.id && llaveDib.setAnimationName) llaveDib.setAnimationName(m.id);
    if (llaveDib && m.id && (!llaveDib.getAnimationName || llaveDib.getAnimationName() === m.id)) ubicar(llaveDib, lx1 + 12, ly - 7, 48 / 256);
    else {
      circulo(lx1 + 34, ly + 13, 9, m.llave, tarjeta); circulo(lx1 + 34, ly + 13, 4, "45;40;60", tarjeta);
      RT(lx1 + 30, ly + 20, lx1 + 38, ly + 31, m.llave); RT(lx1 + 38, ly + 24, lx1 + 44, ly + 28, m.llave);
    }
    const tl = llaves[k]; U.mostrar(tl, true); U.centrarEn(tl, (m.id ? j.mazmorra(m.id).llaves : LLAVES_POR_DIA) + "/" + LLAVES_POR_DIA, (lx1 + lx2) / 2 + 16, ly + 17);
    // botón: verde "Acceso" si la mazmorra ya tiene pelea; gris "Próximamente" mientras no exista
    const b = BOTON(y);
    if (m.escena) { RT(b.x1, b.y1, b.x2, b.y2, "40;80;20"); RT(b.x1 + 4, b.y1 + 4, b.x2 - 4, b.y2 - 4, "110;180;60"); RT(b.x1 + 4, b.y1 + 4, b.x2 - 4, b.y1 + 30, "150;210;90"); }
    else { RT(b.x1, b.y1, b.x2, b.y2, "60;60;60"); RT(b.x1 + 4, b.y1 + 4, b.x2 - 4, b.y2 - 4, "140;140;140"); RT(b.x1 + 4, b.y1 + 4, b.x2 - 4, b.y1 + 30, "170;170;170"); }
    const tb = botones[k]; U.mostrar(tb, true); U.centrarEn(tb, m.escena ? "Acceso" : "Próximamente", (b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2);
    k++;
  });
  // aviso abajo (se borra solo a los 3 segundos)
  estado.timerMaz = (estado.timerMaz || 0) + runtimeScene.getTimeManager().getElapsedTime() / 1000;
  if (estado.timerMaz > 3) estado.avisoMaz = "";
  const av = obj("TxtMazAviso");
  U.mostrar(av, !!estado.avisoMaz);
  if (av && estado.avisoMaz) { U.centrarEn(av, estado.avisoMaz, 360, 1168); const c = U.caja(av, 12); R(c.x1, c.y1, c.x2, c.y2, "0;0;0", 190); }
}

// =====================================================================
// Ventana "Seleccionar Dificultad" de la mazmorra elegida, encima de la Cámara
// =====================================================================
{
  const D = estado.mazDif, ver = !!D && (estado.mazInfo === undefined || estado.mazInfo === null) && !estado.mazPremio; // con el cartel de premio encima se esconde
  const nombresVD = ["TxtMDTitulo", "TxtMDSel", "TxtMDNum", "TxtMDDif", "TxtMDPremio", "TxtMDVida", "TxtMDLlaves", "TxtMDBoton", "TxtMDNota", "TxtMDAviso", "SprMDVentana", "SprMDFlecha", "SprMDColmena", "SprMDLlave",
    "TxtMDFila", "TxtMDCant", "SprMDIcono"];
  nombresVD.forEach(function (n) { todos(n).forEach(function (o) { U.mostrar(o, false); }); });
  if (ver) {
    const id = D.id || "oso", M = j.mazmorra(id), maxE = DE[id].maxE();
    D.dif = Math.max(1, Math.min(maxE, D.dif || 1));
    D.timer = (D.timer || 0) + runtimeScene.getTimeManager().getElapsedTime() / 1000;
    if (D.timer > 3) D.aviso = "";
    const arriba = obj("DibujoArriba");
    U.rect(arriba, 0, 0, 720, 1280, "0;0;0", 150);                         // oscurece la Cámara de atrás
    const ve = obj("SprMDVentana");
    if (ve) { const an = id === "termitas" ? "termitas" : "ventana"; if (ve.getAnimationName && ve.getAnimationName() !== an) ve.setAnimationName(an); ubicar(ve, VD.X0, VD.Y0, VD.S); }
    const ll = obj("SprMDLlave"); // llave propia de la mazmorra sobre la pastilla de llaves (la ventana de las termitas no trae la dorada)
    if (ll && id === "termitas") { U.mostrar(ll, true); const p = pv(220 + 43, 790 + 58); ubicar(ll, p[0], p[1], 90 * VD.S / 256); }
    else { U.rect(arriba, VD_VENT.x1, VD_VENT.y1, VD_VENT.x2, VD_VENT.y2, "120;80;40"); U.rect(arriba, VD_VENT.x1 + 8, VD_VENT.y1 + 8, VD_VENT.x2 - 8, VD_VENT.y2 - 8, "245;230;200"); }
    const t = function (n, texto, ox, oy, k) { const o = todos(n)[k || 0]; if (!o) return null; U.mostrar(o, true); const p = pv(ox, oy); U.centrarEn(o, texto, p[0], p[1]); return o; };
    t("TxtMDTitulo", mazDe(id).nombre, 392, 314);
    t("TxtMDSel", "Seleccionar Dificultad", 383, 437);
    t("TxtMDNum", String(D.dif), 383, 572);
    t("TxtMDDif", "Dificultad", 383, 630);
    if (id === "oso") {
      t("TxtMDVida", "Vida del oso: " + j.formato(j.osoVida(D.dif)), 383, 712);
      const tp = t("TxtMDPremio", "Colmenas  " + j.formato(j.osoPremio(D.dif).colmenas), 405, 772);
      const sc = obj("SprMDColmena"); if (sc && tp) { const a = tp.getAABB(); ubicar(sc, a.min[0] - 40, a.min[1] - 4, 34 / 440); }
    } else {
      // 3 filas como LoM: nombre del premio a la izquierda, ícono y cantidad a la derecha
      const pr = j.termPremio(D.dif), raw = function (n) { return runtimeScene.getObjects(n) || []; };
      const icos = raw("SprMDIcono"), filasT = raw("TxtMDFila"), cantsT = raw("TxtMDCant"); // en orden fijo (no por posición)
      const filas = [["Diamantes", "diamante", pr.diamantes, 183], ["Tickets de Habilidades", "ticket_habilidades", pr.ticketsHabilidad, 224],
        ["Tickets de Compañeros", "ticket_companeros", pr.ticketsCompanero, 224]];
      filas.forEach(function (fi, k) {
        const oy = 692 + k * 44;
        const p = pv(470, oy), lado = 30, pf = pv(300, oy), pc = pv(522, oy), tf = filasT[k], tcn = cantsT[k];
        if (tf) { U.mostrar(tf, true); U.centrarEn(tf, fi[0], pf[0], pf[1]); }
        if (tcn) { U.mostrar(tcn, true); U.centrarEn(tcn, j.formato(fi[2]), pc[0], pc[1]); }
        const ic = icos[k];
        if (ic) { ic.setAnimationName(fi[1]); ubicar(ic, p[0] - lado / 2, p[1] - lado / 2, lado / fi[3]); }
      });
    }
    t("TxtMDLlaves", M.llaves + "/" + j.MAZ.llavesPorDia, 400, 895);
    t("TxtMDBoton", "Superar la\ndificultad anterior", 268, 1004, 0);
    t("TxtMDBoton", "Acceso", 498, 1004, 1);
    t("TxtMDNota", M.mejor > 0 ? "Más alta vencida: " + M.mejor : "Vencé una dificultad para abrir la siguiente", 383, 1080);
    const fl = todos("SprMDFlecha");
    const flecha = function (spr, anim, z) { if (!spr) return; spr.setAnimationName(anim); ubicar(spr, z.x1 + (z.x2 - z.x1 - 60 * VD.S) / 2, z.y1 + (z.y2 - z.y1 - 82 * VD.S) / 2, VD.S); };
    if (D.dif > 1) flecha(fl[0], "izq", VD_MENOS);
    if (D.dif < maxE) flecha(fl[1], "der", VD_MAS);
    if (D.aviso) { const av = t("TxtMDAviso", D.aviso, 383, 512); if (av) { const c = U.caja(av, 10); U.rect(arriba, c.x1, c.y1, c.x2, c.y2, "0;0;0", 0); } }
  }
}

// =====================================================================
// Ventana "Notificación" de la (i): qué hay que hacer y la dificultad máxima (como LoM)
// =====================================================================
{
  const m = estado.mazInfo !== undefined && estado.mazInfo !== null ? MAZMORRAS[estado.mazInfo] : null;
  const arriba = obj("DibujoArriba"), RA = function (x1, y1, x2, y2, c, op) { U.rect(arriba, x1, y1, x2, y2, c, op); };
  const tt = obj("TxtNotTitulo"), tx = obj("TxtNotTexto"), tb = obj("TxtNotBoton"), sb = obj("SprNotBoton");
  [tt, tx, tb, sb].forEach(function (o) { U.mostrar(o, !!m); });
  if (m) {
    const N = NOTI, B = N.aceptar;
    RA(0, 0, 720, 1280, "0;0;0", 140);                                   // oscurece lo de atrás
    RA(N.x1, N.y1, N.x2, N.y2, "95;60;30"); RA(N.x1 + 8, N.y1 + 8, N.x2 - 8, N.y2 - 8, "235;225;195"); // marco de madera y papel
    RA(N.x1 + 110, N.y1 - 34, N.x2 - 110, N.y1 + 40, "70;40;20"); RA(N.x1 + 116, N.y1 - 28, N.x2 - 116, N.y1 + 34, "110;70;40"); // cartel del título
    U.centrarEn(tt, "Notificación", 360, N.y1 + 3);
    U.texto(tx, m.texto + "\n\nLa dificultad máxima de la instancia\n" + m.nombre + " es " + m.maxima);
    if (tx) { tx.setX(N.x1 + 44); tx.setY(N.y1 + 80); }
    if (sb) ubicar(sb, B.x1, B.y1, (B.x2 - B.x1) / 320);
    else { RA(B.x1, B.y1, B.x2, B.y2, "60;110;30"); RA(B.x1 + 4, B.y1 + 4, B.x2 - 4, B.y2 - 4, "110;180;60"); }
    U.centrarEn(tb, "Aceptar", (B.x1 + B.x2) / 2, (B.y1 + B.y2) / 2);
  }
}

// =====================================================================
// Cartel de premio de las mazmorras (como LoM: aparece en la Cámara después de vencer)
// sin ventana: todo oscuro, cinta roja con un destello dorado atrás, brillitos y el premio violeta en el medio
// =====================================================================
{
  const PZ = { cintaY: 230, cinta: 0.56, cx: 360, cy: 470, destelloY: 300, destello: 680, casilla: 140, cerrarY: 960,
    brillos: [[150, 220, 46], [580, 210, 40], [250, 420, 30], [500, 430, 34], [120, 380, 26], [610, 370, 28]] };
  const P = estado.mazPremio, fx = obj("DibujoFicha");
  ["SprMazResDestello", "SprMazResCinta", "SprMazResBrillo", "SprMazResPremio", "TxtMazResTitulo", "TxtMazResCant", "TxtMazResCerrar"]
    .forEach(function (n) { todos(n).forEach(function (o) { U.mostrar(o, false); }); });
  if (P && fx) {
    P.t = (P.t || 0) + Math.min(0.1, runtimeScene.getTimeManager().getElapsedTime() / 1000);
    U.rect(obj("DibujoArriba") || fx, 0, 0, 720, 1280, "0;0;0", 215); // debajo del destello
    const pulso = 1 + 0.04 * Math.sin(P.t * 3), de = obj("SprMazResDestello");
    if (de) { const esc = PZ.destello * pulso / 512; ubicar(de, PZ.cx - 256 * esc, PZ.destelloY - 256 * esc, esc); de.setOpacity(Math.min(255, Math.round(P.t * 900))); }
    todos("SprMazResBrillo").forEach(function (b, i) {
      const q = PZ.brillos[i]; if (!q) return;
      const v = 0.5 + 0.5 * Math.sin(P.t * 4 + i * 1.7), esc = (q[2] / 64) * (0.6 + 0.4 * v);
      ubicar(b, q[0] - 32 * esc, q[1] - 32 * esc, esc); b.setOpacity(Math.round(120 + 135 * v));
    });
    const rc = obj("SprMazResCinta");
    if (rc) ubicar(rc, 360 - 1160 * PZ.cinta / 2, PZ.cintaY, PZ.cinta);
    else { U.rect(fx, 80, PZ.cintaY + 8, 640, PZ.cintaY + 98, "120;30;25"); U.rect(fx, 86, PZ.cintaY + 14, 634, PZ.cintaY + 92, "200;55;40"); }
    const rt = obj("TxtMazResTitulo"); U.mostrar(rt, true); U.centrarEn(rt, "Enhorabuena por conseguir", 360, PZ.cintaY + 52);
    // un casillero por premio (como LoM): violeta para colmenas y diamantes, dorado para los tickets; saltan al aparecer
    const premios = P.premios || [{ que: "colmena", cant: P.colmenas || 0 }];
    const LADO = { colmena: 440, diamante: 183, ticket_habilidades: 224, ticket_companeros: 224 };
    const COLORES = { violeta: ["70;30;100", "205;150;245", "130;70;185", "160;100;215"], dorado: ["110;70;15", "255;225;120", "215;150;40", "240;185;70"] };
    const rr = function (x1, y1, x2, y2, r, c, op) { fx.setFillColor(c); fx.setFillOpacity(op === undefined ? 255 : op); if (fx.drawRoundedRectangle) fx.drawRoundedRectangle(x1, y1, x2, y2, r); else fx.drawRectangle(x1, y1, x2, y2); };
    const sprs = todos("SprMazResPremio"), cants = todos("TxtMazResCant"), n = premios.length, sep = n > 1 ? 24 : 0, ancho = PZ.casilla * n + sep * (n - 1);
    premios.forEach(function (pr, i) {
      const u = Math.min(1, Math.max(0, (P.t - i * 0.08) / 0.3)), k = u < 1 ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 1, tam = Math.max(4, PZ.casilla * k);
      const cx = 360 - ancho / 2 + PZ.casilla / 2 + i * (PZ.casilla + sep), x = cx - tam / 2, y = PZ.cy - tam / 2, b = Math.max(2, tam * 0.04);
      const c = pr.que.indexOf("ticket") === 0 ? COLORES.dorado : COLORES.violeta;
      rr(x - b - 2, y - b - 2, x + tam + b + 2, y + tam + b + 2, tam * 0.1, c[0]);
      rr(x - b, y - b, x + tam + b, y + tam + b, tam * 0.09, c[1]);
      rr(x, y, x + tam, y + tam, tam * 0.07, c[2]);
      rr(x, y, x + tam, y + tam * 0.55, tam * 0.07, c[3], 200);
      rr(x + tam * 0.08, y + tam * 0.06, x + tam * 0.92, y + tam * 0.2, tam * 0.06, "255;255;255", 45);
      const sp = sprs[i];
      if (sp) { sp.setAnimationName(pr.que); const l = tam * 0.76; ubicar(sp, x + (tam - l) / 2, y + tam * 0.08, l / (LADO[pr.que] || 224)); }
      const t = cants[i];
      if (t) { U.mostrar(t, true); U.texto(t, j.formato(pr.cant || 0)); const a = t.getAABB(); t.setX(Math.round(x + tam - 6 - (a.max[0] - a.min[0]))); t.setY(Math.round(y + tam - 4 - (a.max[1] - a.min[1]))); }
    });
    const rcz = obj("TxtMazResCerrar"); U.mostrar(rcz, true); U.centrarEn(rcz, "Tocá en cualquier lado para cerrar", 360, PZ.cerrarY);
  }
}

// =====================================================================
// Pestañas de abajo (la Cámara de Mazmorras marcada)
// =====================================================================
{
  const pestanas = [[obj("BtnNavJuego"), "Pelea", "255;209;26"], [obj("BtnCompaneros"), "Compañeros", "255;170;220"],
    [obj("BtnHabilidades"), "Clase", "170;200;255"], [obj("BtnTienda"), "Tienda", "255;230;150"]];
  const sprites = [null, obj("SprNavCompaneros"), obj("SprNavHabilidades"), obj("SprNavTienda")];
  U.botonMazmorras(runtimeScene, pintor, true);
  U.botonPueblo(runtimeScene, pintor, false);
  U.botonJefe(runtimeScene, pintor, false);
  pestanas.forEach(function (p, i) {
    const c = NAV(i);
    if (i === 0) { U.mostrar(p[0], false); return; } // sin botón de pelea
    if (sprites[i]) { U.texto(p[0], ""); ubicar(sprites[i], (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    R(c.x1, c.y1, c.x2, c.y2, "90;70;50");
    R(c.x1 + 6, c.y1 + 6, c.x2 - 6, c.y2 - 6, p[2], 170);
    U.centrarEn(p[0], p[1], (c.x1 + c.x2) / 2, c.y1 + 33);
    if (p[0]) U.ponerColor(p[0], "0;0;0");
  });
}
