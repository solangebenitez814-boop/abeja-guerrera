// =====================================================================
// PANTALLA "Tienda": la máquina de sorteos (gacha), como en Legend of Mushroom.
//   arriba:  diamantes, tickets de habilidad y tickets de compañero
//   tabla de madera: pestañas "Habilidad" / "Compañero"
//   esferas: las habilidades ya vienen dibujadas en el fondo (dibujo de Macarena)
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
const BARRA = { x1: 186, y1: 860, x2: 487, y2: 890, placaX2: 252 };
const INFO = { x1: 494, y1: 852, x2: 534, y2: 892 };
const BTN = { quince: { x1: 71, y1: 903, x2: 333, y2: 1004 }, quinceD: { x1: 386, y1: 903, x2: 652, y2: 1004 }, treinta: { x1: 181, y1: 1033, x2: 543, y2: 1152 } };
const PANEL = { x1: 70, y1: 340, x2: 650, y2: 840 }; // ventana de resultados
// Ventana (i) de probabilidades: plantilla de Macarena (ventana_probabilidades.png, 756x1344) a escala 0,82
// con cinta de título, < Nivel N >, 8 filas (una por rareza) y botón X para cerrar
const VP = { x: 50, y: 80, esc: 0.82 };
const vp = function (x, y) { return [VP.x + x * VP.esc, VP.y + y * VP.esc]; };
const PROB = { x1: VP.x, y1: VP.y, x2: VP.x + 756 * VP.esc, y2: VP.y + 1344 * VP.esc };
const FLECHA = [{ x1: 195, y1: 220, x2: 285, y2: 290, paso: -1 }, { x1: 445, y1: 220, x2: 535, y2: 290, paso: 1 }];
const CERRAR_PROB = { x1: 312, y1: 1043, x2: 412, y2: 1143 };
const FILA_PROB = function (i) { const a = vp(72, 352 + 82 * i), b = vp(695, 416 + 82 * i); return { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }; };
// Barra de abajo: Compañeros (1), Habilidades (2) y Tienda (3). La pelea es la pantalla base: no tiene botón (pedido de Macarena).
const NAV = function (i) { return i === 0 ? { x1: -999, y1: -999, x2: -998, y2: -998 } : { x1: 240 * (i - 1) + 30, y1: 1214, x2: 240 * (i - 1) + 210, y2: 1280 }; };

// ---------- Toques ----------
if (toque) {
  if (estado.verProb) {
    // las flechas cambian el nivel que se mira; tocar en otro lado cierra la ventana
    const total = A.BALANCE.nivelesTienda[estado.tienda].length;
    const fl = FLECHA.filter(dentro)[0];
    if (fl) estado.nivelProb = Math.max(1, Math.min(total, (estado.nivelProb || 1) + fl.paso));
    else if (dentro(CERRAR_PROB) || !dentro(PROB)) estado.verProb = false; // la X o tocar afuera cierra
  } else if (dentro(INFO)) { estado.verProb = true; estado.nivelProb = j.nivelTienda(estado.tienda).nivel; }
  else if (dentro(TAB[0]) || dentro(TAB[1])) {
    const t = dentro(TAB[0]) ? TAB[0].tipo : TAB[1].tipo;
    if (t !== estado.tienda) { estado.tienda = t; estado.verResultados = false; }
  } else if (dentro(BTN.quince)) { if (j.sortear(estado.tienda, P.tiradaChica, false, "tickets")) estado.verResultados = true; else estado.avisoTienda = "No te alcanzan los tickets."; }
  else if (dentro(BTN.quinceD)) { if (j.sortear(estado.tienda, P.tiradaChica, false, "diamantes")) estado.verResultados = true; else estado.avisoTienda = "No te alcanzan los diamantes."; }
  else if (dentro(BTN.treinta)) { if (j.sortear(estado.tienda, P.tiradaGrande, estado.verResultados)) estado.verResultados = true; else estado.avisoTienda = "No te alcanzan tickets ni diamantes."; }
  else if (dentro(NAV(3))) { estado.verResultados = false; estado.verProb = false; return U.irA(runtimeScene, "Juego"); } // tocar de nuevo Tienda vuelve a la pelea
  else if (dentro(NAV(1))) { estado.verResultados = false; estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (dentro(NAV(2))) { estado.verResultados = false; estado.mensaje = ""; return U.irA(runtimeScene, "Habilidades"); }
  else if (estado.verResultados) estado.verResultados = false; // tocar en otro lado cierra los resultados
}
const tipo = estado.tienda;

// =====================================================================
// Fondo, monedas y pestañas
// =====================================================================
const fondo = obj("SprFondoTienda");
if (fondo) {
  // cada tienda con su máquina: habilidades o compañeros (pedido de Macarena)
  const anim = tipo === "companeros" ? "companeros" : "maquina";
  if (fondo.__anim !== anim) { fondo.__anim = anim; fondo.setAnimationName(anim); }
  ubicar(fondo, 0, 0, 1);
} else R(0, 0, 720, 1280, "200;150;60");
const monedas = [["Diamantes", g.diamantes, "255;120;200"], ["Tickets habilidad", g.tickets.habilidades, "255;210;60"], ["Tickets compañero", g.tickets.companeros, "190;130;255"]];
todos("TxtMoneda").forEach(function (t, i) {
  const c = MONEDAS[i]; if (!c) return;
  R(c.x1, c.y1, c.x2, c.y2, "60;40;25", 210);
  const ic = obj(["SprDiamante", "SprTicketHab", "SprTicketComp"][i]); // dibujos del hilo de arte
  if (ic) { ic.setScale(i === 0 ? 0.22 : 0.19); ic.setX(c.x1 - (i === 0 ? 4 : 8)); ic.setY(c.y1 - (i === 0 ? -2 : 2)); }
  else R(c.x1 + 6, c.y1 + 7, c.x1 + 30, c.y2 - 7, monedas[i][2]); // ícono provisorio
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
  const pago35Moneda = pago35 ? pago35.moneda : "tickets", precio35 = pago35 ? pago35.precio : p35.tickets;
  // [texto, zona, precio, moneda, alcanza]: arriba "Invocar N veces" y abajo el dibujo del ticket o diamante con el precio
  const botones = [
    [obj("BtnSortear15"), BTN.quince, P.tiradaChica, p15.tickets, "tickets", g.tickets[tipo] >= p15.tickets],
    [obj("BtnSortear15D"), BTN.quinceD, P.tiradaChica, p15.diamantes, "diamantes", g.diamantes >= p15.diamantes],
    [obj("BtnSortear35"), BTN.treinta, P.tiradaGrande, precio35, pago35Moneda, !!pago35],
  ];
  const tickets = todos("SprBtnTicket"), diamantes = todos("SprBtnDiamante");
  let nt = 0, nd = 0;
  const animTicket = tipo === "companeros" ? "comp" : "hab";
  botones.forEach(function (b) {
    if (!fondo) R(b[1].x1, b[1].y1, b[1].x2, b[1].y2, "255;190;40");
    const cx = (b[1].x1 + b[1].x2) / 2, y = (b[1].y1 + b[1].y2) / 2 - 32;
    const ic = b[4] === "tickets" ? tickets[nt++] : diamantes[nd++];
    const ver = !estado.verProb; // con la ventana de probabilidades abierta no se ven
    const espacios = ic ? "    " : "", precio = String(b[3]);
    centrar(b[0], "Invocar " + b[2] + " veces\n" + espacios + precio + (ic ? "" : " " + b[4]), cx, y);
    if (b[0]) U.ponerColor(b[0], b[5] ? "255;255;255" : "200;190;170");
    U.mostrar(b[0], ver);
    if (ic) {
      // el dibujo va justo antes del número (4 espacios ≈ 27 px, cada número ≈ 13 px)
      const ancho = 27 + 13.3 * precio.length, x = cx - ancho / 2 + 27 - 40;
      if (b[4] === "tickets" && ic.__anim !== animTicket) { ic.__anim = animTicket; ic.setAnimationName(animTicket); }
      ubicar(ic, x, y + 26, b[4] === "tickets" ? 0.17 : 0.2);
      U.mostrar(ic, ver);
      if (U.ponerColor) U.ponerColor(ic, b[5] ? "255;255;255" : "170;170;170");
    }
  });
  for (; nt < tickets.length; nt++) U.mostrar(tickets[nt], false);
  for (; nd < diamantes.length; nd++) U.mostrar(diamantes[nd], false);
}

// =====================================================================
// Pestañas de abajo (la Tienda marcada)
// =====================================================================
{
  const pestanas = [[obj("BtnNavJuego"), "Pelea", "255;209;26"], [obj("BtnCompaneros"), "Compañeros", "255;170;220"],
    [obj("BtnHabilidades"), "Habilidades", "170;200;255"], [obj("BtnTienda"), "Tienda", "255;230;150"]];
  const sprNavTienda = obj("SprNavTienda"), sprNavHab = obj("SprNavHabilidades"), sprNavComp = obj("SprNavCompaneros");
  pestanas.forEach(function (p, i) {
    const c = NAV(i);
    if (i === 0) { U.mostrar(p[0], false); return; } // sin botón de pelea
    if (i === 3) R(c.x1 + 40, c.y1 + 2, c.x2 - 40, c.y2 - 2, "255;230;150", 140); // la abierta, resaltada
    if (i === 3 && sprNavTienda) { U.texto(p[0], ""); ubicar(sprNavTienda, (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    if (i === 2 && sprNavHab) { U.texto(p[0], ""); ubicar(sprNavHab, (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    if (i === 1 && sprNavComp) { U.texto(p[0], ""); ubicar(sprNavComp, (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    R(c.x1, c.y1, c.x2, c.y2, "90;70;50");
    R(c.x1 + 6, c.y1 + 6, c.x2 - 6, c.y2 - 6, p[2], i === 3 ? 255 : 170);
    centrar(p[0], p[1], (c.x1 + c.x2) / 2, c.y1 + 20);
    if (p[0]) U.ponerColor(p[0], "0;0;0");
  });
}

// =====================================================================
// Ventana encima: resultados ("¡Enhorabuena!")
// =====================================================================
{
  const det = obj("TxtTiendaDetalle"), aviso = obj("TxtAvisoTienda");
  let texto = "";
  if (!estado.verProb && estado.verResultados && j.ultimoSorteo && j.ultimoSorteo.tipo === tipo) {
    texto = "¡Enhorabuena por conseguir!\n\n";
    j.ultimoSorteo.resultados.forEach(function (n, r) { if (n > 0) texto += RG[r].nombre + "  ×" + n + "\n"; });
    if (j.ultimoSorteo.nuevas && j.ultimoSorteo.nuevas.length) {
      const LS = tipo === "companeros" ? A.BALANCE.companeros : H;
      texto += (tipo === "companeros" ? "\n¡Nuevos!  " : "\n¡Nuevas!  ") + j.ultimoSorteo.nuevas.map(function (k) { return LS[k].nombre; }).join(", ").replace(/(([^,]*,){2})/g, "$1\n") + "\n";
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

// =====================================================================
// Ventana (i): Información sobre probabilidades (‹ Nivel N ›, una fila por rareza)
// =====================================================================
{
  const niveles = A.BALANCE.nivelesTienda[tipo];
  const ver = !!estado.verProb;
  const nombres = todos("TxtProbNombre"), valores = todos("TxtProbValor");
  ["TxtProbTitulo", "TxtProbNivel", "TxtProbSub", "TxtProbPie"].forEach(function (n) { U.mostrar(obj(n), ver); });
  nombres.concat(valores).forEach(function (t) { U.mostrar(t, ver); });
  const ventana = obj("SprVentanaProb"), encima = obj("DibujoFicha") || arriba;
  U.mostrar(ventana, ver);
  if (ver) {
    const n = Math.max(1, Math.min(niveles.length, estado.nivelProb || 1));
    const nivel = niveles[n - 1];
    RA(0, 0, 720, 1280, "0;0;0", 140); // oscurece la máquina detrás
    if (ventana) ubicar(ventana, VP.x, VP.y, VP.esc);
    else { RA(PROB.x1, PROB.y1 + 40, PROB.x2, PROB.y2 - 60, "250;236;205"); RA(177, 133, 550, 207, "80;50;30"); RA(265, 232, 465, 277, "120;115;100"); }
    centrar(obj("TxtProbTitulo"), "Probabilidades", 363, 152);
    centrar(obj("TxtProbNivel"), "Nivel " + n, 365, 240);
    centrar(obj("TxtProbSub"), "Probabilidad de obtención en cada nivel", 365, 292);
    RG.forEach(function (r, i) {
      const c = FILA_PROB(i), color = U.COLORES_GACHA[i], my = (c.y1 + c.y2) / 2;
      U.rect(encima, c.x1 + 16, my - 15, c.x1 + 46, my + 15, "70;45;25");
      U.rect(encima, c.x1 + 19, my - 12, c.x1 + 43, my + 12, color);
      const tn = nombres[i], tv = valores[i];
      if (tn) { U.texto(tn, r.nombre); U.ponerColor(tn, color); tn.setX(c.x1 + 62); tn.setY(my - 15); }
      if (tv) {
        U.texto(tv, String(Math.round(nivel.prob[i] * 10000) / 100).replace(".", ",") + "%");
        const a = tv.getAABB(); tv.setX(c.x2 - 22 - (a.max[0] - a.min[0])); tv.setY(my - 15);
      }
    });
    centrar(obj("TxtProbPie"), "El nivel de invocación sube tras cierto número de invocaciones.", 363, 956);
  }
}
