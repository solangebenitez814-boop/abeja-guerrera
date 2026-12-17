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
// Ventana "Enhorabuena por conseguir": plantilla de Macarena (ventana_resultados.png, 662x994) a escala 1,06,
// con cinta de título, grilla de 5 columnas con lo que tocó, 2 botones verdes (Invocar 15 / 35) y X para cerrar
const VR = { x: 9, y: 100, esc: 1.06 };
const vr = function (x, y) { return [VR.x + x * VR.esc, VR.y + y * VR.esc]; };
const VENTANA_RES = { x1: VR.x, y1: VR.y, x2: VR.x + 662 * VR.esc, y2: VR.y + 994 * VR.esc };
const zonaVR = function (x1, y1, x2, y2) { const a = vr(x1, y1), b = vr(x2, y2); return { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }; };
const BTN_RES = [zonaVR(90, 788, 315, 862), zonaVR(350, 788, 575, 862)]; // 15 y 35
const CERRAR_RES = zonaVR(283, 885, 380, 980);
// casillero n (0..34): 5 columnas x 7 filas, 70 px de lado en la plantilla
const CASILLA_RES = function (n) { return zonaVR(96 + 100 * (n % 5), 186 + 78 * Math.floor(n / 5), 166 + 100 * (n % 5), 256 + 78 * Math.floor(n / 5)); };
// Los premios aparecen de a uno, en orden, con un saltito (pedido de Agustin: más divertido el gacha).
// paso = segundos entre uno y otro; los Mítico o mejores (rareza >= rara) hacen una pausa y largan un destello de su color.
const REVELA = { inicio: 0.2, paso15: 0.13, paso35: 0.075, pausaRara: 0.45, pop: 0.24, destello: 0.6, rara: 3 };
const tiemposRes = function (res) { // cuándo aparece cada premio y cuándo termina todo
  const paso = res.items.length > 15 ? REVELA.paso35 : REVELA.paso15, ts = [];
  let t = REVELA.inicio;
  res.items.slice(0, 35).forEach(function (it) { if (it.rareza >= REVELA.rara) t += REVELA.pausaRara / 2; ts.push(t); t += paso + (it.rareza >= REVELA.rara ? REVELA.pausaRara / 2 : 0); });
  return { ts: ts, fin: t + REVELA.pop };
};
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

// Invoca y deja abierta la ventana "Enhorabuena" (si subió el nivel de la tienda, lo avisa abajo)
function sortearDeNuevo(t, cantidad, repetida, moneda) {
  if (!j.sortear(t, cantidad, repetida, moneda)) {
    estado.avisoTienda = moneda === "tickets" ? "No te alcanzan los tickets." : moneda === "diamantes" ? "No te alcanzan los diamantes." : "No te alcanzan tickets ni diamantes.";
    return;
  }
  estado.verResultados = true; estado.resT = 0; // empiezan a aparecer de a uno
  if (j.ultimoSorteo.subioA) { estado.avisoTienda = "¡La tienda subió a nivel " + j.ultimoSorteo.subioA + "!"; estado.timerAvisoTienda = 0; }
}

// ---------- Toques ----------
if (toque) {
  if (estado.verProb) {
    // las flechas cambian el nivel que se mira; tocar en otro lado cierra la ventana
    const total = A.BALANCE.nivelesTienda[estado.tienda].length;
    const fl = FLECHA.filter(dentro)[0];
    if (fl) estado.nivelProb = Math.max(1, Math.min(total, (estado.nivelProb || 1) + fl.paso));
    else if (dentro(CERRAR_PROB) || !dentro(PROB)) estado.verProb = false; // la X o tocar afuera cierra
  } else if (estado.verResultados && !dentro(NAV(1)) && !dentro(NAV(2)) && !dentro(NAV(3)) && !U.tocoMazmorras(toque) && !U.tocoPueblo(toque) && !U.tocoJefe(toque)) {
    // ventana "Enhorabuena": los botones verdes vuelven a invocar; la X o tocar afuera cierra
    const t = estado.tienda;
    if (j.ultimoSorteo && (estado.resT || 0) < tiemposRes(j.ultimoSorteo).fin) estado.resT = 99; // tocar mientras aparecen: se muestran todos de una
    else if (dentro(BTN_RES[0])) sortearDeNuevo(t, P.tiradaChica, false);
    else if (dentro(BTN_RES[1])) sortearDeNuevo(t, P.tiradaGrande, true);
    else if (dentro(CERRAR_RES) || !dentro(VENTANA_RES)) estado.verResultados = false;
  } else if (dentro(INFO)) { estado.verProb = true; estado.nivelProb = j.nivelTienda(estado.tienda).nivel; }
  else if (dentro(TAB[0]) || dentro(TAB[1])) {
    const t = dentro(TAB[0]) ? TAB[0].tipo : TAB[1].tipo;
    if (t !== estado.tienda) { estado.tienda = t; estado.verResultados = false; }
  } else if (dentro(BTN.quince)) sortearDeNuevo(estado.tienda, P.tiradaChica, false, "tickets");
  else if (dentro(BTN.quinceD)) sortearDeNuevo(estado.tienda, P.tiradaChica, false, "diamantes");
  else if (dentro(BTN.treinta)) sortearDeNuevo(estado.tienda, P.tiradaGrande, false);
  else if (U.tocoJefe(toque)) { estado.verResultados = false; estado.verProb = false; estado.mensaje = ""; return U.irA(runtimeScene, "JefeInfinito"); }
  else if (U.tocoPueblo(toque)) { estado.verResultados = false; estado.verProb = false; estado.mensaje = ""; return U.irA(runtimeScene, "Pueblo"); }
  else if (dentro(NAV(3))) { estado.verResultados = false; estado.verProb = false; return U.irA(runtimeScene, "Juego"); } // tocar de nuevo Tienda vuelve a la pelea
  else if (U.tocoMazmorras(toque)) { estado.verResultados = false; estado.mensaje = ""; estado.mazScroll = 0; return U.irA(runtimeScene, "Mazmorras"); }
  else if (dentro(NAV(1))) { estado.verResultados = false; estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (dentro(NAV(2))) { estado.verResultados = false; estado.mensaje = ""; return U.irA(runtimeScene, "Clase"); }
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
  const p15 = j.precioSorteo(P.tiradaChica, false), p35 = j.precioSorteo(P.tiradaGrande, false);
  const pago35 = j.comoPagar(tipo, P.tiradaGrande, false);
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
    const ver = !estado.verProb && !estado.verResultados; // con una ventana abierta no se ven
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
    [obj("BtnHabilidades"), "Clase", "170;200;255"], [obj("BtnTienda"), "Tienda", "255;230;150"]];
  const sprNavTienda = obj("SprNavTienda"), sprNavHab = obj("SprNavHabilidades"), sprNavComp = obj("SprNavCompaneros");
  U.botonMazmorras(runtimeScene, pintor, false);
  U.botonPueblo(runtimeScene, pintor, false);
  U.botonJefe(runtimeScene, pintor, false);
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
// Ventana encima: "Enhorabuena por conseguir" (plantilla de Macarena, igual para las 2 tiendas)
// =====================================================================
{
  const aviso = obj("TxtAvisoTienda");
  const res = j.ultimoSorteo;
  const ver = !estado.verProb && !!estado.verResultados && !!res && res.tipo === tipo;
  const ventana = obj("SprVentanaRes"), encima = obj("DibujoFicha") || arriba;
  const iconos = todos("SprResIcono"), nuevos = todos("TxtResNuevo");
  const textos = [obj("TxtResTitulo")].concat(todos("TxtResBoton"), todos("TxtResPrecio"));
  textos.forEach(function (t) { U.mostrar(t, ver); });
  U.mostrar(ventana, ver);
  let usados = 0, nNuevo = 0;
  if (ver) {
    RA(0, 0, 720, 1280, "0;0;0", 140); // oscurece la máquina detrás
    if (ventana) ubicar(ventana, VR.x, VR.y, VR.esc);
    else { RA(VENTANA_RES.x1 + 30, VENTANA_RES.y1 + 150, VENTANA_RES.x2 - 30, VENTANA_RES.y2 - 80, "245;225;185"); BTN_RES.forEach(function (b) { RA(b.x1, b.y1, b.x2, b.y2, "110;190;60"); }); }
    const t = vr(331, 82);
    centrar(obj("TxtResTitulo"), "Enhorabuena por conseguir", t[0], t[1] - 20);
    // grilla: un casillero por tirada, del color de su rareza, con el dibujo de lo que salió
    const anim = tipo === "companeros" ? "c" : "h";
    estado.resT = (estado.resT === undefined ? 99 : estado.resT) + Math.min(0.1, runtimeScene.getTimeManager().getElapsedTime() / 1000);
    const tr = tiemposRes(res), items = res.items.slice(0, 35);
    const caja = function (c, k) { // el casillero n agrandado k veces desde su centro
      const cx = (c.x1 + c.x2) / 2, cy = (c.y1 + c.y2) / 2, m = (c.x2 - c.x1) / 2 * k;
      return { x1: cx - m, y1: cy - m, x2: cx + m, y2: cy + m, cx: cx, cy: cy };
    };
    const redondo = function (x1, y1, x2, y2, r, color, op) {
      if (!encima) return;
      if (encima.drawRoundedRectangle) { encima.setFillColor(color); encima.setFillOpacity(op === undefined ? 255 : op); encima.drawRoundedRectangle(x1, y1, x2, y2, r); }
      else U.rect(encima, x1, y1, x2, y2, color, op);
    };
    const circ = function (x, y, r, color, op) { if (encima && encima.drawCircle) { encima.setFillColor(color); encima.setFillOpacity(op); encima.drawCircle(x, y, r); } };
    // 1) huecos de los que todavía no salieron, y brillo detrás de los raros (abajo de todo)
    items.forEach(function (it, n) {
      const c = CASILLA_RES(n), e = estado.resT - tr.ts[n], color = U.COLORES_GACHA[it.rareza] || "200;200;200";
      if (e < 0) { redondo(c.x1, c.y1, c.x2, c.y2, 10, "150;110;70", 45); return; }
      if (it.rareza >= REVELA.rara) {
        const b = caja(c, 1);
        circ(b.cx, b.cy, (c.x2 - c.x1) * 0.62, color, 70); // brillo que queda
        if (e < REVELA.destello) { const f = e / REVELA.destello; circ(b.cx, b.cy, (c.x2 - c.x1) * (0.6 + 1.1 * f), color, Math.round(200 * (1 - f))); } // destello al salir
      }
    });
    // 2) los casilleros que ya salieron: marco del color de la rareza, con un saltito al aparecer
    items.forEach(function (it, n) {
      const e = estado.resT - tr.ts[n];
      if (e < 0) return;
      const u = Math.min(1, e / REVELA.pop), k = u < 1 ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 1; // crece y se pasa un poquito (easeOutBack)
      const c = caja(CASILLA_RES(n), Math.max(0.05, k)), color = U.COLORES_GACHA[it.rareza] || "200;200;200";
      redondo(c.x1 - 4, c.y1 - 4, c.x2 + 4, c.y2 + 4, 12, "110;70;35");
      redondo(c.x1, c.y1, c.x2, c.y2, 10, color);
      redondo(c.x1 + 4, c.y1 + 4, c.x2 - 4, c.y2 - 4, 7, "255;248;230", 170);
      redondo(c.x1 + 4, c.y1 + 4, c.x2 - 4, (c.y1 + c.y2) / 2, 7, "255;255;255", 60); // brillito arriba
      const ic = iconos[usados];
      if (ic && it.k >= 0) {
        usados++;
        const nombre = anim + String(it.k + 1).padStart(2, "0");
        if (ic.__anim !== nombre) { ic.__anim = nombre; ic.setAnimationName(nombre); }
        const lado = c.x2 - c.x1 - 6;
        ubicar(ic, c.x1 + 3, c.y1 + 3, lado / 224);
      }
      if (it.nuevo && u >= 1 && nuevos[nNuevo]) centrar(nuevos[nNuevo++], "¡Nuevo!", c.cx, c.y2 - 14);
    });
    // botones verdes: invocar otra vez (precio arriba, con su ticket o diamante)
    const botones = todos("TxtResBoton"), precios = todos("TxtResPrecio"), monedas = todos("SprResMoneda");
    [[P.tiradaChica, false], [P.tiradaGrande, true]].forEach(function (b, i) {
      const z = BTN_RES[i], cx = (z.x1 + z.x2) / 2;
      const pago = j.comoPagar(tipo, b[0], b[1]) || { moneda: "tickets", precio: j.precioSorteo(b[0], b[1]).tickets };
      centrar(botones[i], "Invocar " + b[0] + " veces", cx, (z.y1 + z.y2) / 2 - 16);
      const precio = String(pago.precio), ancho = 44 + 15 * precio.length;
      centrar(precios[i], precio, cx + 22, z.y1 - 40);
      const m = monedas[i];
      if (m) {
        const nombre = pago.moneda === "diamantes" ? "diamante" : tipo === "companeros" ? "comp" : "hab";
        if (m.__anim !== nombre) { m.__anim = nombre; m.setAnimationName(nombre); }
        ubicar(m, cx - ancho / 2 + 10, z.y1 - 44, pago.moneda === "diamantes" ? 0.2 : 0.17);
      }
      const alcanza = !!j.comoPagar(tipo, b[0], b[1]);
      if (botones[i]) U.ponerColor(botones[i], alcanza ? "255;255;255" : "200;190;170");
    });
    todos("SprResMoneda").forEach(function (m) { U.mostrar(m, true); });
  } else todos("SprResMoneda").forEach(function (m) { U.mostrar(m, false); });
  for (; usados < iconos.length; usados++) U.mostrar(iconos[usados], false);
  for (; nNuevo < nuevos.length; nNuevo++) U.mostrar(nuevos[nNuevo], false);
  // Aviso corto (por ejemplo, si no alcanzan los tickets o si subió el nivel de la tienda)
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
