// =====================================================================
// PANTALLA "Tienda": la máquina de sorteos (gacha), como en Legend of Mushroom.
//   arriba:  diamantes, tickets de habilidad y tickets de compañero
//   tabla de madera: pestañas "Habilidad" / "Compañero"
//   esferas: adentro se ven las habilidades que pueden salir
//   barra:   nivel de la tienda (Lv.N, tiradas x/y) y (i) con las probabilidades
//   botones: Invocar 15 (tickets), Invocar 15 (diamantes), Invocar 35
//   abajo:   pestañas
// Medidas en píxeles de la pantalla de 720 x 1280 (el fondo es fondo_tienda_habilidades.png).
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato, P = A.BALANCE.parametros, RG = A.BALANCE.rarezasGacha, H = A.BALANCE.habilidades;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };
const toque = U.toque(runtimeScene);
const dentro = function (c) { return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2; };

U.avanzar(runtimeScene);

const pintor = obj("Dibujo"), arriba = obj("DibujoArriba");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };
const RA = function (x1, y1, x2, y2, c, op) { U.rect(arriba, x1, y1, x2, y2, c, op); };
const centrar = function (t, s, cx, y) {
  if (!t) return;
  U.texto(t, s);
  const a = t.getAABB();
  t.setX(cx - (a.max[0] - a.min[0]) / 2); t.setY(y);
};
const ubicar = function (spr, x, y, esc) { if (!spr) return; U.mostrar(spr, true); spr.setScale(esc); spr.setX(x); spr.setY(y); };

// ---------- Zonas ----------
const TABLA = { x1: 171, y1: 233, x2: 533, y2: 314 };
const TAB = [{ x1: 178, y1: 240, x2: 352, y2: 307, tipo: "habilidades", nombre: "Habilidad" },
  { x1: 352, y1: 240, x2: 526, y2: 307, tipo: "companeros", nombre: "Compañero" }];
const MONEDAS = [{ x1: 40, y1: 176, x2: 240, y2: 214 }, { x1: 260, y1: 176, x2: 460, y2: 214 }, { x1: 480, y1: 176, x2: 680, y2: 214 }];
// Esferas de vidrio vacías del dibujo (centro y radio): 2 estantes y las 3 grandes de adelante
const ESFERAS = [[281, 481, 34], [357, 481, 34], [435, 481, 34], [511, 481, 34],
  [205, 584, 34], [281, 584, 34], [357, 584, 34], [435, 584, 34], [511, 584, 34],
  [220, 765, 58], [358, 760, 66], [497, 760, 56]];
const BARRA = { x1: 186, y1: 860, x2: 487, y2: 890, placaX2: 252 };
const INFO = { x1: 494, y1: 852, x2: 534, y2: 892 };
const BTN = { quince: { x1: 71, y1: 903, x2: 333, y2: 1004 }, quinceD: { x1: 386, y1: 903, x2: 652, y2: 1004 }, treinta: { x1: 181, y1: 1033, x2: 543, y2: 1152 } };
const PANEL = { x1: 70, y1: 340, x2: 650, y2: 840 }; // ventana de resultados y de probabilidades
const NAV = function (i) { return { x1: 180 * i, y1: 1214, x2: 180 * i + 178, y2: 1280 }; };

// ---------- Toques ----------
if (toque) {
  if (estado.verProb) estado.verProb = false; // cualquier toque cierra las probabilidades
  else if (dentro(INFO)) estado.verProb = true;
  else if (dentro(TAB[0]) || dentro(TAB[1])) {
    const t = dentro(TAB[0]) ? TAB[0].tipo : TAB[1].tipo;
    if (t !== estado.tienda) { estado.tienda = t; estado.verResultados = false; }
  } else if (dentro(BTN.quince)) { if (j.sortear(estado.tienda, P.tiradaChica, false, "tickets")) estado.verResultados = true; else estado.avisoTienda = "No te alcanzan los tickets."; }
  else if (dentro(BTN.quinceD)) { if (j.sortear(estado.tienda, P.tiradaChica, false, "diamantes")) estado.verResultados = true; else estado.avisoTienda = "No te alcanzan los diamantes."; }
  else if (dentro(BTN.treinta)) { if (j.sortear(estado.tienda, P.tiradaGrande, estado.verResultados)) estado.verResultados = true; else estado.avisoTienda = "No te alcanzan tickets ni diamantes."; }
  else if (dentro(NAV(0))) { estado.verResultados = false; return U.irA(runtimeScene, "Juego"); }
  else if (dentro(NAV(1))) { estado.verResultados = false; estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (dentro(NAV(2))) { estado.verResultados = false; estado.mensaje = ""; return U.irA(runtimeScene, "Habilidades"); }
  else if (estado.verResultados) estado.verResultados = false; // tocar en otro lado cierra los resultados
}
const tipo = estado.tienda;

// =====================================================================
// Fondo, monedas y pestañas
// =====================================================================
const fondo = obj("SprFondoTienda");
if (fondo) ubicar(fondo, 0, 0, 1); else R(0, 0, 720, 1280, "200;150;60");
const monedas = [["Diamantes", g.diamantes, "255;120;200"], ["Tickets habilidad", g.tickets.habilidades, "255;210;60"], ["Tickets compañero", g.tickets.companeros, "190;130;255"]];
todos("TxtMoneda").forEach(function (t, i) {
  const c = MONEDAS[i]; if (!c) return;
  R(c.x1, c.y1, c.x2, c.y2, "60;40;25", 210);
  R(c.x1 + 6, c.y1 + 7, c.x1 + 30, c.y2 - 7, monedas[i][2]); // ícono provisorio
  U.texto(t, f(monedas[i][1])); t.setX(c.x1 + 40); t.setY(c.y1 + 6);
});
todos("TxtMonedaNombre").forEach(function (t, i) { const c = MONEDAS[i]; if (c) centrar(t, monedas[i][0], (c.x1 + c.x2) / 2, c.y1 - 24); });

TAB.forEach(function (c, i) {
  const activa = c.tipo === tipo, t = todos("TxtTab")[i];
  if (activa) { R(c.x1, c.y1, c.x2, c.y2, "255;225;110"); R(c.x1 + 5, c.y1 + 5, c.x2 - 5, c.y2 - 5, "245;160;40"); }
  centrar(t, c.nombre, (c.x1 + c.x2) / 2, c.y1 + 18);
  if (t) U.ponerColor(t, activa ? "255;255;255" : "230;210;170");
});

// =====================================================================
// Esferas: las habilidades que pueden salir en este nivel de tienda
// (en Compañeros quedan vacías hasta que haya dibujos de compañeros)
// =====================================================================
{
  const nivel = j.nivelTienda(tipo);
  let mejor = 0;
  nivel.prob.forEach(function (p, r) { if (p > 0) mejor = r; });
  // De la mejor rareza que puede salir para abajo, una de cada una y después se repite
  const muestra = [];
  for (let r = mejor; r >= 0; r--) H.forEach(function (h, k) { if (h.rareza === r) muestra.push(k); });
  const esferas = todos("SprEsfera");
  ESFERAS.forEach(function (e, n) {
    const s = esferas[n];
    if (!s) return;
    if (tipo !== "habilidades" || !muestra.length) { U.mostrar(s, false); return; }
    // las 3 grandes de adelante muestran las mejores; los estantes, el resto
    const k = n >= 9 ? muestra[(n - 9) % muestra.length] : muestra[(3 + n) % muestra.length];
    const anim = "h" + (k < 9 ? "0" : "") + (k + 1);
    if (s.__anim !== anim) { s.__anim = anim; s.setAnimationName(anim); }
    const lado = e[2] * 1.75;
    ubicar(s, e[0] - lado / 2, e[1] - lado / 2, lado / 224);
    if (s.setOpacity) s.setOpacity(215); // un poco transparente: se ve "adentro" del vidrio
  });
}

// =====================================================================
// Barra de nivel de la tienda
// =====================================================================
{
  const nivel = j.nivelTienda(tipo), siguiente = j.siguienteNivelTienda(tipo);
  const hechas = g.tiradas[tipo] - nivel.tiradas, faltan = siguiente ? siguiente.tiradas - nivel.tiradas : 0;
  const lleno = siguiente ? Math.min(1, hechas / faltan) : 1;
  const x1 = BARRA.placaX2 + 4, x2 = BARRA.x2 - 6;
  if (!fondo) R(BARRA.x1, BARRA.y1, BARRA.x2, BARRA.y2, "60;40;25");
  R(x1, BARRA.y1 + 6, x1 + (x2 - x1) * lleno, BARRA.y2 - 6, "90;210;90");
  centrar(obj("TxtNivelLv"), "Lv." + nivel.nivel, (BARRA.x1 + BARRA.placaX2) / 2, BARRA.y1 + 4);
  centrar(obj("TxtNivelTienda"), siguiente ? hechas + "/" + faltan : "MÁX", (x1 + x2) / 2, BARRA.y1 + 3);
  const info = obj("SprInfoTienda");
  if (info) ubicar(info, INFO.x1, INFO.y1, (INFO.x2 - INFO.x1) / 96); else R(INFO.x1, INFO.y1, INFO.x2, INFO.y2, "255;200;40");
}

// =====================================================================
// Botones de invocar
// =====================================================================
{
  const p15 = j.precioSorteo(P.tiradaChica, false), p35 = j.precioSorteo(P.tiradaGrande, estado.verResultados);
  const pago35 = j.comoPagar(tipo, P.tiradaGrande, estado.verResultados);
  const botones = [
    [obj("BtnSortear15"), BTN.quince, "Invocar " + P.tiradaChica + " veces\n" + p15.tickets + " tickets", g.tickets[tipo] >= p15.tickets],
    [obj("BtnSortear15D"), BTN.quinceD, "Invocar " + P.tiradaChica + " veces\n" + p15.diamantes + " diamantes", g.diamantes >= p15.diamantes],
    [obj("BtnSortear35"), BTN.treinta, "Invocar " + P.tiradaGrande + " veces\n" +
      (pago35 ? pago35.precio + " " + pago35.moneda : p35.tickets + " tickets o " + p35.diamantes + " diamantes"), !!pago35],
  ];
  botones.forEach(function (b) {
    if (!fondo) R(b[1].x1, b[1].y1, b[1].x2, b[1].y2, "255;190;40");
    centrar(b[0], b[2], (b[1].x1 + b[1].x2) / 2, (b[1].y1 + b[1].y2) / 2 - 32);
    if (b[0]) U.ponerColor(b[0], b[3] ? "255;255;255" : "200;190;170");
  });
}

// =====================================================================
// Pestañas de abajo (la Tienda marcada)
// =====================================================================
{
  const pestanas = [[obj("BtnNavJuego"), "Pelea", "255;209;26"], [obj("BtnCompaneros"), "Compañeros", "255;170;220"],
    [obj("BtnHabilidades"), "Habilidades", "170;200;255"], [obj("BtnTienda"), "Tienda", "255;230;150"]];
  const sprNavTienda = obj("SprNavTienda"), sprNavHab = obj("SprNavHabilidades");
  pestanas.forEach(function (p, i) {
    const c = NAV(i);
    if (i === 3 && sprNavTienda) { U.texto(p[0], ""); ubicar(sprNavTienda, (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    if (i === 2 && sprNavHab) { U.texto(p[0], ""); ubicar(sprNavHab, (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    R(c.x1, c.y1, c.x2, c.y2, "90;70;50");
    R(c.x1 + 6, c.y1 + 6, c.x2 - 6, c.y2 - 6, p[2], i === 3 ? 255 : 170);
    centrar(p[0], p[1], (c.x1 + c.x2) / 2, c.y1 + 20);
    if (p[0]) U.ponerColor(p[0], "0;0;0");
  });
}

// =====================================================================
// Ventana encima: resultados ("¡Enhorabuena!") o probabilidades (i)
// =====================================================================
{
  const det = obj("TxtTiendaDetalle"), aviso = obj("TxtAvisoTienda");
  let texto = "";
  if (estado.verProb) {
    const nivel = j.nivelTienda(tipo);
    let mejor = 0;
    nivel.prob.forEach(function (p, r) { if (p > 0) mejor = r; });
    texto = "PROBABILIDADES (nivel " + nivel.nivel + ")\n\n";
    RG.forEach(function (r, i) {
      const p = nivel.prob[i];
      texto += r.nombre + "  " + (p > 0 ? String(Math.round(p * 1000) / 10).replace(".", ",") + " %" : "— (con más nivel)") + "\n";
    });
    texto += "\n" + (mejor >= 3 ? "Mítico o mejor" : RG[mejor].nombre) + " asegurado en " + (P.garantiaCada - g.garantia[tipo]) + " tiradas.\n" +
      "Repetir " + P.tiradaGrande + " desde los resultados: " + P.tiradaGrandeRepetidaTickets + " tickets.";
  } else if (estado.verResultados && j.ultimoSorteo && j.ultimoSorteo.tipo === tipo) {
    texto = "¡Enhorabuena por conseguir!\n\n";
    j.ultimoSorteo.resultados.forEach(function (n, r) { if (n > 0) texto += RG[r].nombre + "  ×" + n + "\n"; });
    if (j.ultimoSorteo.nuevas && j.ultimoSorteo.nuevas.length) {
      texto += "\n¡Nuevas!  " + j.ultimoSorteo.nuevas.map(function (k) { return H[k].nombre; }).join(", ").replace(/(([^,]*,){2})/g, "$1\n") + "\n";
    }
    if (j.ultimoSorteo.subioA) texto += "\n¡La tienda subió a nivel " + j.ultimoSorteo.subioA + "!\nAhora salen mejores rarezas.";
  }
  U.mostrar(det, !!texto);
  if (texto) {
    RA(PANEL.x1 - 6, PANEL.y1 - 6, PANEL.x2 + 6, PANEL.y2 + 6, "110;70;35");
    RA(PANEL.x1, PANEL.y1, PANEL.x2, PANEL.y2, "250;236;205");
    U.texto(det, texto); det.setX(PANEL.x1 + 28); det.setY(PANEL.y1 + 24);
  }
  // Aviso corto (por ejemplo, si no alcanzan los tickets)
  U.mostrar(aviso, !!estado.avisoTienda);
  if (estado.avisoTienda) {
    centrar(aviso, estado.avisoTienda, 360, 1160);
    estado.timerAvisoTienda = (estado.timerAvisoTienda || 0) + runtimeScene.getTimeManager().getElapsedTime() / 1000;
    if (estado.timerAvisoTienda > 2.5) { estado.avisoTienda = ""; estado.timerAvisoTienda = 0; }
  }
}
