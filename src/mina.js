// =====================================================================
// PANTALLA "Mina": la Mina de las Termitas (como la mina de Legend of Mushroom). Se entra desde el Pueblo.
//   arriba:  la cueva, el ámbar, las piquetas (se recargan solas) y el botón de excavación automática
//   medio:   la grilla de bloques (6 x 6). Se toca un bloque pegado a un lugar abierto para cavarlo.
//   abajo:   las herramientas (taladro, piqueta, dinamita) y la puerta para salir al Pueblo
// Los números (golpes, ámbar, probabilidades, piquetas) salen de las hojas Mina y Parametros.
// Arte: si existen fondo_mina.jpg (720x390), mina_bloque_01..05.png (240x240), mina_taladro/piqueta/dinamita.png
// (192x192) y ambar.png (128x128) se usan; si no, se dibuja con formas.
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

const pintor = obj("Dibujo"), arriba = obj("DibujoArriba");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };
const RA = function (x1, y1, x2, y2, c, op) { U.rect(arriba, x1, y1, x2, y2, c, op); };
const circulo = function (p, x, y, r, c) { if (p && p.drawCircle) { p.setFillColor(c); p.setFillOpacity(255); p.drawCircle(x, y, r); } };
const ubicar = function (spr, x, y, esc) { if (!spr) return; U.mostrar(spr, true); spr.setScale(esc); spr.setX(x); spr.setY(y); };
const m = j.mina(), BL = A.BALANCE.mina;

// ---------- Zonas ----------
const GRILLA = { x1: 0, y1: 400, lado: 120 };                       // 6 columnas x 6 filas de 120 px
const celda = function (fi, c) { return { x1: GRILLA.x1 + c * GRILLA.lado, y1: GRILLA.y1 + fi * GRILLA.lado, x2: GRILLA.x1 + (c + 1) * GRILLA.lado, y2: GRILLA.y1 + (fi + 1) * GRILLA.lado }; };
const AUTO = { x1: 540, y1: 285, x2: 710, y2: 385 };                // botón "Excavación automática"
const HERR = [{ id: "taladro", cx: 200 }, { id: "piqueta", cx: 345 }, { id: "dinamita", cx: 490 }].map(function (h) {
  return Object.assign(h, { x1: h.cx - 62, y1: 1146, x2: h.cx + 62, y2: 1264 });
});
const SALIR = { x1: 600, y1: 1160, x2: 700, y2: 1255 };
if (!estado.minaHerr) estado.minaHerr = "piqueta";

// ---------- Toques ----------
const avisar = function (s) { estado.minaAviso = s; estado.minaTimer = 0; };
if (toque) {
  if (dentro(SALIR)) { estado.minaAviso = ""; return U.irA(runtimeScene, "Pueblo"); }
  const h = HERR.filter(dentro)[0];
  if (h) { estado.minaHerr = h.id; avisar(h.id === "taladro" ? "Taladro: rompe 4 bloques para abajo" : h.id === "dinamita" ? "Dinamita: rompe 3x3 bloques" : "Piqueta: 1 golpe por toque"); }
  else if (dentro(AUTO)) {
    m.auto = !m.auto && m.piquetas > 0;
    avisar(m.auto ? "Excavación automática prendida" : m.piquetas > 0 ? "Excavación automática apagada" : "No te quedan piquetas");
  } else if (toque.y >= GRILLA.y1 && toque.y < GRILLA.y1 + j.MINA_FILAS * GRILLA.lado) {
    const fi = Math.floor((toque.y - GRILLA.y1) / GRILLA.lado), c = Math.floor((toque.x - GRILLA.x1) / GRILLA.lado);
    const r = j.minaCavar(fi, c, estado.minaHerr);
    if (!r.ok) avisar(r.motivo);
    else if (r.rotos) {
      const partes = [];
      if (r.ambar) partes.push("+" + f(r.ambar) + " ámbar");
      if (r.taladros) partes.push("+" + r.taladros + " taladro");
      if (r.dinamitas) partes.push("+" + r.dinamitas + " dinamita");
      if (r.diamantes) partes.push("+" + r.diamantes + " diamantes");
      avisar(partes.join("   ") || "¡Bloque roto!");
      if ((estado.minaHerr === "taladro" && m.taladros <= 0) || (estado.minaHerr === "dinamita" && m.dinamitas <= 0)) estado.minaHerr = "piqueta";
    } else estado.minaAviso = "";
  }
}
if (j.minaUltimo) { const r = j.minaUltimo; j.minaUltimo = null; if (r.ambar) avisar("+" + f(r.ambar) + " ámbar"); }

// =====================================================================
// Cueva de arriba (el dibujo de la mina o una cueva hecha con formas)
// =====================================================================
if (!obj("SprFondoMina")) {
  R(0, 0, 720, 390, "70;40;35");
  [[0, 0, 260, 120, "110;60;50"], [300, 0, 720, 90, "120;65;55"], [0, 140, 140, 300, "100;55;45"], [560, 110, 720, 260, "105;58;48"], [180, 60, 330, 170, "130;75;60"], [420, 120, 560, 230, "125;70;58"]]
    .forEach(function (p) { R(p[0], p[1], p[2], p[3], p[4]); R(p[0] + 8, p[1] + 8, p[2] - 8, p[1] + 22, "160;95;75"); });
  R(300, 120, 420, 390, "45;25;25"); R(318, 140, 402, 390, "30;18;18");                // túnel
  R(290, 110, 306, 390, "140;90;45"); R(414, 110, 430, 390, "140;90;45"); R(280, 100, 440, 120, "160;105;55"); // vigas
  R(352, 150, 368, 162, "90;60;30"); R(346, 162, 374, 200, "255;190;70"); R(350, 166, 370, 196, "255;230;140"); // farol
}
U.centrarEn(obj("TxtMinaTitulo"), "Mina de las Termitas", 360, 36);

// ---------- Ámbar y piquetas ----------
{
  const max = j.minaPiquetasMax(), prox = j.minaProxima(), dos = function (n) { return String(Math.floor(n)).padStart(2, "0"); };
  [[20, "TxtMinaAmbar", f(m.ambar), "SprMinaAmbar"], [230, "TxtMinaPiquetas", f(m.piquetas) + "/" + f(max), "SprMinaPiquetaChica"]].forEach(function (d) {
    const x = d[0], y = 290;
    R(x + 20, y, x + 190, y + 44, "20;12;8", 200);
    const spr = obj(d[3]);
    if (spr) ubicar(spr, x - 6, y - 8, 60 / (d[3] === "SprMinaAmbar" ? 128 : 192));
    else if (d[3] === "SprMinaAmbar") { circulo(pintor, x + 22, y + 22, 24, "150;80;10"); circulo(pintor, x + 22, y + 22, 19, "255;170;40"); circulo(pintor, x + 16, y + 16, 6, "255;230;150"); }
    else { R(x + 18, y + 8, x + 26, y + 44, "130;80;40"); R(x + 2, y + 2, x + 44, y + 14, "150;150;170"); }
    U.centrarEn(obj(d[1]), d[2], x + 115, y + 22);
  });
  const tp = obj("TxtMinaProxima");
  U.mostrar(tp, prox > 0);
  if (prox > 0) U.centrarEn(tp, "+1 en " + dos(prox / 60) + ":" + dos(prox % 60), 345, 352);
}
// ---------- Botón de excavación automática ----------
{
  const c = AUTO;
  R(c.x1, c.y1, c.x2, c.y2, "60;35;20");
  R(c.x1 + 4, c.y1 + 4, c.x2 - 4, c.y2 - 4, m.auto ? "90;170;60" : "200;140;40");
  R(c.x1 + 4, c.y1 + 4, c.x2 - 4, c.y1 + 26, m.auto ? "130;200;90" : "235;180;80");
  U.centrarEn(obj("TxtMinaAuto"), "Excavación\nautomática\n" + (m.auto ? "ON" : "OFF"), (c.x1 + c.x2) / 2, (c.y1 + c.y2) / 2);
}

// =====================================================================
// Grilla de bloques
// =====================================================================
{
  const sprs = runtimeScene.getObjects("SprMinaBloque") || [];
  sprs.forEach(function (s) { U.mostrar(s, false); });
  R(0, GRILLA.y1 - 8, 720, GRILLA.y1 + j.MINA_FILAS * GRILLA.lado + 8, "60;50;42"); // fondo de la cueva cavada
  let k = 0;
  const COLOR = [["200;140;80", "150;95;50"], ["190;190;185", "130;130;125"], ["110;105;100", "70;65;62"], ["150;90;40", "90;50;20"], ["130;80;40", "80;45;20"]];
  for (let fi = 0; fi < j.MINA_FILAS; fi++) for (let c = 0; c < j.MINA_COL; c++) {
    const x = m.filas[fi][c], z = celda(fi, c);
    if (!x) continue;
    const b = BL[x.t], alcanza = j.minaAlcanza(fi, c), spr = sprs[k];
    if (spr) {
      k++;
      const anim = "b" + String(x.t + 1).padStart(2, "0");
      if (spr.__anim !== anim) { spr.__anim = anim; spr.setAnimationName(anim); }
      ubicar(spr, z.x1, z.y1, GRILLA.lado / 240);
    } else {
      const col = COLOR[x.t] || COLOR[0];
      R(z.x1 + 2, z.y1 + 2, z.x2 - 2, z.y2 - 2, col[1]); R(z.x1 + 6, z.y1 + 6, z.x2 - 6, z.y2 - 10, col[0]);
      R(z.x1 + 14, z.y1 + 14, z.x1 + 30, z.y1 + 20, "255;255;255", 70);                            // brillito
      if (b.nombre === "Veta de ámbar") [[40, 40, 14], [76, 62, 18], [46, 82, 10]].forEach(function (p) { circulo(pintor, z.x1 + p[0], z.y1 + p[1], p[2], "255;170;40"); circulo(pintor, z.x1 + p[0] - 3, z.y1 + p[1] - 3, p[2] / 3, "255;235;160"); });
      if (b.nombre === "Cofre") { R(z.x1 + 26, z.y1 + 40, z.x2 - 26, z.y2 - 26, "120;70;30"); R(z.x1 + 26, z.y1 + 40, z.x2 - 26, z.y1 + 56, "160;100;45"); R(z.x1 + 54, z.y1 + 50, z.x1 + 66, z.y1 + 66, "255;200;50"); }
    }
    // grietas: cuánto le falta (golpes ya dados)
    for (let gk = 0; gk < b.golpes - x.g; gk++) { R(z.x1 + 30 + gk * 22, z.y1 + 30, z.x1 + 36 + gk * 22, z.y2 - 30, "40;25;15"); R(z.x1 + 36 + gk * 22, z.y1 + 52, z.x1 + 52 + gk * 22, z.y1 + 58, "40;25;15"); }
    if (!alcanza) R(z.x1, z.y1, z.x2, z.y2, "0;0;0", 90);  // lo que todavía no se alcanza, más oscuro
  }
  // metros (soga a la izquierda, como LoM)
  const ym = GRILLA.y1 + 3 * GRILLA.lado;
  R(0, ym - 3, 720, ym + 3, "170;120;60");
  const tm = obj("TxtMinaMetros"); U.texto(tm, f(m.metros + 3) + " m"); if (tm) { tm.setX(8); tm.setY(ym - 34); }
}

// ---------- Aviso (se borra solo a los 2,5 segundos) ----------
{
  estado.minaTimer = (estado.minaTimer || 0) + runtimeScene.getTimeManager().getElapsedTime() / 1000;
  if (estado.minaTimer > 2.5) estado.minaAviso = "";
  const av = obj("TxtMinaAviso");
  U.mostrar(av, !!estado.minaAviso);
  if (av && estado.minaAviso) { U.centrarEn(av, estado.minaAviso, 360, 250); const c = U.caja(av, 10); RA(c.x1, c.y1, c.x2, c.y2, "0;0;0", 170); }
}

// =====================================================================
// Herramientas y salida
// =====================================================================
{
  R(0, 1128, 720, 1280, "90;60;35"); R(0, 1128, 720, 1136, "130;90;50");
  const cant = todos("TxtMinaHerr"), cuantos = { taladro: m.taladros, piqueta: m.piquetas, dinamita: m.dinamitas };
  const SPR = { taladro: obj("SprMinaTaladro"), piqueta: obj("SprMinaPiqueta"), dinamita: obj("SprMinaDinamita") };
  HERR.forEach(function (h, i) {
    const elegida = estado.minaHerr === h.id;
    R(h.x1 - 4, h.y1 - 4, h.x2 + 4, h.y2 + 4, elegida ? "255;210;60" : "50;35;25");
    R(h.x1, h.y1, h.x2, h.y2, "120;110;100"); R(h.x1 + 4, h.y1 + 4, h.x2 - 4, h.y2 - 4, "160;150;140");
    const cx = h.cx, cy = (h.y1 + h.y2) / 2;
    if (SPR[h.id]) ubicar(SPR[h.id], h.x1 + 8, h.y1 + 4, 108 / 192);
    else if (h.id === "piqueta") { R(cx - 4, cy - 18, cx + 4, cy + 38, "140;85;40"); R(cx - 36, cy - 30, cx + 36, cy - 16, "120;120;140"); R(cx - 36, cy - 30, cx - 24, cy - 6, "120;120;140"); R(cx + 24, cy - 30, cx + 36, cy - 6, "120;120;140"); }
    else if (h.id === "taladro") { R(cx - 30, cy - 34, cx + 30, cy - 14, "230;180;40"); for (let k = 0; k < 5; k++) R(cx - 22 + k * 4, cy - 14 + k * 9, cx + 22 - k * 4, cy - 6 + k * 9, k % 2 ? "150;150;165" : "190;190;205"); }
    else { [-16, 0, 16].forEach(function (d) { R(cx + d - 7, cy - 26, cx + d + 7, cy + 26, "200;50;40"); }); R(cx - 26, cy - 4, cx + 26, cy + 6, "230;200;120"); R(cx - 2, cy - 40, cx + 2, cy - 26, "60;40;20"); }
    U.centrarEn(cant[i], f(cuantos[h.id]), h.x2 - 26, h.y2 - 18);
  });
  const c = SALIR, cx = (c.x1 + c.x2) / 2, cy = (c.y1 + c.y2) / 2;
  if (!U.cerrarX(runtimeScene, cx, cy, 92)) { // salir: la X de las ventanas (dibujo)
    circulo(pintor, cx, cy, 46, "120;20;20"); circulo(pintor, cx, cy, 41, "220;60;50");
    if (!pintor || !pintor.drawCircle) R(c.x1, c.y1, c.x2, c.y2, "220;60;50");
    R(cx - 22, cy - 22, cx + 4, cy + 22, "255;255;255"); R(cx - 16, cy - 16, cx - 2, cy + 16, "220;60;50"); // puerta
    R(cx - 4, cy - 5, cx + 18, cy + 5, "255;255;255"); R(cx + 14, cy - 12, cx + 22, cy + 12, "255;255;255");  // flecha
  }
}
