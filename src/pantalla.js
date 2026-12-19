// =====================================================================
// PANTALLA "Juego" (distribución estilo Idle RPG, como Legend of Mushroom):
//   arriba:  perfil (nivel, experiencia, poder), monedas y etapa
//   centro:  la pelea con los números de daño
//   fila:    botón AUTO y las 5 habilidades
//   panel:   inventario: 10 espacios de equipo (izquierda) y casilleros de
//            sistemas futuros (derecha). Los compañeros equipados vuelan al lado de la abeja.
//   abajo:   mejorar colmena, la colmena grande, Auto, noticias y pestañas
// Los rectángulos de color son provisorios: ahí van los sprites del arte.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato, P = A.BALANCE.parametros;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };
const toque = U.toque(runtimeScene);
const tocado = function (o) { return U.tocado(toque, o); };
const dentro = function (x1, y1, x2, y2) { return !!toque && toque.x >= x1 && toque.x <= x2 && toque.y >= y1 && toque.y <= y2; };

U.avanzar(runtimeScene);
const sonar = function (n, vol) { return U.sonido(runtimeScene, n, vol); }; // efectos de sonido (docs/sonido/lista_sonidos.md)
{ // sube de nivel la abeja / gana la etapa (le ganó al jefe): se miran contra el cuadro anterior
  const S = estado.sonidoAntes = estado.sonidoAntes || { nivel: g.nivel, etapa: g.etapa };
  if (g.nivel > S.nivel) sonar("nivel_sube");
  else if (g.etapa > S.etapa) sonar("victoria");
  S.nivel = g.nivel; S.etapa = g.etapa;
}

const pintor = obj("Dibujo");
const pintorArriba = obj("DibujoArriba");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };

// Zonas fijas (en píxeles de la pantalla de 720 x 1280)
// Fila redonda: AUTO, poder base y 5 habilidades (casilleros de 80, centros cada 102 px)
const FILA = function (k) { const cx = 52 + 102 * k; return { x1: cx - 40, y1: 606, x2: cx + 40, y2: 686, cx: cx }; };
const HAB = function (i) { return FILA(i + 2); };
// Panel de inventario + madera de abajo: un solo dibujo de 720x578 desde y 702. Las casillas
// usan las medidas del panel viejo (1244x667 estirado a 720x355), que coinciden con este.
// Casilleros en el orden del dibujo (centros en px del dibujo); "extra" y los de abajo a la
// derecha quedan para sistemas futuros (montura, artefacto, alas).
const PANEL = { x: 0, y: 702, esc: 0.532, escX: 720 / 1244 };
const CASILLAS = [
  ["arma", 139, 183], ["casco", 323, 183], ["antifaz", 507, 183], ["hombreras", 689, 183], ["extra_1", 915, 183], ["extra_2", 1097, 183],
  ["pechera", 139, 355], ["brazalete", 323, 355], ["guantes", 507, 355], ["cinturon", 689, 355], ["extra_3", 915, 355], ["extra_4", 1097, 355],
  ["pantalones", 139, 527], ["zapatos", 323, 527], ["montura", 507, 527], ["artefacto", 689, 527], ["alas", 915, 527],
];
const centroCasilla = function (c) { return { x: PANEL.x + c[1] * PANEL.escX, y: PANEL.y + c[2] * PANEL.esc }; };
const LADO = 150 * PANEL.esc; // lado de un casillero en pantalla
const sinTilde = function (t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
// Dibujos del equipo (hilo de arte, 15-dic): cuántos diseños (letras) tiene cada pieza y cada familia de armas
const DISENOS = {"antifaz": ["a", "b", "c"], "brazalete": ["a", "b", "c"], "casco": ["a", "b", "c", "d"], "cinturon": ["a", "b", "c"], "guantes": ["a", "b", "c"], "hombreras": ["a", "b"], "pantalones": ["a", "b"], "pechera": ["a", "b"], "zapatos": ["a", "b"]};
const DISENOS_ARMA = {"aguijon": ["a", "b", "c", "d"], "arquero": ["a", "b", "c"], "arquero_luz": ["a", "b", "c"], "arquero_oscuridad": ["a", "b", "c", "d"], "espadachin": ["a", "b", "c"], "espadachin_luz": ["a", "b", "c", "d"], "espadachin_oscuridad": ["a", "b", "c", "d"], "mago": ["a", "b", "c", "d"], "mago_luz": ["a", "b", "c", "d"], "mago_oscuridad": ["a", "b", "c", "d"]};
// Anclajes sobre la skin de 320 (hilo de arte): [arma x, y, tam, antifaz x, y, tam]. El agarre del arma es el punto
// AGARRE del ícono (fracción) y va en el puño; el antifaz va centrado. El casco NO se dibuja en el personaje (Macarena).
const AGARRE = [0.22, 0.78];
const ANCLAJES = {
  base: [252, 200, 188, 198, 120, 104],
  aventurera: [240, 213, 169, 195, 142, 93],
  mago: [238, 212, 169, 191, 142, 90],
  arquero: [247, 203, 156, 191, 128, 90],
  espadachin: [252, 197, 188, 198, 121, 104],
  mago_luz_50: [238, 215, 153, 186, 163, 81],
  mago_luz_70: [252, 190, 162, 182, 142, 85],
  mago_luz_100: [245, 152, 156, 166, 112, 65],
  mago_luz_150: [225, 198, 130, 162, 154, 70],
  mago_luz_200: [245, 166, 143, 165, 130, 93],
  mago_luz_despertar: [250, 168, 140, 165, 101, 93],
  mago_oscuridad_50: [240, 206, 156, 185, 155, 78],
  mago_oscuridad_70: [240, 178, 166, 172, 131, 101],
  mago_oscuridad_100: [245, 158, 134, 176, 121, 74],
  mago_oscuridad_150: [237, 181, 150, 172, 121, 85],
  mago_oscuridad_200: [245, 168, 136, 172, 130, 70],
  mago_oscuridad_despertar: [255, 156, 143, 167, 111, 108],
  arquero_luz_50: [237, 213, 150, 188, 153, 85],
  arquero_luz_70: [250, 191, 162, 188, 130, 88],
  arquero_luz_100: [250, 158, 156, 176, 107, 81],
  arquero_luz_150: [242, 183, 143, 170, 145, 70],
  arquero_luz_200: [237, 161, 124, 164, 125, 82],
  arquero_luz_despertar: [260, 146, 143, 172, 101, 70],
  arquero_oscuridad_50: [237, 211, 162, 190, 153, 78],
  arquero_oscuridad_70: [255, 186, 176, 181, 128, 90],
  arquero_oscuridad_100: [255, 156, 169, 168, 105, 98],
  arquero_oscuridad_150: [242, 173, 147, 167, 130, 78],
  arquero_oscuridad_200: [250, 148, 136, 171, 105, 65],
  arquero_oscuridad_despertar: [260, 140, 147, 174, 88, 81],
  espadachin_luz_50: [245, 203, 156, 186, 157, 81],
  espadachin_luz_70: [250, 181, 153, 181, 141, 81],
  espadachin_luz_100: [250, 156, 160, 171, 118, 81],
  espadachin_luz_150: [245, 181, 134, 168, 139, 67],
  espadachin_luz_200: [247, 166, 136, 171, 126, 74],
  espadachin_luz_despertar: [265, 141, 136, 181, 101, 81],
  espadachin_oscuridad_50: [237, 216, 156, 190, 152, 85],
  espadachin_oscuridad_70: [252, 183, 160, 181, 130, 96],
  espadachin_oscuridad_100: [250, 166, 130, 180, 113, 85],
  espadachin_oscuridad_150: [247, 178, 140, 170, 133, 78],
  espadachin_oscuridad_200: [250, 158, 150, 164, 124, 82],
  espadachin_oscuridad_despertar: [255, 146, 162, 171, 95, 90],
};
// nombre de la animación de SprEquipo para un ítem (null si no hay dibujo)
const animEquipo = function (it) {
  if (!it || !A.BALANCE.equipo[it.espacio]) return null;
  const pieza = sinTilde(A.BALANCE.equipo[it.espacio].nombre), rr = String(it.rareza + 1).padStart(2, "0");
  if (pieza === "arma") { const fam = j.familiaArma(), l = DISENOS_ARMA[fam]; return l ? "arma_" + fam + "_" + rr + "_" + l[(it.diseno || 0) % l.length] : null; }
  const l = DISENOS[pieza]; return l ? pieza + "_" + rr + "_" + l[(it.diseno || 0) % l.length] : null;
};
// pone un SprEquipo (índice k) con su dibujo centrado en (cx, cy) y de "lado" px; null/undefined lo esconde
const equipos = runtimeScene.getObjects("SprEquipo") || [];
const ponerEquipo = function (k, it, cx, cy, lado) {
  const o = equipos[k], an = it ? animEquipo(it) : null;
  if (!o) return false;
  if (!an) { U.mostrar(o, false); return false; }
  if (o.__anim !== an) { o.__anim = an; o.setAnimationName(an); }
  U.mostrar(o, true); if (o.setAngle) o.setAngle(0);
  const e = lado / 128; o.setScale(e); o.setX(cx - 64 * e); o.setY(cy - 64 * e);
  return true;
};
const COLMENA = { x1: 270, y1: 1058, x2: 450, y2: 1178 };
// Barra de abajo: Compañeros (1), Habilidades (2) y Tienda (3). La pelea es la pantalla base: no tiene botón (pedido de Macarena).
const NAV = function (i) { return i === 0 ? { x1: -999, y1: -999, x2: -998, y2: -998 } : { x1: 240 * (i - 1) + 30, y1: 1214, x2: 240 * (i - 1) + 210, y2: 1280 }; };
const CARTEL_ZONA = { x1: 414, y1: 1046, x2: 486, y2: 1136 }; // cartelito violeta con el nivel de la colmena
// Ventana "Mejora de Colmena": plantilla ventana_colmena.png (756x1344) a escala 0,88; vc() pasa medidas de la plantilla a la pantalla
const VC = { x: 27, y: 20, esc: 0.88 };
const vc = function (x, y) { return [VC.x + x * VC.esc, VC.y + y * VC.esc]; };
const zona = function (x1, y1, x2, y2) { const a = vc(x1, y1), b = vc(x2, y2); return { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }; };
const MEJ_VENTANA = zona(30, 50, 726, 1250), MEJ_COMPRAR = zona(437, 875, 667, 965), MEJ_BOTON = zona(257, 1030, 505, 1105), MEJ_CERRAR = zona(325, 1220, 430, 1320), MEJ_TICKET = zona(285, 160, 460, 215);
const dentroZ = function (z) { return dentro(z.x1, z.y1, z.x2, z.y2); };
// Ventana "Auto de la colmena" (como "Iluminación automática" de la lámpara de LoM). Arte de Macarena: ventana_auto.png
// (756x1344) a escala 0,95; av() pasa medidas de la imagen a la pantalla
const AVE = { x: 1, y: -15, esc: 0.95 };
const av = function (x1, y1, x2, y2) { return { x1: AVE.x + x1 * AVE.esc, y1: AVE.y + y1 * AVE.esc, x2: AVE.x + x2 * AVE.esc, y2: AVE.y + y2 * AVE.esc }; };
const AV = {
  ventana: av(28, 165, 730, 1215),
  titulo: av(170, 190, 586, 255),
  rareza: av(270, 336, 648, 392),
  check: [av(594, 438, 643, 488), av(594, 615, 643, 665), av(110, 919, 158, 969)],
  filtro: [[av(110, 513, 368, 573), av(390, 513, 648, 573)], [av(110, 691, 368, 751), av(390, 691, 648, 751)]],
  cantidad: av(390, 780, 648, 840),
  iniciar: av(240, 1008, 518, 1092),
  cerrar: av(338, 1130, 418, 1210),
  etiquetas: [[110, 364], [112, 463], [112, 640], [112, 810], [172, 944]].map(function (p) { return [AVE.x + p[0] * AVE.esc, AVE.y + p[1] * AVE.esc]; }),
  aviso: [AVE.x + 378 * AVE.esc, AVE.y + 858 * AVE.esc],
};
// Lista desplegable (auto_lista_12/17.png, 552 de ancho): filas a 84 + 85,3 × i, de x 48 a 504
const AL = { esc: 0.62, fila0: 84, paso: 85.3, x1: 48, x2: 504, alto: 78 };
const listaAuto = function (lista) { // dónde va la lista abierta y cuántas filas tiene
  if (!lista) return null;
  const n = lista.tipo === "rareza" ? A.BALANCE.rarezas.length : j.opcionesFiltro().length;
  const ancho = 552 * AL.esc, alto = (n === 12 ? 1126 : 1126 + 85 * (n - 12)) * AL.esc;
  let x, y;
  if (lista.tipo === "rareza") { x = AV.rareza.x2 - ancho; y = AV.rareza.y2 + 4; }
  else { const z = AV.filtro[lista.fi][lista.k]; x = Math.max(8, Math.min(712 - ancho, (z.x1 + z.x2) / 2 - ancho / 2)); y = Math.max(20, 640 - alto / 2); }
  const fila = function (i) { const cy = y + (AL.fila0 + AL.paso * i) * AL.esc; return { x1: x + AL.x1 * AL.esc, y1: cy - AL.alto * AL.esc / 2, x2: x + AL.x2 * AL.esc, y2: cy + AL.alto * AL.esc / 2 }; };
  return { n: n, x: x, y: y, ancho: ancho, alto: alto, fila: fila };
};
// Ventana "Comparar equipo" (arte de Macarena: ventana_comparar.png 756x1344, misma escala que la del Auto)
const CMP = {
  cinta: [av(45, 205, 362, 252), av(45, 655, 362, 702)],
  icono: [av(77, 267, 173, 363), av(77, 716, 173, 812)],
  caja: [av(197, 266, 677, 584), av(188, 716, 677, 1032)],
  vender: av(105, 1078, 355, 1158),
  equipar: av(400, 1078, 652, 1158),
  ventana: av(28, 165, 730, 1215),
};
// Cartel de misión (abajo a la izquierda, como LoM); tam = tamaño de cada dibujo de premio
const MISION = { x1: 8, y1: 1131, x2: 262, y2: 1177, vuelo: 0.9,
  tam: { oro: [172, 174], diamantes: [183, 159], ticketsCompanero: [224, 224], ticketsHabilidad: [224, 224], ticketsTiempo: [224, 224] } };
// Evento de apertura (como "Impulso de Apertura de Servidor" de LoM): botón a la derecha de la pelea (lugar que marcó Agustin)
// y una ventana que no ocupa toda la pantalla (arriba quedan el perfil y la etapa). Sin arte todavía: formas dibujadas;
// si aparece gdevelop/arte/boton_evento.png, el botón usa ese dibujo.
const EVT = { boton: { x1: 636, y1: 246, x2: 704, y2: 314 }, ventana: { x1: 40, y1: 300, x2: 680, y2: 1150 },
  lista: { x1: 60, y1: 440, x2: 660, y2: 1066 }, fila: 104, paso: 114, cerrar: { x1: 322, y1: 1074, x2: 398, y2: 1144 } };
const AUTO_BOTON = { x1: 566, y1: 1062, x2: 666, y2: 1162 }; // botón redondo del Auto de la colmena (dibujo de Macarena)

// ---------- Botones ----------
const btnColmena = obj("BtnColmena"), btnMejorar = obj("BtnMejorar"), btnAutoColmena = obj("BtnAutoColmena");
const btnEquipar = obj("BtnEquipar"), btnDescartar = obj("BtnDescartar");
const btnVelocidad = obj("BtnVelocidad"), btnReiniciar = obj("BtnReiniciar"), btnAuto = obj("BtnAuto");
const btnCompaneros = obj("BtnCompaneros"), btnHabilidades = obj("BtnHabilidades"), btnTienda = obj("BtnTienda");
const botonesClase = [null, obj("BtnMago"), obj("BtnArquero"), obj("BtnEspadachin")];
const botonesCamino = [null, obj("BtnLuz"), obj("BtnOscuridad")];
const hayItem = function () { return !!g.itemNuevo; };
// Colmena como la lámpara de LoM (video de Macarena): al salir un ítem la colmena se sacude, larga humo de miel que
// sube y queda flotando con el ítem encima, moviéndose. Después de LAMP.espera se abre Comparar; si tocás afuera se
// cierra y el ítem queda sobre el humo hasta que lo tocás de nuevo (o la colmena).
const LAMP = { espera: 0.55, sacude: 0.5, cx: 360, boca: 1066, nube: 972, ancho: 165, pof: 0.7, zona: [215, 905, 505, 1150] };
const L = estado.lampara = estado.lampara || { t: 99, sacude: 99, pof: 99, cerrada: false, item: null, taps: g.taps };
const mirarLampara = function () {
  if (g.itemNuevo !== L.item) {
    L.item = g.itemNuevo || null;
    if (L.item) { L.t = 0; L.sacude = 0; L.cerrada = false; sonar("colmena_abre"); if (L.item.rareza >= 6) sonar("item_raro"); } // Épico o mejor: brillito
  }
  if (g.taps < L.taps && !g.itemNuevo) { L.sacude = 0; L.pof = 0; sonar("colmena_abre", 30); } // el Auto abrió y vendió solo: igual se sacude y larga un poquito de humo
  L.taps = g.taps;
};
mirarLampara();
const comparando = function () { return hayItem() && !!obj("SprVentanaComparar") && L.t >= LAMP.espera && !L.cerrada && !estado.verEvento; };
// Evento de apertura: corre con la hora real; al terminar el botón desaparece. La lista se arrastra con el dedo (o la ruedita).
const AHORA = Date.now(), eventoVivo = j.eventoActivo(AHORA);
if (!eventoVivo || j.eligiendo()) estado.verEvento = false;
let arrastroEvento = false;
if (estado.verEvento) {
  const entrada = runtimeScene.getGame().getInputManager();
  const xy = runtimeScene.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
  if (entrada.isMouseButtonPressed && entrada.isMouseButtonPressed(0)) {
    if (!estado.arrastreEvt) estado.arrastreEvt = { y: xy[1], scroll: estado.evtScroll || 0, movio: false };
    const d = xy[1] - estado.arrastreEvt.y;
    if (Math.abs(d) > 12) estado.arrastreEvt.movio = true;
    if (estado.arrastreEvt.movio) estado.evtScroll = estado.arrastreEvt.scroll - d;
  } else { arrastroEvento = !!(estado.arrastreEvt && estado.arrastreEvt.movio); estado.arrastreEvt = null; }
  if (entrada.getMouseWheelDelta && entrada.getMouseWheelDelta()) estado.evtScroll = (estado.evtScroll || 0) - entrada.getMouseWheelDelta() / 2;
  const alto = EVT.lista.y2 - EVT.lista.y1, maximo = Math.max(0, j.eventoApertura.length * EVT.paso - alto);
  estado.evtScroll = Math.max(0, Math.min(maximo, estado.evtScroll || 0));
}

// Mapa del mundo: al pasar el X-10 (cambia el grupo de 10 etapas) se abre el mapa y la abeja corre a la zona siguiente
{
  const bloque = Math.floor((g.etapa - 1) / 10);
  if (estado.bloqueVisto === undefined || bloque < estado.bloqueVisto) estado.bloqueVisto = bloque;
  if (bloque > estado.bloqueVisto && !j.necesitaElegirClase() && !j.necesitaElegirCamino()) {
    const de = estado.bloqueVisto % 10 + 1, a = bloque % 10 + 1;
    estado.bloqueVisto = bloque;
    estado.viaje = { de: a === de + 1 ? de : a, a: a, t: 0 }; // al pasar a otra dificultad aparece directo en la zona 1
    estado.mapaScroll = undefined; estado.mensaje = "";
    return U.irA(runtimeScene, "Mapa");
  }
}

if (j.necesitaElegirClase()) {
  for (let i = 1; i < botonesClase.length; i++) if (tocado(botonesClase[i])) j.elegirClase(i);
} else if (j.necesitaElegirCamino()) {
  for (let i = 1; i < botonesCamino.length; i++) if (tocado(botonesCamino[i])) j.elegirCamino(i);
} else if (toque && estado.verEvento) {
  // Ventana del evento: "Reclamar" cobra el premio; la X o tocar afuera la cierra. Si fue un arrastre, no es toque.
  if (arrastroEvento) { /* solo movió la lista */ }
  else if (dentroZ(EVT.cerrar) || !dentroZ(EVT.ventana)) estado.verEvento = false;
  else (estado.evtFilas || []).forEach(function (fl) { if (dentroZ(fl.boton)) j.cobrarEvento(fl.i); });
} else if (toque && estado.verMejora) {
  // Ventana "Mejora de Colmena": Comprar paga, Mejorar sube el nivel; la X o tocar afuera la cierra
  if (dentroZ(MEJ_COMPRAR)) {
    if (!j.mejoraColmenaPagada()) { if (!j.pagarMejoraColmena()) estado.mensaje = j.colmenaAlMaximo() ? "La colmena ya está al máximo." : "Te falta oro para mejorar la colmena."; }
    else if (j.esperaColmena() > 0 && !j.terminarEsperaConDiamantes()) estado.mensaje = "Te faltan diamantes para terminar la espera.";
  }
  else if (dentroZ(MEJ_TICKET)) { if (j.esperaColmena() > 0 && !j.usarTicketTiempo()) estado.mensaje = "No tenés tickets de tiempo."; }
  else if (dentroZ(MEJ_BOTON)) j.terminarMejoraColmena();
  else if (dentroZ(MEJ_CERRAR) || !dentroZ(MEJ_VENTANA)) estado.verMejora = false;
} else if (toque && estado.verAuto) {
  // Ventana del Auto: las cajas abren una lista para elegir; Colmenas a la vez suma 1 (y vuelve a 1); la X o afuera cierra
  const aj = j.ajustesAuto(), ops = j.opcionesFiltro(), la = listaAuto(estado.autoLista);
  if (la) {
    for (let i = 0; i < la.n; i++) {
      if (!dentroZ(la.fila(i))) continue;
      if (estado.autoLista.tipo === "rareza") aj.rarezaMinima = i;
      else aj.filtros[estado.autoLista.fi].extras[estado.autoLista.k] = ops[i];
    }
    estado.autoLista = null; // elegir o tocar afuera cierra la lista
  }
  else if (dentroZ(AV.rareza)) estado.autoLista = { tipo: "rareza" };
  else if (dentroZ(AV.check[0])) aj.filtros[0].activo = !aj.filtros[0].activo;
  else if (dentroZ(AV.check[1])) aj.filtros[1].activo = !aj.filtros[1].activo;
  else if (dentroZ(AV.check[2])) aj.afk = !aj.afk;
  else if (dentroZ(AV.cantidad)) aj.cantidad = aj.cantidad >= j.colmenasALaVezMaximo() ? 1 : aj.cantidad + 1;
  else if (dentroZ(AV.iniciar)) { g.autoColmena = true; estado.verAuto = false; }
  else if (dentroZ(AV.cerrar) || !dentroZ(AV.ventana)) estado.verAuto = false;
  else {
    for (let fi = 0; fi < 2; fi++) for (let k = 0; k < 2; k++) if (dentroZ(AV.filtro[fi][k])) estado.autoLista = { tipo: "filtro", fi: fi, k: k };
  }
} else if (toque && comparando()) {
  // Ventana Comparar equipo: Vender o Equipar; tocar afuera la cierra y el ítem queda flotando en el humo de miel
  if (dentroZ(CMP.equipar) || tocado(btnEquipar)) { j.equipar(); sonar("equipar"); }
  else if (dentroZ(CMP.vender) || tocado(btnDescartar)) { j.descartar(); sonar("monedas"); } // vender suena igual que las monedas (pedido de Agustin)
  else if (!dentroZ(CMP.ventana)) L.cerrada = true;
} else if (toque && hayItem() && obj("SprVentanaComparar") && L.t < LAMP.espera) {
  // el ítem todavía está saliendo de la colmena: el toque no hace nada
} else if (toque) {
  if (hayItem() && tocado(btnEquipar)) { j.equipar(); sonar("equipar"); }
  else if (hayItem() && tocado(btnDescartar)) { j.descartar(); sonar("monedas"); } // vender suena igual que las monedas (pedido de Agustin)
  else if (hayItem() && L.cerrada && dentro.apply(null, LAMP.zona)) L.cerrada = false; // tocar el ítem en el humo (o la colmena) vuelve a abrir Comparar
  else if (eventoVivo && dentroZ(EVT.boton)) { estado.verEvento = true; estado.evtScroll = 0; estado.arrastreEvt = null; } // abre el evento de apertura
  else if (dentroZ(MISION) && j.mision()) { const m = j.cobrarMision(); if (m) estado.misionCobrada = { premio: m.premio, t: 0 }; } // cobrar la misión cumplida
  else if (tocado(btnMejorar) || dentro(CARTEL_ZONA.x1, CARTEL_ZONA.y1, CARTEL_ZONA.x2, CARTEL_ZONA.y2)) estado.verMejora = true;
  else if (!hayItem() && dentro(COLMENA.x1, COLMENA.y1, COLMENA.x2, COLMENA.y2)) { if (j.puedeTocarColmena()) j.tocarColmena(); }
  else if (tocado(btnAutoColmena) || (obj("SprAutoColmena") && dentroZ(AUTO_BOTON))) { if (g.autoColmena) g.autoColmena = false; else { estado.verAuto = true; estado.autoLista = null; } } // prendido: lo apaga; apagado: abre los ajustes
  else if (tocado(btnAuto) || dentro(FILA(0).x1, FILA(0).y1, FILA(0).x2, FILA(0).y2)) g.autoHabilidades = !g.autoHabilidades;
  else if (dentro(FILA(1).x1, FILA(1).y1, FILA(1).x2, FILA(1).y2)) j.usarPoder(); // poder de la clase (a mano con AUTO apagado)
  else if (g.farmeo && (estado.zonaDesafiar ? dentro.apply(null, estado.zonaDesafiar) : dentro(300, 200, 420, 282))) { j.desafiarJefe(); if (estado.cartelDerrota) estado.cartelDerrota.derrota = 99; } // botón "Desafiar" (volver a pelear con el jefe)
  else if (!hayItem() && dentro(250, 172, 470, 206)) { estado.viaje = null; estado.mapaScroll = undefined; return U.irA(runtimeScene, "Mapa"); } // cartel "Normal X-Y": abre el mapa del mundo
  else if (tocado(btnVelocidad)) estado.velocidad = (estado.velocidad + 1) % U.VELOCIDADES.length;
  else if (tocado(btnReiniciar)) { U.reiniciar(); return; }
  else if (U.tocoJefe(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "JefeInfinito"); } // jefe infinito (esquina de abajo a la derecha)
  else if (U.tocoMazmorras(toque)) { estado.mensaje = ""; estado.mazScroll = 0; return U.irA(runtimeScene, "Mazmorras"); } // Cámara de Mazmorras (entre Compañeros y Clase)
  else if (U.tocoPueblo(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "Pueblo"); } // Pueblo (entre Clase y Tienda)
  else if (dentro(NAV(1).x1, NAV(1).y1, NAV(1).x2, NAV(1).y2) || tocado(btnCompaneros)) { estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (dentro(NAV(2).x1, NAV(2).y1, NAV(2).x2, NAV(2).y2) || tocado(btnHabilidades)) { estado.mensaje = ""; return U.irA(runtimeScene, "Clase"); } // pedido de Macarena: Clase reemplaza a Habilidades en la barra (a Habilidades se entra desde Clase)
  else if (dentro(NAV(3).x1, NAV(3).y1, NAV(3).x2, NAV(3).y2) || tocado(btnTienda)) { estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); }
  else {
    for (let i = 0; i < j.lugares("habilidades"); i++) {
      const h = HAB(i);
      if (dentro(h.x1, h.y1, h.x2, h.y2)) {
        if (i >= j.lugaresAbiertos("habilidades")) { j.registro.push("Este lugar se abre en " + j.nombreEtapa(j.datosOla(j.etapaParaLugar("habilidades", i), 1))); break; } // cerrado: dice en qué etapa se abre
        if (g.equipados.habilidades[i] < 0) { estado.mensaje = ""; return U.irA(runtimeScene, "Habilidades"); } // "+": a equipar
        j.usarHabilidad(i); break;
      }
    }
  }
}
const eligiendo = j.eligiendo(); // clase o camino (puede haber cambiado con el toque)
const s = j.stats, o = j.oleada;

// =====================================================================
// ARRIBA: perfil, monedas y etapa
// =====================================================================
// (el fondo de pradera cubre desde arriba de todo hasta la fila de habilidades)
if (!obj("SprFondo")) R(0, 0, 720, 172, "60;44;30");
// Barra de perfil estilo Legend of Mushroom (dibujos del hilo de arte; si falta alguno, queda el provisorio)
const sprAvatar = obj("SprAvatar"), sprAbeja = obj("SprAbeja");
// Animación por CUADROS (Gemini; Macarena 16-dic: "vamos a pasar todo a este tipo de animación"). Por skin:
// abeja_<skin>_quieto_NN (loop), _golpe_N (1,2,3,4,4,5,6,7; el tiro sale en el 4) y _caminar_N (loop), a 12 fps,
// dibujos de 224 px alineados a la skin de 320 (pies abajo). Si una skin tiene cuadros, tienen prioridad sobre las piezas.
// Se cargan solo los de la skin en uso (U.cuadrosSkin / U.ponerCuadro en comun.js): el Sprite muestra la animación "v".
const CUADROS_FPS = 12, CUADROS_LADO = 224, ANTICIPO_CUADROS = 3 / 12, GOLPE_SEQ = [1, 2, 3, 4, 4, 5, 6, 7];
// puño por cuadro en px de 320 (hilo de arte, video/manos.json): el arma y el tiro siguen la mano. Lo escribe sync_cuadros_repo.py
const MANOS = {"mago_luz_100":{"quieto":[[231,153],[231,153],[231,154],[231,154],[231,154],[231,156],[231,156],[231,156],[231,159],[242,157],[231,160],[130,209],[231,162],[231,159],[231,163],[231,154],[231,163],[231,163],[242,160],[231,158],[242,159],[242,157],[242,157],[242,155],[231,157],[231,156],[231,155],[231,155],[231,154],[231,154]],"golpe":[[253,155],[216,179],[212,182],[243,174],[251,160],[251,160],[224,182],[264,153]],"caminar":[[242,205],[225,215],[218,218],[238,174],[242,204],[225,214],[218,217],[250,178]]},"base":{"quieto":[[241,221],[241,222],[240,223],[239,225],[238,227],[237,228],[236,226],[235,227],[234,226],[233,225],[233,226],[234,227],[235,227],[237,226],[238,227],[239,224],[240,223],[241,221],[240,223],[239,224],[239,226],[238,227],[237,227],[234,227],[234,227],[233,227],[234,226],[235,226],[236,227],[237,226]],"golpe":[[248,202],[231,207],[228,221],[244,194],[253,192],[253,189],[232,209],[248,201]],"caminar":[[246,212],[198,220],[237,223],[246,203],[247,212],[195,221],[237,223],[246,203]]},"aventurera":{"quieto":[[235,216],[235,216],[235,217],[235,218],[235,219],[234,220],[232,221],[231,223],[226,226],[226,226],[224,228],[223,231],[222,232],[220,234],[217,232],[217,234],[215,233],[216,233],[216,232],[216,234],[216,233],[217,231],[219,233],[222,233],[221,230],[223,230],[223,228],[224,227],[226,227],[231,227]],"golpe":[[237,216],[227,213],[220,215],[238,205],[246,208],[244,207],[237,210],[235,215]],"caminar":[[234,233],[232,238],[225,238],[237,211],[234,233],[225,240],[225,238],[237,209]]},"arquero":{"quieto":[[222,234],[222,234],[222,233],[221,233],[221,233],[221,232],[221,231],[222,236],[221,237],[221,238],[220,235],[220,236],[219,237],[221,242],[224,240],[221,242],[221,242],[223,239],[221,239],[220,236],[220,235],[220,234],[220,233],[220,232],[220,233],[220,233],[222,237],[220,235],[219,236],[219,236]],"golpe":[[240,208],[230,216],[224,224],[247,208],[245,202],[244,202],[225,222],[241,209]],"caminar":[[241,220],[236,233],[236,230],[244,208],[218,242],[233,238],[235,229],[240,223]]},"arquero_luz_50":{"quieto":[[215,234],[215,235],[215,233],[215,233],[215,233],[226,245],[221,239],[222,238],[223,239],[224,239],[225,241],[229,244],[228,244],[231,245],[224,244],[226,245],[230,246],[231,246],[229,246],[227,246],[228,246],[227,246],[226,245],[225,246],[224,245],[224,246],[223,246],[214,230],[214,232],[214,232]],"golpe":[[238,217],[220,218],[214,236],[242,220],[251,213],[245,213],[228,232],[238,219]],"caminar":[[236,233],[227,244],[233,244],[208,233],[234,233],[209,235],[210,237],[241,217]]},"arquero_luz_70":{"quieto":[[251,194],[251,195],[251,196],[252,198],[252,201],[253,203],[253,207],[253,210],[253,212],[253,214],[253,214],[253,213],[253,211],[253,207],[252,205],[252,202],[251,197],[251,195],[250,192],[250,190],[250,189],[250,189],[250,190],[251,193],[251,195],[252,198],[252,202],[252,205],[252,209],[253,211]],"golpe":[[250,196],[231,196],[227,208],[252,202],[258,195],[258,193],[234,223],[250,196]],"caminar":[[238,230],[230,222],[246,214],[233,229],[241,229],[228,217],[246,214],[233,227]]},"arquero_luz_100":{"quieto":[[253,162],[253,162],[253,162],[253,160],[253,159],[253,157],[253,154],[253,152],[253,150],[253,150],[253,149],[252,149],[253,150],[253,151],[253,153],[253,154],[253,156],[253,159],[253,162],[253,160],[253,160],[253,162],[253,163],[253,162],[253,158],[253,157],[253,153],[253,152],[253,150],[252,150]],"golpe":[[254,173],[232,180],[220,195],[250,178],[257,177],[257,177],[230,190],[254,173]],"caminar":[[239,212],[229,203],[225,206],[243,183],[239,212],[229,203],[225,206],[242,183]]},"arquero_luz_150":{"quieto":[[243,183],[243,183],[243,184],[243,186],[243,180],[244,188],[244,189],[244,184],[245,187],[245,195],[245,187],[245,188],[245,197],[245,195],[244,187],[244,195],[244,188],[244,187],[243,189],[243,183],[243,184],[243,180],[243,183],[243,179],[243,181],[243,183],[243,183],[243,185],[244,186],[244,189]],"golpe":[[241,189],[218,200],[207,226],[233,203],[244,198],[242,196],[211,204],[240,190]],"caminar":[[242,186],[219,233],[229,227],[240,220],[231,220],[214,239],[211,240],[241,221]]},"arquero_luz_200":{"quieto":[[239,168],[240,168],[239,167],[239,167],[239,166],[239,165],[239,164],[239,164],[239,163],[237,162],[238,161],[238,161],[238,160],[238,160],[238,160],[238,160],[236,163],[238,161],[238,161],[238,162],[239,162],[239,163],[239,164],[239,165],[239,166],[239,167],[239,167],[240,168],[236,169],[240,169]],"golpe":[[240,165],[214,189],[200,210],[235,169],[239,176],[241,170],[213,184],[240,167]],"caminar":[[217,219],[228,209],[212,219],[228,212],[224,212],[212,219],[212,219],[226,222]]},"arquero_luz_despertar":{"quieto":[[262,155],[262,155],[262,156],[262,156],[262,157],[262,158],[263,158],[263,158],[263,156],[263,156],[263,156],[263,156],[263,156],[263,156],[262,156],[262,156],[262,155],[262,154],[262,154],[262,154],[263,156],[263,156],[263,156],[263,156],[265,154],[262,156],[263,157],[263,156],[263,156],[263,157]],"golpe":[[262,154],[230,173],[227,173],[254,174],[262,160],[263,158],[229,174],[262,154]],"caminar":[[247,193],[234,185],[234,185],[255,184],[247,193],[234,185],[234,185],[254,183]]},"arquero_oscuridad_50":{"quieto":[[222,241],[222,242],[220,241],[220,241],[220,241],[222,243],[219,243],[218,243],[217,243],[217,243],[215,243],[215,244],[214,243],[214,244],[215,244],[214,241],[215,243],[214,242],[215,242],[216,241],[217,242],[219,242],[219,241],[220,241],[220,241],[220,242],[220,242],[220,243],[217,243],[216,241]],"golpe":[[236,218],[221,217],[217,224],[231,213],[238,215],[238,212],[219,222],[235,217]],"caminar":[[229,234],[205,241],[211,238],[234,219],[234,236],[206,244],[219,243],[239,221]]},"arquero_oscuridad_70":{"quieto":[[253,191],[253,189],[253,188],[253,185],[252,184],[252,182],[252,181],[252,180],[253,181],[253,182],[254,183],[254,186],[255,188],[256,191],[256,193],[256,195],[256,198],[256,199],[255,199],[255,198],[255,197],[254,194],[254,191],[253,188],[253,186],[253,185],[253,183],[253,183],[254,184],[254,185]],"golpe":[[254,190],[224,194],[223,205],[257,200],[267,194],[266,194],[230,194],[253,189]],"caminar":[[254,188],[229,168],[229,206],[250,202],[230,194],[228,174],[229,201],[244,213]]},"arquero_oscuridad_100":{"quieto":[[256,162],[256,162],[256,162],[256,163],[256,163],[256,164],[256,164],[256,165],[257,167],[257,168],[257,169],[257,170],[257,171],[257,172],[257,172],[257,173],[257,172],[257,172],[257,171],[257,170],[257,169],[257,167],[257,166],[257,164],[256,164],[256,163],[256,163],[257,162],[256,162],[256,162]],"golpe":[[256,163],[223,170],[222,183],[254,178],[261,168],[261,165],[225,171],[257,164]],"caminar":[[253,173],[228,190],[231,188],[235,207],[253,174],[228,190],[230,188],[235,207]]},"arquero_oscuridad_150":{"quieto":[[247,177],[247,175],[247,174],[247,173],[247,170],[247,172],[247,171],[247,172],[247,173],[247,172],[247,176],[247,178],[247,180],[247,182],[247,180],[247,185],[247,187],[247,187],[247,187],[247,182],[247,186],[247,184],[247,183],[247,181],[247,179],[247,178],[247,173],[247,174],[247,172],[247,172]],"golpe":[[245,177],[222,180],[223,176],[245,177],[248,178],[247,176],[221,180],[243,178]],"caminar":[[227,204],[230,200],[230,200],[238,207],[227,204],[230,200],[230,200],[235,208]]},"arquero_oscuridad_200":{"quieto":[[251,159],[251,158],[251,158],[250,157],[250,157],[250,156],[250,156],[250,156],[250,157],[250,157],[251,158],[251,158],[251,159],[251,159],[251,160],[251,160],[251,160],[251,160],[251,160],[251,159],[251,159],[251,158],[251,157],[250,157],[250,156],[250,156],[250,156],[250,157],[250,157],[250,158]],"golpe":[[251,158],[228,172],[222,180],[245,163],[250,162],[249,162],[228,172],[251,157]],"caminar":[[240,205],[222,210],[222,210],[240,205],[240,205],[222,210],[222,210],[240,205]]},"arquero_oscuridad_despertar":{"quieto":[[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133],[257,133]],"golpe":[[260,185],[238,187],[238,190],[254,160],[263,158],[264,156],[239,187],[259,184]],"caminar":[[270,189],[267,192],[271,186],[271,186],[273,190],[266,192],[268,186],[270,185]]},"espadachin":{"quieto":[[235,206],[235,200],[235,209],[236,208],[236,214],[236,216],[236,216],[236,218],[237,220],[237,220],[239,223],[240,225],[239,222],[236,215],[236,209],[236,211],[236,202],[235,204],[235,200],[235,203],[235,200],[235,205],[235,200],[236,212],[236,207],[236,216],[236,218],[236,219],[236,219],[237,220]],"golpe":[[253,198],[241,191],[230,192],[266,191],[270,192],[269,190],[239,200],[253,198]],"caminar":[[248,224],[236,197],[238,210],[257,195],[248,223],[237,199],[236,207],[254,193]]},"espadachin_luz_50":{"quieto":[[217,172],[217,171],[217,172],[216,175],[216,175],[215,179],[214,183],[214,183],[214,182],[215,179],[215,177],[216,173],[217,170],[218,170],[218,170],[219,171],[218,171],[219,171],[218,170],[218,169],[217,170],[216,172],[215,177],[214,181],[214,182],[215,180],[215,179],[216,174],[217,170],[217,171]],"golpe":[[245,207],[223,201],[222,206],[245,209],[252,201],[251,198],[225,205],[245,207]],"caminar":[[241,230],[225,194],[227,200],[241,230],[241,230],[226,195],[226,197],[240,231]]},"espadachin_luz_70":{"quieto":[[254,182],[254,182],[254,183],[254,185],[255,187],[255,188],[255,191],[255,192],[255,194],[255,194],[255,194],[255,193],[255,191],[255,189],[255,187],[254,185],[254,182],[254,182],[253,181],[254,181],[254,182],[254,183],[254,185],[255,187],[255,189],[255,190],[255,192],[255,192],[255,191],[254,190]],"golpe":[[251,187],[226,191],[217,203],[255,191],[260,191],[259,191],[229,202],[250,187]],"caminar":[[253,185],[228,196],[230,210],[245,225],[222,190],[232,213],[232,216],[253,184]]},"espadachin_luz_100":{"quieto":[[253,163],[253,163],[253,163],[253,161],[253,161],[253,160],[252,159],[252,158],[252,157],[252,157],[252,156],[252,157],[252,157],[252,158],[252,159],[253,160],[253,162],[253,163],[253,166],[253,168],[253,169],[254,171],[253,171],[253,170],[253,169],[253,167],[253,164],[253,163],[252,161],[252,160]],"golpe":[[253,161],[224,173],[224,178],[250,173],[256,167],[256,163],[223,195],[253,161]],"caminar":[[240,214],[223,193],[223,201],[241,209],[240,213],[223,193],[224,202],[241,209]]},"espadachin_luz_150":{"quieto":[[231,164],[230,164],[229,164],[227,169],[225,176],[224,179],[234,164],[231,165],[225,176],[238,166],[225,176],[234,165],[230,165],[226,174],[236,166],[228,168],[237,165],[224,180],[230,164],[229,165],[231,164],[235,164],[226,175],[231,164],[229,165],[232,165],[234,165],[228,168],[235,165],[226,173]],"golpe":[[244,185],[220,180],[221,169],[239,197],[243,198],[240,191],[218,168],[245,185]],"caminar":[[231,178],[232,170],[231,171],[236,186],[231,176],[232,164],[237,195],[232,174]]},"espadachin_luz_200":{"quieto":[[243,170],[242,170],[243,168],[241,171],[241,171],[243,171],[243,171],[243,171],[248,183],[243,171],[248,183],[243,171],[243,168],[241,171],[243,171],[243,170],[243,171],[243,171],[243,172],[243,171],[243,172],[257,185],[243,171],[242,172],[243,171],[242,171],[241,171],[243,170],[248,182],[248,182]],"golpe":[[242,169],[210,173],[210,211],[262,178],[238,177],[237,174],[230,187],[242,169]],"caminar":[[221,185],[215,242],[220,220],[220,186],[219,220],[220,220],[219,220],[220,219]]},"espadachin_luz_despertar":{"quieto":[[275,157],[274,157],[274,157],[274,156],[274,156],[274,156],[274,155],[274,155],[273,154],[273,154],[274,154],[273,153],[273,154],[273,154],[273,154],[274,155],[274,155],[274,156],[275,156],[274,157],[274,157],[274,158],[274,158],[274,158],[274,158],[274,158],[274,157],[274,157],[274,156],[274,156]],"golpe":[[274,156],[242,172],[242,177],[246,163],[277,160],[272,159],[237,181],[274,156]],"caminar":[[257,197],[253,192],[248,160],[252,157],[252,197],[252,187],[247,156],[253,156]]},"espadachin_oscuridad_50":{"quieto":[[238,216],[238,216],[238,217],[238,218],[238,220],[238,221],[237,222],[237,222],[237,223],[237,224],[237,224],[237,224],[237,223],[237,222],[237,223],[237,222],[237,220],[237,219],[237,217],[237,216],[237,216],[237,215],[238,215],[238,215],[238,215],[238,216],[238,218],[238,219],[238,221],[238,221]],"golpe":[[238,220],[218,224],[216,226],[240,221],[250,216],[250,213],[230,225],[238,219]],"caminar":[[239,234],[216,227],[225,240],[239,236],[225,239],[226,240],[238,233],[237,237]]},"espadachin_oscuridad_70":{"quieto":[[264,196],[265,195],[265,194],[264,193],[264,192],[264,191],[264,190],[263,189],[263,188],[262,188],[262,188],[263,195],[264,197],[267,195],[267,193],[266,191],[265,192],[265,192],[264,192],[264,193],[263,193],[263,192],[264,191],[264,190],[264,190],[264,191],[264,192],[264,192],[265,192],[265,190]],"golpe":[[262,192],[248,215],[249,173],[270,200],[279,195],[278,191],[255,195],[262,192]],"caminar":[[264,190],[255,209],[252,201],[257,198],[252,198],[255,211],[252,203],[260,206]]},"espadachin_oscuridad_100":{"quieto":[[246,174],[246,175],[246,174],[246,173],[246,171],[246,170],[245,168],[245,167],[245,165],[245,164],[245,164],[245,164],[245,165],[245,166],[244,168],[245,166],[245,166],[245,166],[245,166],[245,167],[245,168],[246,170],[246,172],[246,174],[246,174],[246,175],[246,174],[246,173],[246,171],[246,169]],"golpe":[[252,171],[225,183],[226,207],[263,177],[267,165],[265,167],[229,200],[254,173]],"caminar":[[249,209],[240,218],[234,219],[245,167],[244,210],[239,218],[234,220],[247,167]]},"espadachin_oscuridad_150":{"quieto":[[252,185],[251,183],[251,182],[251,180],[251,179],[251,178],[251,177],[251,177],[251,178],[251,178],[251,179],[251,180],[251,182],[252,183],[252,185],[252,186],[252,186],[252,186],[252,185],[251,184],[251,183],[251,181],[251,180],[251,179],[251,178],[251,177],[251,177],[251,178],[251,179],[251,180]],"golpe":[[250,182],[222,187],[219,206],[243,189],[253,189],[241,190],[229,196],[250,182]],"caminar":[[239,221],[221,206],[217,199],[239,227],[241,218],[221,208],[218,203],[234,230]]},"espadachin_oscuridad_200":{"quieto":[[251,166],[251,164],[250,163],[250,161],[250,159],[250,158],[249,155],[249,153],[249,153],[249,154],[249,155],[249,155],[250,156],[250,156],[250,157],[250,163],[251,165],[251,166],[251,167],[251,167],[251,166],[251,164],[251,163],[251,162],[250,165],[250,163],[250,161],[250,159],[250,156],[249,154]],"golpe":[[250,161],[212,175],[200,152],[252,171],[263,167],[255,166],[210,188],[250,162]],"caminar":[[237,203],[222,228],[222,228],[250,162],[240,203],[222,228],[222,228],[246,166]]},"espadachin_oscuridad_despertar":{"quieto":[[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144],[257,144]],"golpe":[[258,142],[220,180],[222,180],[264,192],[268,161],[265,162],[220,170],[260,142]],"caminar":[[254,213],[243,216],[228,197],[261,204],[254,214],[242,217],[226,196],[259,204]]},"mago":{"quieto":[[240,214],[240,214],[240,215],[240,217],[240,218],[240,219],[240,221],[240,218],[240,222],[240,222],[240,222],[240,221],[240,221],[240,219],[240,218],[240,216],[240,214],[240,211],[240,213],[240,212],[240,213],[240,214],[240,214],[240,216],[240,217],[240,218],[240,220],[240,221],[240,222],[240,222]],"golpe":[[239,217],[230,212],[215,197],[250,207],[261,204],[259,202],[230,214],[239,216]],"caminar":[[242,215],[224,192],[235,220],[243,229],[242,214],[224,189],[235,221],[224,188]]},"mago_luz_50":{"quieto":[[239,213],[239,211],[238,211],[238,209],[238,209],[238,209],[238,210],[239,210],[239,213],[239,214],[240,215],[240,217],[240,219],[240,220],[240,220],[240,219],[240,217],[239,216],[239,215],[238,213],[238,211],[238,210],[238,209],[238,209],[238,210],[239,210],[239,212],[239,214],[240,215],[240,217]],"golpe":[[239,217],[214,224],[207,193],[234,219],[250,215],[250,215],[217,231],[240,216]],"caminar":[[239,216],[229,231],[214,182],[213,190],[222,216],[213,181],[213,187],[239,216]]},"mago_luz_70":{"quieto":[[253,195],[252,194],[252,192],[252,190],[252,189],[252,188],[252,186],[252,185],[252,184],[252,184],[253,184],[253,186],[253,188],[253,190],[253,192],[253,193],[253,196],[253,196],[253,197],[253,196],[253,195],[253,192],[252,191],[253,188],[252,187],[252,186],[252,185],[252,185],[253,186],[253,187]],"golpe":[[252,191],[226,204],[221,216],[254,191],[264,186],[259,187],[223,206],[253,192]],"caminar":[[246,222],[217,199],[234,234],[250,200],[246,221],[216,199],[234,234],[250,198]]},"mago_luz_150":{"quieto":[[223,200],[223,201],[223,199],[223,198],[223,196],[223,196],[223,194],[223,193],[223,192],[223,192],[223,192],[223,192],[223,192],[223,192],[223,193],[223,194],[223,195],[223,197],[223,198],[223,198],[222,200],[223,200],[223,201],[222,202],[222,201],[223,201],[223,199],[223,198],[222,197],[223,196]],"golpe":[[222,198],[209,218],[192,196],[213,195],[219,197],[218,198],[197,200],[223,198]],"caminar":[[213,234],[174,229],[207,239],[213,235],[205,241],[208,239],[186,214],[214,234]]},"mago_luz_200":{"quieto":[[239,167],[239,167],[239,167],[239,168],[239,168],[239,169],[239,170],[241,171],[239,172],[239,174],[239,175],[247,161],[251,163],[248,162],[241,161],[240,175],[239,174],[239,173],[228,175],[240,171],[228,158],[232,158],[239,168],[249,159],[253,161],[252,160],[241,159],[239,172],[240,174],[240,175]],"golpe":[[241,168],[221,177],[223,220],[227,179],[239,175],[240,174],[213,216],[240,170]],"caminar":[[230,213],[220,163],[222,204],[231,209],[230,212],[221,163],[221,203],[231,209]]},"mago_luz_despertar":{"quieto":[[247,140],[246,142],[246,142],[246,141],[248,139],[247,140],[247,140],[247,139],[247,138],[247,137],[248,135],[248,134],[247,136],[248,134],[247,134],[247,136],[247,137],[247,135],[248,136],[253,136],[253,137],[253,138],[248,138],[253,140],[248,142],[248,141],[246,143],[247,143],[247,143],[253,147]],"golpe":[[239,145],[220,150],[209,158],[231,152],[241,148],[237,145],[219,161],[238,145]],"caminar":[[260,195],[224,203],[258,189],[257,193],[248,205],[231,202],[260,193],[257,193]]},"mago_oscuridad_50":{"quieto":[[238,214],[238,211],[238,209],[238,206],[238,205],[238,204],[238,205],[238,207],[238,209],[238,212],[238,214],[238,217],[239,217],[238,215],[238,213],[238,211],[238,207],[238,206],[237,205],[238,205],[238,206],[238,209],[238,212],[239,214],[238,216],[238,216],[238,214],[238,212],[238,208],[238,206]],"golpe":[[242,212],[225,223],[219,213],[238,215],[248,213],[248,213],[214,212],[241,211]],"caminar":[[240,212],[226,219],[222,206],[215,182],[235,237],[226,220],[221,203],[215,182]]},"mago_oscuridad_70":{"quieto":[[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185],[248,185]],"golpe":[[246,181],[225,200],[210,205],[244,193],[252,188],[252,188],[230,189],[246,182]],"caminar":[[265,218],[264,217],[264,214],[264,218],[264,219],[264,217],[263,221],[264,219]]},"mago_oscuridad_100":{"quieto":[[251,160],[250,160],[250,160],[250,161],[251,161],[250,166],[250,172],[251,174],[251,180],[251,183],[251,185],[251,188],[251,188],[252,184],[252,181],[255,168],[259,162],[260,161],[260,161],[260,160],[260,160],[251,163],[251,162],[250,161],[250,161],[250,161],[250,161],[250,166],[250,176],[250,181]],"golpe":[[251,162],[215,191],[215,212],[245,170],[251,170],[250,168],[218,194],[252,161]],"caminar":[[247,185],[233,212],[234,224],[243,202],[241,191],[229,200],[231,211],[248,200]]},"mago_oscuridad_150":{"quieto":[[243,178],[244,179],[243,180],[244,180],[244,180],[214,239],[246,178],[243,186],[243,184],[244,177],[243,181],[219,238],[243,186],[243,184],[243,179],[244,177],[242,186],[243,179],[242,185],[242,181],[242,182],[243,180],[244,176],[243,176],[218,240],[216,240],[244,180],[244,180],[243,180],[212,223]],"golpe":[[244,185],[218,197],[219,205],[237,200],[244,191],[243,189],[217,203],[244,186]],"caminar":[[222,216],[212,234],[231,204],[225,213],[220,207],[212,234],[219,202],[222,216]]},"mago_oscuridad_200":{"quieto":[[251,176],[251,176],[251,175],[251,175],[251,174],[251,173],[251,174],[251,174],[251,172],[251,175],[251,171],[251,170],[252,175],[252,171],[254,175],[254,174],[256,171],[256,171],[251,181],[252,179],[253,174],[254,175],[254,173],[255,174],[255,174],[251,176],[251,176],[251,176],[251,176],[251,175]],"golpe":[[246,172],[220,190],[230,220],[234,183],[255,177],[255,177],[225,228],[246,173]],"caminar":[[247,221],[221,229],[222,228],[247,222],[247,220],[221,231],[220,229],[247,222]]},"mago_oscuridad_despertar":{"quieto":[[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215],[228,215]],"golpe":[[261,162],[234,178],[246,159],[248,184],[263,169],[267,172],[237,188],[261,162]],"caminar":[[250,221],[225,198],[222,206],[254,186],[249,221],[224,199],[222,205],[254,186]]}};
const cuadrosDe = function (skin) { return U.cuadrosSkin(runtimeScene, skin); }; // solo la skin en uso queda cargada (ver comun.js)
const conCuadros = function () { return !!cuadrosDe(j.skinAbeja()); };
const anticipoTiro = function () { return conCuadros() ? ANTICIPO_CUADROS : MOV.anticipo; };
const preparaTiro = function () { return conCuadros() ? ANTICIPO_CUADROS + 0.1 : PREPARA; }; // con cuadros el golpe no se corta antes de soltar el tiro
const marco = obj("SprMarcoAvatar");
const escalaXY = function (spr, ex, ey) { if (spr.setScaleX) { spr.setScaleX(ex); spr.setScaleY(ey); } else spr.setScale(ex); };
if (marco) { marco.setScale(0.42); marco.setX(6); marco.setY(4); } else R(6, 4, 115, 114, "120;80;40");
if (sprAvatar) { sprAvatar.setScale(78 / 180); sprAvatar.setX(22); sprAvatar.setY(18); }
else { R(22, 18, 100, 96, "255;209;26"); R(42, 18, 54, 96, "0;0;0"); R(68, 18, 80, 96, "0;0;0"); }
if (!marco) R(8, 86, 48, 110, "0;0;0", 170);
{ // "Lv N" en la plaquita de abajo a la izquierda del marco
  const t = obj("TxtAvatarNivel");
  U.centrarEn(t, "Lv " + g.nivel, 27, 99); // centro de la plaquita del marco
}
// Nombre (en su cartel de madera) y poder (espadas + número)
{
  const barra = obj("SprBarraNombre"), t = obj("TxtNombre");
  if (barra) { barra.setScale(0.42); barra.setX(118); barra.setY(4); } else R(118, 4, 331, 61, "0;0;0", 150);
  U.centrarEn(t, j.nombrePersonaje(), 224, 32); // centro del cartel de madera (nombre de la fase: Abeja Aventurera, Mago Arcano…)
  const icono = obj("SprIconoPoder");
  if (icono) { icono.setScale(0.25); icono.setX(334); icono.setY(10); }
  const tp = obj("TxtPoder");
  if (tp) { U.centrarEn(tp, icono ? f(j.dpsTotal()) : "Poder " + f(j.dpsTotal()), 0, 33); tp.setX(icono ? 384 : 340); }
}
// Barra de experiencia: se llena tocando la colmena; al llegar al final, sube de nivel
{
  const xpMax = j.experienciaParaSubir(), lleno = xpMax > 0 ? Math.min(1, g.experiencia / xpMax) : 1;
  const barra = obj("SprBarraExp"), relleno = obj("SprRellenoExp");
  const RIEL = { x1: 201, y1: 79, x2: 546, y2: 110 }; // parte marrón de la barra (a escala 0,58)
  if (barra) { barra.setScale(0.58); barra.setX(112); barra.setY(60); } else R(RIEL.x1, RIEL.y1, RIEL.x2, RIEL.y2, "0;0;0", 190);
  if (relleno) {
    U.mostrar(relleno, lleno > 0.005);
    escalaXY(relleno, Math.max(0.01, (RIEL.x2 - RIEL.x1) * lleno / 364), (RIEL.y2 - RIEL.y1) / 59);
    relleno.setX(RIEL.x1); relleno.setY(RIEL.y1);
  } else R(RIEL.x1, RIEL.y1, RIEL.x1 + (RIEL.x2 - RIEL.x1) * lleno, RIEL.y2, "110;200;60");
  const t = obj("TxtExp");
  if (t) {
    U.texto(t, xpMax > 0 ? f(g.experiencia) + "/" + f(xpMax) : "NIVEL MÁXIMO");
    U.centrarEn(t, undefined, (RIEL.x1 + RIEL.x2) / 2, (RIEL.y1 + RIEL.y2) / 2);
  }
}
// Monedas: contador de madera con "+" y el ícono pegado a la izquierda (oro, diamantes, tickets)
{
  const barras = todos("SprBarraMoneda");
  const iconos = [obj("SprMonedaOro"), obj("SprDiamante"), obj("SprTicketPerfil")];
  const textos = [[obj("TxtOro"), f(g.oro)], [obj("TxtDiamantes"), f(g.diamantes)], [obj("TxtTickets"), f(g.tickets.companeros + g.tickets.habilidades)]];
  [50, 307, 567].forEach(function (x, i) { // más separados, como la imagen de Agustin (19-dic)
    const y = 130, b = barras[i];
    if (b) { b.setScale(0.42); b.setX(x); b.setY(y); } else R(x, y, x + 124, y + 39, "0;0;0", 120);
    const ic = iconos[i];
    // el ícono va a la izquierda del "+", sin taparlo (imagen de Agustin 19-dic)
    // tamaño medido en la imagen de Agustin (19-dic): el ícono termina donde empieza el "+" y queda centrado con la barra
    if (ic) {
      const esc = [0.198, 0.227, 0.185][i], tam = [[172, 174], [183, 159], [224, 224]][i];
      ic.setScale(esc); ic.setX(Math.round(x + 12 - tam[0] * esc)); ic.setY(Math.round(y + 19.5 - tam[1] * esc / 2));
    }
    else if (i === 2) { R(x - 26, y - 2, x + 16, y + 26, "120;60;20"); R(x - 23, y + 1, x + 13, y + 23, "255;200;60"); } // ticket provisorio
    else R(x - 26, y - 4, x + 16, y + 30, i === 0 ? "255;196;0" : "255;120;190");
    const t = textos[i][0];
    U.centrarEn(textos[i][0], textos[i][1], x + 77, y + 19.5); // centro de la parte marrón del contador
  });
}
// Etapa (arriba de la pelea)
// sin franja oscura detrás del cartel ni del indicador (pedido de Macarena): el texto ya tiene borde negro
U.texto(obj("TxtEtapa"), o.grupo ? j.nombreEtapa(o) : "Etapa " + o.etapa); // cartel "Normal 1-1" (pedido de Macarena)
U.ponerColor(obj("TxtEtapa"), "255;255;255");
U.centrarEn(obj("TxtEtapa"), undefined, 360, 189);
// Con las letras y números de Gemini (Agustin 19-dic): todo en mayúsculas, sin tildes
{
  const piezas = runtimeScene.getObjects("SprCartel") || [];
  if (piezas.length) {
    U.mostrar(obj("TxtEtapa"), false);
    const ANCHO_L = {"a": 53, "b": 48, "c": 50, "d": 51, "e": 46, "f": 45, "g": 53, "h": 51, "i": 29, "j": 46, "k": 50, "l": 44, "m": 62, "n": 52, "o": 54, "p": 48, "q": 55, "r": 48, "s": 47, "t": 50, "u": 50, "v": 53, "w": 68, "x": 50, "y": 51, "z": 48, "-": 36}, ANCHO_D = [49, 36, 46, 46, 50, 46, 46, 46, 47, 47];
    const texto = (o.grupo ? j.nombreEtapa(o) : "Etapa " + o.etapa).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const CARTEL_ALTO = 17; // alto de las letras del cartel (px)
    const esc = CARTEL_ALTO / 52, escD = esc * 52 / 61, junta = 5, espacio = 16; // las letras miden 52 de alto en el dibujo de 64; los números 61
    const lista = []; let ancho = 0;
    texto.split("").forEach(function (ch) {
      if (ch === " ") { ancho += espacio * esc; lista.push(null); return; }
      if (/[0-9]/.test(ch)) { lista.push(["d" + ch, ANCHO_D[+ch] * escD, escD]); ancho += (ANCHO_D[+ch] - junta) * escD; return; }
      if (ANCHO_L[ch] !== undefined) { const an = ch === "-" ? "guion" : ch; lista.push([an, ANCHO_L[ch] * esc, esc]); ancho += (ANCHO_L[ch] - junta) * esc; }
    });
    let x = 360 - ancho / 2, k = 0;
    const cy = 187; // 4 px más arriba que al principio (Agustin 19-dic)
    lista.forEach(function (pz) {
      if (!pz) { x += espacio * esc; return; }
      const sp = piezas[k++]; if (!sp) return;
      if (sp.__anim !== pz[0]) { sp.__anim = pz[0]; sp.setAnimationName(pz[0]); }
      sp.setScale(pz[2]); U.mostrar(sp, true);
      const arriba = pz[0][0] === "d" && pz[0].length === 2 ? cy - 31.5 * pz[2] : cy - 30 * esc; // centro del dibujo a la altura del cartel
      sp.setX(Math.round(x)); sp.setY(Math.round(arriba));
      x += pz[1] - junta * pz[2];
    });
    for (; k < piezas.length; k++) U.mostrar(piezas[k], false);
  }
}
// Indicador de oleada (como Legend of Mushroom): 4 puntos de las oleadas de bichos y la calavera del jefe al final.
// Con los dibujos del hilo de arte (oleada_*.png); si faltan, se dibuja con círculos.
{
  const Ci = function (x, y, r, c) { if (pintor && pintor.drawCircle) { pintor.setFillColor(c); pintor.setFillOpacity(255); pintor.drawCircle(x, y, r); } };
  // Cartel de DERROTA (arte de Macarena): al perder con el jefe se oscurece solo una franja del medio de la pelea,
  // el cartel cae rebotando y el botón Desafiar queda abajo del cartel; a los MOV.derrotaDur s se va y el botón vuelve arriba.
  const anD = estado.cartelDerrota = estado.cartelDerrota || {};
  if (anD.farmeoAntes === false && g.farmeo) { anD.derrota = 0; sonar("derrota"); }
  anD.farmeoAntes = !!g.farmeo;
  if (anD.derrota === undefined || !g.farmeo) anD.derrota = 99;
  anD.derrota += Math.min(0.25, runtimeScene.getTimeManager().getElapsedTime() / 1000);
  const DD = { dur: 3.2, cae: 0.6, franja: [0, 702], y: 330, esc: 0.62, boton: [360, 470], escBoton: 0.42 }; // sombra sobre toda la pelea (pedido de Macarena)
  const enDerrota = !!g.farmeo && anD.derrota < DD.dur;
  {
    const franja = obj("SprDerrotaFranja"), cartel = obj("SprDerrotaCartel"), t = anD.derrota;
    const sale = Math.min(1, Math.max(0, (DD.dur - t) / 0.35)), entra = Math.min(1, t / 0.25);
    U.mostrar(franja, enDerrota && !!cartel); U.mostrar(cartel, enDerrota && !!cartel);
    if (enDerrota && franja && cartel) {
      franja.setScaleX ? (franja.setScaleX(80), franja.setScaleY((DD.franja[1] - DD.franja[0]) / 16)) : franja.setScale(80);
      franja.setX(0); franja.setY(DD.franja[0]); if (franja.setOpacity) franja.setOpacity(Math.round(165 * entra * sale));
      const k = Math.min(1, t / DD.cae); // cae desde arriba y rebota (ease out bounce)
      const rb = k < 1 / 2.75 ? 7.5625 * k * k : k < 2 / 2.75 ? 7.5625 * (k - 1.5 / 2.75) * (k - 1.5 / 2.75) + 0.75 : k < 2.5 / 2.75 ? 7.5625 * (k - 2.25 / 2.75) * (k - 2.25 / 2.75) + 0.9375 : 7.5625 * (k - 2.625 / 2.75) * (k - 2.625 / 2.75) + 0.984375;
      const cy = -150 + (DD.y + 150) * rb, e = DD.esc;
      cartel.setScale(e); cartel.setX(360 - 450 * e); cartel.setY(cy - 148 * e);
      if (cartel.setOpacity) cartel.setOpacity(Math.round(255 * sale));
    }
  }
  estado.zonaDesafiar = enDerrota && obj("SprDerrotaCartel") ? [DD.boton[0] - 70, DD.boton[1] - 60, DD.boton[0] + 70, DD.boton[1] + 85] : null;
  const txtDesafiar = obj("TxtDesafiar");
  U.mostrar(txtDesafiar, !!g.farmeo);
  if (g.farmeo && !obj("SprDesafiar")) { // perdiste con el jefe: botón "Desafiar" (calavera roja que late) en lugar de los puntos
    const late = 1 + 0.08 * Math.sin(estado.tiempo * 5);
    Ci(360, 232, 30 * late, "255;80;80"); Ci(360, 232, 24 * late, "200;30;40");
    Ci(348, 214, 5, "250;245;235"); Ci(372, 214, 5, "250;245;235");
    Ci(360, 229, 11, "250;245;235"); R(354, 235, 366, 244, "250;245;235");
    Ci(355, 228, 3, "60;10;10"); Ci(365, 228, 3, "60;10;10");
  }
  if (g.farmeo) U.centrarEn(txtDesafiar, "Desafiar", 360, estado.zonaDesafiar ? DD.boton[1] + 62 : 272);
  const olas = o.olas || 5, x0 = 260, paso = 50, y = 216, actualOla = o.ola || 1;
  // Con los dibujos (barra de madera con miel, celditas de panal y emblema del jefe)
  const barra = obj("SprOlaBarra"), llena = obj("SprOlaLlena"), celdas = runtimeScene.getObjects("SprOlaCelda") || [], emblema = obj("SprOlaJefe");
  const conDibujos = !!barra && !!emblema && celdas.length >= olas - 1;
  [barra, llena, emblema].concat(celdas).forEach(function (x) { U.mostrar(x, conDibujos && !g.farmeo); });
  const desafiar = obj("SprDesafiar");
  U.mostrar(desafiar, !!g.farmeo && !!desafiar);
  if (conDibujos && !g.farmeo) {
    barra.setScale(250 / 863); barra.setX(235); barra.setY(y - 14);
    if (llena) {
      const n = "p" + Math.min(olas, actualOla);
      if (llena.__anim !== n) { llena.__anim = n; llena.setAnimationName(n); }
      llena.setScale(250 / 862); llena.setX(235); llena.setY(y - 14.6);
    }
    celdas.forEach(function (c, i) {
      const k = i + 1, cx = 255 + paso * i;
      const estadoC = k < actualOla ? "encendida" : k === actualOla ? "actual" : "apagada";
      if (c.__anim !== estadoC) { c.__anim = estadoC; c.setAnimationName(estadoC); }
      const lado = estadoC === "actual" ? 234 : 178, esc = 36 / 178; // la "actual" trae 28 px de brillo a cada lado
      c.setScale(esc); c.setX(cx - lado * esc / 2); c.setY(y - (estadoC === "actual" ? 239 : 183) * esc / 2);
    });
    const jefeAhora = actualOla >= olas, an2 = jefeAhora ? "rojo" : "gris";
    if (emblema.__anim !== an2) { emblema.__anim = an2; emblema.setAnimationName(an2); }
    const ej = (jefeAhora ? 52 : 46) / 236;
    emblema.setScale(ej); emblema.setX(460 - 236 * ej / 2); emblema.setY(y - 231 * ej / 2);
  }
  if (g.farmeo && desafiar) { // botón Desafiar con su dibujo (hexágono rojo que late)
    const abajo = !!estado.zonaDesafiar, late = 1 + 0.06 * Math.sin(estado.tiempo * 5), e = (abajo ? DD.escBoton : 0.3) * late;
    const by = abajo ? DD.boton[1] : 230;
    desafiar.setScale(e); desafiar.setX(360 - 128 * e); desafiar.setY(by - 128 * e);
  }
  if (!g.farmeo && !conDibujos) {
    R(x0, y - 4, x0 + paso * (olas - 1), y + 4, "25;25;25");
    if (actualOla > 1) R(x0, y - 2, x0 + paso * (actualOla - 1), y + 2, "120;210;110");
    for (let k = 1; k <= olas; k++) {
      const cx = x0 + paso * (k - 1), pasada = k < actualOla, ahora = k === actualOla;
      if (k < olas) {
        Ci(cx, y, ahora ? 11 : 9, "25;25;25");
        Ci(cx, y, ahora ? 8 : 6, ahora ? "255;255;255" : pasada ? "120;210;110" : "70;70;70");
      } else { // calavera del jefe: círculo rojo con carita y cuernitos
        Ci(cx - 10, y - 12, 4, "250;245;235"); Ci(cx + 10, y - 12, 4, "250;245;235");
        Ci(cx, y, 15, "60;10;10");
        Ci(cx, y, 13, ahora ? "230;40;40" : "160;30;30");
        Ci(cx, y - 1, 7, "250;245;235"); R(cx - 4, y + 3, cx + 4, y + 8, "250;245;235");
        Ci(cx - 3, y - 1, 2, "60;10;10"); Ci(cx + 3, y - 1, 2, "60;10;10");
      }
    }
  }
  // Contra el jefe: reloj y barra celeste de 40 s que se vacía
  const txtReloj = obj("TxtRelojJefe");
  U.mostrar(txtReloj, !!o.jefe);
  const reloj = obj("SprRelojJefe"), relojBarra = obj("SprRelojBarra"), relleno = obj("SprRelojRelleno");
  const conReloj = !!reloj && !!relojBarra && !!relleno;
  [reloj, relojBarra, relleno].forEach(function (x) { U.mostrar(x, conReloj && !!o.jefe); });
  if (o.jefe) {
    const total = j.tiempoJefeTotal || 40, queda = Math.max(0, j.tiempoJefe === undefined ? total : j.tiempoJefe);
    const seg = Math.ceil(queda);
    if (conReloj) { // dibujos del hilo de arte: reloj de arena + barra de madera; el relleno se acorta en 20 pasos (rojo con menos de 10 s)
      reloj.setScale(0.25); reloj.setX(272); reloj.setY(228);
      relojBarra.setScale(0.5); relojBarra.setX(300); relojBarra.setY(238);
      const paso = Math.ceil(20 * queda / total), an3 = (queda < 10 ? "r" : "c") + String(Math.max(1, paso)).padStart(2, "0");
      U.mostrar(relleno, paso > 0);
      if (relleno.__anim !== an3) { relleno.__anim = an3; relleno.setAnimationName(an3); }
      relleno.setScale(0.5); relleno.setX(306.5); relleno.setY(243.5);
      U.centrarEn(txtReloj, "00:" + String(seg).padStart(2, "0"), 390, 251);
    } else {
      Ci(292, 238, 12, "200;150;30"); Ci(292, 238, 9, "255;255;255");
      R(291, 231, 293, 239, "40;40;60"); R(292, 237, 297, 239, "40;40;60");
      R(308, 231, 440, 245, "25;25;25");
      R(310, 233, 310 + 128 * queda / total, 243, queda < 10 ? "255;110;90" : "80;200;240");
      U.centrarEn(txtReloj, "00:" + String(seg).padStart(2, "0"), 374, 238);
    }
  }
}
U.texto(btnVelocidad, "x" + U.VELOCIDADES[estado.velocidad]);
U.fondoBoton(pintor, btnVelocidad, true, "255;209;26");
U.fondoBoton(pintor, btnReiniciar, true, "200;200;200");

// =====================================================================
// CENTRO: la pelea
// =====================================================================
if (!obj("SprFondo")) {
  R(0, 172, 720, 600, "120;190;110");    // cielo/pasto provisorio si falta el dibujo del fondo
  R(0, 430, 720, 600, "89;150;77");
}
// ---------------------------------------------------------------------
// MOVIMIENTO DE LA PELEA (todo por código, con los dibujos de siempre).
// Para ajustar a gusto, cambiá estos números (segundos y píxeles):
// ---------------------------------------------------------------------
// Cuánto más abajo (px) está la línea del piso de la pelea: antes los pies quedaban en y 454 y parecía que volaba (pedido de Macarena)
const BAJA = 85;
// Tamaño de la abeja y de los bichos en la pelea (Agustin 19-dic: "nuestros personajes y mobs son muy grandes"; en LoM son
// más chicos y sobra piso para caminar). 1 = el tamaño de antes. PIE = la línea del piso (pies de la fila del medio).
const TAM_ABEJA = 0.74, TAM_BICHO = 0.74, PIE = 454 + BAJA;
const MOV = {
  clonX: 320,
  pasoDur: 0.45, // cuando muere el de adelante, el de al lado tarda esto en pasar a su lugar // Abeja Espejo: pies del clon, adelante de la abeja (entre ella y los bichos)
  // --- abeja al disparar (todos sus golpes son a distancia), como el hongo de Legend of Mushroom:
  //     1) IMPULSO: se agacha (se aplasta) y se echa para atrás   2) SUELTA: se estira hacia adelante y sale el tiro
  //     3) VUELVE a su lugar con un rebotecito. La cara se pone enojada mientras dura.
  anticipo: 0.09, soltar: 0.10, volver: 0.22,                  // segundos de cada parte
  aplastaImpulso: 0.13, estiraSoltar: 0.11, rebote: 0.04,      // cuánto se aplasta / se estira (0,1 = 10 %)
  giroImpulso: -8, giroSoltar: 9, avanceSoltar: 12,             // se inclina atrás (-) y adelante (+) en grados; avanza en px al soltar
  caraEnojada: 0.32,                           // segundos que dura cada cara (dibujos abeja_cara_*.png)
  parpadeoCada: 3, parpadeoDur: 0.14,                           // parpadea sola cada ~3 s (un poco al azar), con los ojos cerrados parpadeoDur s
  // --- abeja al recibir un golpe: se aplasta y se echa atrás, sin cambiar la cara (pedido de Macarena)
  recibeDur: 0.28, recibeAplasta: 0, recibeGiro: 0, recibeEmpuje: 0, // sin efecto al recibir (Agustin 18-dic: "no quiero que haya efecto de daño"; antes 0.14, -10, 14)
  manoX: 245, manoY: 190,                                       // abeja: de dónde sale el disparo (puño derecho, en el dibujo de 320x320)
  brazoGiro: -30, brazoDur: 0.22, brazoPausa: 0.15, hombroX: 196, hombroY: 198, manoPiezaX: 261, manoPiezaY: 211, // abeja en piezas: el brazo sube al disparar y vuelve a su lugar (descansa brazoPausa antes de volver a subir)
  aleteoVel: 24, aleteoGiro: 12, alaX: 139, alaY: 186,            // abeja en piezas: aleteo de las alas, solo hacia arriba desde su lugar (giro en la unión con el cuerpo)
  piernaGiro: 24, caderaAtrasX: 123, caderaAdelanteX: 188, caderaY: 262, // abeja en piezas: al caminar cada pierna va y viene desde la cadera (una adelante, la otra atrás)
  tiroDur: 0.22, tiroTam: 13, tiroColor: "255;225;70", tiroCritico: "255;100;50", // disparo de la abeja: duración del viaje, tamaño y colores
  tiroArma: 64, tiroEfecto: 110, tiroEstela: 0.07, tiroGira: 0, // proyectil dibujado (SprTiro): lado del arma en chiquito, de los dibujos de clase, separación de la estela
  respiraVel: 3, respiraTam: 0.035, flotaAlto: 4, flotaVel: 2.2, // abeja: respira (se estira y aplasta suave) y flota un poquito
  // --- caminata entre oleadas: el fondo se mueve, la abeja da pasitos (rebota e inclina) y pasan rayas de velocidad
  fondoVel: 560, pasoVel: 15, pasoAlto: 8, pasoAplasta: 0.07, giroCamina: 7, rayas: 7, polvo: 0.13, // polvo = cada cuántos segundos sale una nubecita
  vsDur: 2.2, vsJunta: 0.35, vsDestello: 0.3, vsRebote: 0.4,                                                   // presentación "VS" antes de pelear con el jefe (pedido de Macarena)
  entradaDur: 0.45, entradaDist: 280,                           // el monstruo nuevo entra desde la derecha (desde 540 + entradaDist)
  alcanceAbeja: 425, alcanceJefe: 470,                                              // el ataque básico de la abeja llega hasta acá (x del centro del bicho); más lejos no dispara (pedido de Agustin: antes 560, 18-dic más corto para que los bichos lleguen)
  lejosBicho: 425, lejosJefe: 470,                                // los bichos que tiran de lejos se quedan acá, como mucho (Agustin 19-dic marcó el límite en x 425); los jefes, más grandes, un poco más lejos
  caminaBicho: 190, cercaBicho: 300, cercaJefe: 345,              // camina hacia la abeja (px/s) hasta pegarle al lado (centro del bicho / del jefe)
  colaPaso: 62, colaAlto: 0, colaTam: 0.9,                       // los otros bichos de la tanda: al lado del primero, todos pegando (separación, altura y tamaño)
  filas: [[0, 1, 5, 0], [-70, 0.85, 4, 20], [70, 1.1, 6, -12]],  // 3 filas con profundidad (pedido de Agustin 18-dic): [cuánto más arriba/abajo, tamaño, z, corrimiento en x] del 1.º, 2.º y 3.º de la tanda.
                                                                  // Cada bicho se queda en su fila toda la pelea (Agustin 19-dic: "que no se turnen para ir al medio")
  entraSeparados: 45,                                             // al entrar la tanda caminando, separación entre uno y otro
  // --- impacto del tiro en el monstruo: destello, chispas, polvo y el monstruo se va para atrás
  impactoDur: 0.32, impactoTam: 58, impactoChispas: 8, empujeMonstruo: 16, giroMonstruo: 9,
  golpeDur: 0.18, sacudon: 7, aplastar: 0.12,                  // monstruo: se sacude y se aplasta al recibir
  parpadeo: 110,                                                // monstruo: transparencia del parpadeo al recibir (255 = no parpadea)
  parpadeoAbeja: 255,                                           // abeja: no parpadea al recibir (Agustin 18-dic; antes 110)
  muerteDur: 0.35, apareceDur: 0.25, chispas: 10,              // monstruo: muere (se achica, sube y se desvanece) y aparece el siguiente
  ataqueDur: 0.25, ataqueDist: 30,                             // monstruo: embiste a la abeja cuando le pega
  saltoMonstruo: 6, saltoVel: 4,                                // monstruo: saltito mientras espera
  compFlota: 6, compVel: 2.6, compSalto: 12, compSaltoDur: 0.18, // compañeros: flotan y dan un saltito al disparar
  balaDur: 0.28, balaTam: 9, balaColor: "255;205;60", balasMax: 16, // compañeros: bolita de miel que vuela al monstruo
  // --- restos al morir (como los huesos del hongo): salen volando girando, rebotan en el piso y se desvanecen;
  //     las monedas rebotan y después vuelan al contador de oro
  huesos: 4, calavera: true, monedas: 4, restosDur: 1.3, restosGravedad: 1100, reboteRestos: 0.45, piso: PIE + 2, monedaVuela: 0.55, // la abeja y los bichos pisan el piso del fondo (pedido de Macarena)
  // colmenitas que suelta la oleada: tamaño en px, cuándo vuelan a la colmena grande y cuánto tarda el viaje
  colmenitaTam: 46, colmenitaVuela: 1.0, colmenitaViaje: 0.6,
};
const dt = Math.min(0.25, runtimeScene.getTimeManager().getElapsedTime() / 1000);
estado.tiempo = (estado.tiempo || 0) + dt;
L.t += dt; L.sacude += dt; L.pof += dt;
const an = estado.anim = estado.anim || { disparo: 9, golpe: 9, muerte: 9, ataque: 9, balas: [], chispas: [], saltos: [0, 0, 0, 0, 0], ataques: 0 };
// partidas abiertas antes de estos cambios
for (const c of ["disparo", "brazo", "impacto", "entrada"]) if (an[c] === undefined) an[c] = 9;
if (!an.efectos) an.efectos = [];
if (!an.rayas) an.rayas = [];
if (!an.polvos) an.polvos = [];
if (!an.restos) an.restos = [];
if (an.camina === undefined) { an.camina = 0; an.polvoT = 0; an.cara = { tipo: "", edad: 9 }; }
if (an.paso === undefined) an.paso = 9;
for (const c of ["disparo", "brazo", "golpe", "muerte", "ataque", "impacto", "entrada", "paso"]) an[c] += dt;
an.cara.edad += dt;
an.saltos = an.saltos.map(function (v) { return v + dt; });
const PREPARA = MOV.anticipo + MOV.soltar; // hasta acá no se puede empezar otro impulso
// Cada golpe sale como disparo (abeja o compañero) y "pega" cuando llega al monstruo: ahí se sacude y sale el número
// Números de daño (estilo LoM): cuánto duran, cuánto suben, el salto inicial y el estilo de cada clase de número
const completo = function (n) { return String(Math.max(0, Math.round(n))); }; // daño con todos los números: 2000, no 2K (Agustin 19-dic)
const ANCHO_NUM = { b: [49, 36, 46, 46, 50, 46, 46, 46, 47, 47], r: [49, 35, 46, 46, 50, 45, 47, 46, 46, 47] }; // ancho de num_blanco_N / num_critico_N.png
const NUM = {
  dur: 1.1, sube: 40, pop: 0.6, popDur: 0.14, altoPalabra: 1.2, altoNumero: 1.0, pegaNumero: 6, desvanece: 0.65, separa: 1.15, suave: 16, porColumna: 5, mezcla: 16,
  repetida: 0.3, retrasoRecibido: 0.12, // segundos: no repetir la misma palabra; el daño recibido sale cuando el bicho embiste
  estilos: { // solo 2 colores (Agustin 19-dic): blanco clásico para el daño normal y rojo para los críticos. Tamaño y cursiva siguen
    abeja: { color: "255;255;255", borde: "50;28;18", tam: 26 },
    critico: { color: "255;58;48", borde: "255;242;225", tam: 36 },
    companero: { color: "255;255;255", borde: "50;28;18", tam: 22 },
    habilidad: { color: "255;255;255", borde: "50;28;18", tam: 24, cursiva: true },
    poder: { color: "255;255;255", borde: "50;28;18", tam: 28, cursiva: true },
    criticoHab: { color: "255;58;48", borde: "255;242;225", tam: 32, cursiva: true },
    clon: { color: "255;255;255", borde: "50;28;18", tam: 22 },
    recibido: { color: "255;255;255", borde: "50;28;18", tam: 24 },
    recibidoCritico: { color: "255;58;48", borde: "255;242;225", tam: 32 },
    palabra: { color: "222;156;92", borde: "255;246;228", tam: 24, palabra: true },
    palabraCritico: { color: "255;70;40", borde: "255;246;228", tam: 24, palabra: true },
    esquiva: { color: "110;200;255", borde: "255;255;255", tam: 24, palabra: true },
    aturdido: { color: "255;225;70", borde: "70;45;5", tam: 22, palabra: true },
    cura: { color: "255;255;255", borde: "50;28;18", tam: 24 },
  },
};
const llegadas = []; // golpes que llegan al monstruo en este cuadro
const pegar = function (gp) {
  llegadas.push(gp);
  an.golpe = 0;
  if (gp.tipo === "abeja" || gp.tipo === "critico") { // impacto grande del tiro de la abeja
    an.impacto = 0;
    const x = (an.posX || 540) - 25 + Math.random() * 20, y = PIE + (an.dyFrente || 0) - 74 * TAM_BICHO + Math.random() * 20, critico = gp.tipo === "critico", n = MOV.impactoChispas + (critico ? 4 : 0);
    const chispas = [];
    for (let i = 0; i < n; i++) { const ang = Math.PI * 2 * i / n + Math.random() * 0.6; chispas.push([Math.cos(ang), Math.sin(ang), 0.7 + Math.random() * 0.6]); }
    an.efectos.push({ x: x, y: y, edad: 0, critico: critico, chispas: chispas });
    if (an.efectos.length > 6) an.efectos.shift();
  }
  if (gp.atras && !gp.mata) { // daño en área a uno de los de atrás (en cualquier fila): se sacude, parpadea y le saltan chispitas
    an.golpeCola = an.golpeCola || {}; an.golpeCola[gp.atras] = estado.tiempo || 0;
    const xa = (an.xCola && an.xCola[gp.atras]) || (an.posX || 540) + MOV.colaPaso * gp.atras, ya = PIE + ((an.yCola && an.yCola[gp.atras]) || 0) - 60 * TAM_BICHO;
    for (let i = 0; i < 5; i++) { const ang = Math.PI * 2 * i / 5 + Math.random() * 0.6; an.chispas.push({ x: xa, y: ya, vx: Math.cos(ang) * 160, vy: Math.sin(ang) * 160 - 60, edad: 0 }); }
  }
};
// ---------- Habilidades y poderes: animación de cada una (propuesta "Animación de habilidades y poderes") ----------
// 7 moldes: A disparo grande, B lluvia, C enjambre, D piso, E rayo, F onda/remolino, G aura propia.
// Las 11 Exóticas (m: "X") tienen su propia animación (ESPECIAL, más abajo).
// Cada habilidad elige molde, dibujo (d), colores (c, c2), cantidad (n) y la marca que deja (marca, seg).
// Mientras no estén los dibujos de efecto (efecto_<d>.png → SprEfecto), las piezas se dibujan con formas.
const HAB_ANIM = [
  { m: "A", d: "aguijon", c: "255;200;40", c2: "255;245;180", n: 2 },                       // 1 Doble Aguijón
  { m: "A", d: "polen", c: "255;225;70", c2: "255;250;200", n: 5 },    // 2 Ráfaga de Polen
  { m: "A", d: "gota", c: "255;170;20", c2: "255;230;140", n: 1, arco: 90, grande: 1.6 },   // 3 Gota de Miel Gigante
  { m: "D", d: "charco", c: "240;160;20", c2: "255;215;110", durar: 5, marca: "lento", seg: 5 },    // 4 Charco de Miel
  { m: "F", f: "ondas", onda: "onda_grito", c: "255;80;50", c2: "255;190;150", aura: "255;90;60", marca: "abejaAtk", seg: 5 }, // 5 Grito de Guerra
  { m: "B", d: "cristal", c: "200;235;255", c2: "255;255;255", n: 15, durar: 5 },    // 6 Granizo de Cera
  { m: "D", d: "celdas", c: "250;205;90", c2: "255;240;190", marca: "atrapado", seg: 1.5 },  // 7 Trampa de Cera
  { m: "A", d: "aguijon", c: "120;220;255", c2: "230;250;255", n: 3, aura: "120;220;255", rayas: true, marca: "abejaVel", seg: 5 }, // 8 Vuelo Veloz
  { m: "C", d: "obrera", c: "255;205;40", c2: "60;40;20", n: 15, durar: 5 },    // 9 Enjambre de Obreras
  { m: "B", d: "panal", c: "255;185;30", c2: "255;235;150", n: 5 },    // 10 Lluvia de Panales
  { m: "D", d: "raices", c: "110;170;60", c2: "255;130;190", marca: "atrapado", seg: 1.5 },  // 11 Raíces de Flor
  { m: "A", d: "gota", c: "255;120;180", c2: "255;210;235", n: 1, piso: true, marca: "lento", seg: 5 }, // 12 Néctar Pegajoso
  { m: "A", d: "esfera", c: "255;230;120", c2: "255;255;235", n: 1, aura: "120;240;120", marca: "cura", seg: 3 }, // 13 Jalea Real
  { m: "C", d: "avispa", c: "255;150;20", c2: "40;30;20", n: 3, durar: 5, quedan: true },    // 14 Avispas Aliadas
  { m: "A", d: "panal", c: "255;190;40", c2: "255;240;170", n: 1, aura: "150;220;255", marca: "escudo", seg: 10 }, // 15 Escudo de Panal
  { m: "B", d: "estrella", c: "255;215;50", c2: "255;255;210", n: 5 },                     // 16 Estrellas de Miel
  { m: "A", d: "colmena", c: "255;190;40", c2: "255;120;30", n: 1, grande: 1.4 },    // 17 Llamado de la Colmena
  { m: "B", d: "castana", c: "140;90;40", c2: "200;150;80", n: 3, rebota: true, marca: "lento", seg: 5 }, // 18 Castañas Espinosas
  { m: "A", d: "cardo", c: "170;90;200", c2: "120;180;80", n: 1, gira: true, marca: "menos", seg: 5 },    // 19 Cardo Punzante
  { m: "F", f: "ondas", onda: "onda_zumbido", c: "200;200;255", c2: "255;255;255", marca: "lento", seg: 5 },      // 20 Zumbido Ensordecedor
  { m: "A", d: "moneda", c: "255;200;40", c2: "255;245;170", n: 1, gira: true, aura: "255;210;60", marca: "abejaAtk", seg: 5 }, // 21 Moneda de Miel
  { m: "A", d: "gota", c: "140;220;255", c2: "235;250;255", n: 8, chorro: true, marca: "desarmado", seg: 3 }, // 22 Chorro de Rocío
  { m: "F", f: "nube", d: "polen", c: "190;140;255", c2: "240;220;255", n: 10, envuelve: true, marca: "aturdido", seg: 1.5 }, // 23 Polen Dormilón
  { m: "A", d: "aguijon_oscuro", c: "50;35;45", c2: "255;210;60", n: 1, rapido: true, corte: true },    // 24 Aguijón Final
  { m: "F", f: "nube", d: "humo", c: "170;165;160", c2: "230;225;220", n: 10, envuelve: true, marca: "menos", seg: 5 }, // 25 Humo del Apicultor
  { m: "C", d: "zangano", c: "200;150;60", c2: "150;210;255", n: 3, guardia: true, durar: 10, porSeg: 3 },    // 26 Guardia de Zánganos
  { m: "F", f: "tornado", c: "200;240;255", c2: "255;255;255", aura: "255;120;80", marca: "abejaAtk", seg: 5 }, // 27 Tornado de Alas
  { m: "X", u: "sol", c: "255;220;80", c2: "255;255;230", marca: "invulnerable", seg: 3 },            // 28 Rayo de Sol Dorado
  { m: "X", u: "perforante", c: "210;220;235", c2: "255;255;255", marca: "sangrado", seg: 5 },        // 29 Aguijón Perforante
  { m: "X", u: "remolino", c: "255;200;40", c2: "255;245;180" },                              // 30 Remolino de Aguijones
  { m: "X", u: "espejo", c: "200;240;255", c2: "255;255;255" },                                            // 31 Abeja Espejo
  { m: "X", u: "petalos", c: "255;140;190", c2: "255;220;235" },                                     // 32 Flechas de Pétalo
  { m: "X", u: "dragon", c: "255;140;30", c2: "255;230;120" },                               // 33 Rugido del Dragón de Miel
  { m: "X", u: "luna", c: "230;40;60", c2: "255;170;170", marca: "carga", seg: 8 },                // 34 Luna de Miel Roja
  { m: "X", u: "cartas", c: "240;60;80", c2: "255;255;255" },                                      // 35 Cartas de la Reina
  { m: "X", u: "mariposas", c: "190;120;255", c2: "255;190;240" },                                // 36 Mariposas Soñadoras
  { m: "X", u: "reina", c: "180;230;255", c2: "255;255;255" },                             // 37 Espíritu de la Reina Antigua
  { m: "X", u: "constelacion", c: "130;200;255", c2: "255;255;255" },                            // 38 Constelación de Panal
];
// Tiempos de las Exóticas: [segundos en que pega], duración (el dibujo de cada una está en ESPECIAL)
const ESP_T = {
  sol: [[0.55, 0.7, 0.85], 1.3],
  perforante: [[0.62], 1.15],
  remolino: [[0.55, 0.65, 0.75, 0.85, 0.95, 1.05], 1.4],
  espejo: [[], 0.7],
  petalos: [[0.7, 0.8, 0.9, 1.0, 1.15], 1.55],
  dragon: [[0.65, 0.78, 0.91, 1.04], 1.45],
  luna: [[0.7, 0.85, 1.0], 1.45],
  cartas: [[0.6, 0.72, 0.84, 0.96, 1.15], 1.55],
  mariposas: [[0.8, 0.9, 1.0, 1.1], 1.6],
  reina: [[0.75, 0.9, 1.05, 1.2], 1.65],
  constelacion: [[0.85, 0.95, 1.05, 1.15, 1.25, 1.35], 1.75],
};
// Poderes de clase (nombre del poder → animación). Todos más grandes, con destello y la abeja brillando.
// Las marcas de los poderes salen del estado real de la pelea (escudo, lento, vulnerable, mejoras).
const PODER_ANIM = {
  "Aguijón de Miel": { m: "A", d: "aguijon", c: "255;200;30", c2: "255;250;200", n: 1 },
  "Ráfaga Exploradora": { m: "A", d: "aguijon", c: "255;200;30", c2: "255;250;200", n: 3 },
  "Esfera de Miel": { m: "A", d: "esfera", c: "170;90;230", c2: "240;210;255", n: 1, grande: 1.5 },
  "Rayo de Jalea Real": { m: "E", pilar: "rayo_jalea", c: "255;225;110", c2: "255;255;235", aura: "130;240;130" },
  "Juicio Alado": { m: "E", pilar: "rayo_dorado", d: "pluma", c: "255;245;200", c2: "255;255;255", aura: "255;240;170", alas: true, plumas: 8 },
  "Meteoro de Polen Negro": { m: "B", d: "meteoro", c: "90;50;120", c2: "200;120;255", n: 1, diagonal: true, grande: 2.2 },
  "Estrella Caída": { m: "B", d: "estrella", c: "120;40;160", c2: "255;150;255", n: 1, diagonal: true, grande: 2.8, onda: true },
  "Flecha de Hoja": { m: "A", d: "flecha", c: "110;200;70", c2: "220;255;190", n: 4 },
  "Lluvia Dorada": { m: "B", d: "flecha_dorada", c: "255;210;60", c2: "255;250;210", n: 6 },
  "Flecha del Sol": { m: "B", d: "flecha_dorada", c: "255;170;40", c2: "255;250;200", n: 10, rayo: true },
  "Virote Perforante": { m: "A", d: "virote", c: "120;60;160", c2: "220;170;255", n: 1, atraviesa: true, grande: 1.5 },
  "Enjambre Sombrío": { m: "C", d: "avispa_sombra", c: "90;50;120", c2: "20;10;30", n: 8 },
  "Onda de Panal": { m: "F", f: "ondas", onda: "onda_panal", hex: true, c: "255;200;60", c2: "255;245;190", aura: "150;220;255" },
  "Martillo de Cera": { m: "B", d: "martillo", c: "250;215;120", c2: "255;245;210", n: 1, grande: 2.4, onda: true, aura: "150;220;255" },
  "Espada Celestial": { m: "E", pilar: "rayo_celeste", d: "espada", c: "200;235;255", c2: "255;255;255", espada: true, aura: "150;220;255" },
  "Torbellino de Aguijones": { m: "F", f: "remolino", d: "aguijon_oscuro", c: "160;60;80", c2: "255;150;150", n: 10, aura: "255;80;60" },
  "Furia del Abismo": { m: "F", f: "remolino", d: "llama", c: "120;20;40", c2: "255;90;60", n: 12, aura: "255;40;40" },
};
// Animaciones en curso: an.hab = [{ def, edad, esc, poder, impactos: [seg], golpes: [esperando], ... }]
if (!an.hab) { an.hab = []; an.estallidos = []; an.marcas = []; an.destello = 9; an.temblor = 0; }
const salidaHab = function (h, i) { const d = h.def; return 0.08 + i * (d.chorro ? 0.05 : 0.13); };
const viajeHab = function (h) { const d = h.def; return d.rapido ? 0.16 : d.arco ? 0.45 : d.atraviesa ? 0.5 : 0.3; };
const nuevaHab = function (l) {
  const poder = l.hab === undefined;
  const def = poder ? (PODER_ANIM[l.poder] || PODER_ANIM["Aguijón de Miel"]) : HAB_ANIM[l.hab] || HAB_ANIM[0];
  const rareza = poder ? 7 : A.BALANCE.habilidades[l.hab].rareza;
  // tamaño: poderes 1,5 (o su "grande"); habilidades crecen con la rareza
  const esc = poder ? Math.max(1.5, def.grande || 0) : (1 + rareza * 0.06) * (def.grande || 1);
  const MOLDE = { A: "disparo", B: "lluvia", C: "enjambre", D: "piso", E: "rayo", F: "onda", G: "aura", X: "exotica" };
  if (poder) sonar("poder"); else U.sonidoHabilidad(runtimeScene, l.hab, MOLDE[def.m]);
  const h = { id: l.id, def: def, edad: 0, poder: poder, rareza: rareza, esc: esc, golpes: [], hechos: 0, impactos: [] };
  const n = def.n || 1, I = h.impactos;
  if (def.durar) for (let i = 0, t = Math.round(def.durar * (def.porSeg || 1)); i < t; i++) I.push(0.6 + i / (def.porSeg || 1)); // como core (DURAN_PRIMERO): pega cada segundo
  else if (def.m === "A") for (let i = 0; i < n; i++) I.push(salidaHab(h, i) + viajeHab(h) * (def.atraviesa ? 0.55 : 1));
  else if (def.m === "B") for (let i = 0; i < n; i++) I.push(0.05 + i * (n > 6 ? 0.06 : 0.1) + (def.diagonal ? 0.5 : 0.35));
  else if (def.m === "C") for (let i = 0; i < n; i++) I.push(i * 0.09 + 0.55);
  else if (def.m === "D") I.push(0.35);
  else if (def.m === "X") ESP_T[def.u][0].forEach(function (t) { I.push(t); });
  else if (def.m === "E") I.push(0.2, 0.35, 0.5);
  else if (def.f === "ondas") I.push(0.35, 0.47, 0.59);
  else if (def.f === "remolino") I.push(0.3, 0.5, 0.7);
  else I.push(0.45);
  h.dur = def.durar ? I[I.length - 1] + 0.4 : def.m === "X" ? ESP_T[def.u][1] : I[I.length - 1] + (def.m === "E" ? 0.35 : def.m === "D" ? 0.55 : def.guardia ? 1.2 : 0.4);
  // la abeja lanza: impulso, brazo y cara enojada (como el golpe normal)
  if (an.disparo > preparaTiro()) an.disparo = 0;
  if (an.brazo > MOV.brazoDur + MOV.brazoPausa) an.brazo = 0;
  an.cara = { tipo: "enojada", edad: 0 };
  return h;
};
j.lanzamientos.splice(0).slice(-6).forEach(function (l) { an.hab.push(nuevaHab(l)); }); // al volver de otra pantalla, solo las últimas (6 = las que se dibujan a la vez)
if (an.hab.length > 6) an.hab.splice(0, an.hab.length - 6).forEach(function (h) { h.golpes.forEach(pegar); });
const habDe = function (id) { for (let i = 0; i < an.hab.length; i++) if (an.hab[i].id === id) return an.hab[i]; return null; };
j.golpes.splice(0).forEach(function (gp) {
  gp._frente = j.frente(); // a qué bicho de la tanda le pega (para bajar su barra recién cuando llega el golpe)
  const lleno = an.balas.length >= MOV.balasMax;
  if (gp.tipo === "companero" && gp.lugar >= 0) {
    an.saltos[gp.lugar] = 0;
    if (lleno) pegar(gp); else an.balas.push({ lugar: gp.lugar, edad: 0, dur: MOV.balaDur, gp: gp });
  } else if (gp.tipo === "abeja" || gp.tipo === "critico") {
    if (an.disparo > preparaTiro()) an.disparo = 0; // empieza el impulso (si ya estaba en uno, el tiro sale con ese)
    an.cara = { tipo: "enojada", edad: 0 };
    if (an.brazo > MOV.brazoDur + MOV.brazoPausa) an.brazo = 0; // el brazo hace el movimiento completo y vuelve a su lugar
    // el tiro sale recién cuando termina el impulso (edad negativa = todavía no salió)
    if (lleno) pegar(gp); else an.balas.push({ lugar: -1, edad: -Math.max(0, anticipoTiro() - an.disparo), dur: MOV.tiroDur, gp: gp });
  } else if (gp.tipo === "clon") { // Abeja Espejo: el clon dispara como la abeja
    an.clonDisparo = 0;
    sonar("disparo");
    if (lleno) pegar(gp); else an.balas.push({ lugar: -2, edad: -MOV.anticipo, dur: MOV.tiroDur, gp: gp });
  } else { // habilidades y poderes: pegan cuando llega su animación
    const h = gp.lanz ? habDe(gp.lanz) : null;
    if (h) h.golpes.push(gp); else pegar(gp);
  }
  if (gp.mata) sonar("monedas"); // las monedas que suelta (el bicho en sí no suena: pedido de Agustin)
  if (gp.mata && gp.atras) { // murió uno de los de atrás por el daño en área: restos en su lugar
    const xa = (an.xCola && an.xCola[gp.atras]) || (an.posX || 540) + MOV.colaPaso * gp.atras, dyA = (an.yCola && an.yCola[gp.atras]) || 0;
    for (let i = 0; i < MOV.huesos; i++) { const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 280 + Math.random() * 140; an.restos.push({ tipo: "hueso", x: xa, y: PIE + dyA - 44 * TAM_BICHO, vx: Math.cos(ang) * v * 0.8 + 60, vy: Math.sin(ang) * v, a: Math.random() * 6, va: (Math.random() - 0.5) * 24, edad: 0 }); }
    for (let i = 0; i < MOV.monedas; i++) { const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2, v = 280 + Math.random() * 140; an.restos.push({ tipo: "moneda", x: xa, y: PIE + dyA - 44 * TAM_BICHO, vx: Math.cos(ang) * v * 0.8, vy: Math.sin(ang) * v, a: 0, va: 0, edad: 0 }); }
    for (let i = 0; i < MOV.chispas; i++) { const ang = Math.PI * 2 * i / MOV.chispas; an.chispas.push({ x: xa, y: PIE + dyA - 60 * TAM_BICHO, vx: Math.cos(ang) * 220, vy: Math.sin(ang) * 220 - 100, edad: 0 }); }
    if (an.restos.length > 40) an.restos.splice(0, an.restos.length - 40);
  } else if (gp.mata) {
    an.vienePaso = (an.quedanAntes || 0) >= 1; an.paso = 0; // si había otro al lado, ese da un pasito adelante (no desaparece)
    an.filaMuerto = an.filaFrente; // y su fila
    an.muertoNombre = an.frenteNombre || an.muertoNombre; // el que murió (el de adelante en el cuadro anterior)
    // restos: huesos, calavera y monedas (tipo, x, y, velocidades, giro)
    const sale = function (tipo, i, n) {
      const ang = -Math.PI / 2 + (i / Math.max(1, n - 1) - 0.5) * 2.2 + (Math.random() - 0.5) * 0.4, v = 300 + Math.random() * 160;
      an.restos.push({ tipo: tipo, x: (an.posX || 540) + (Math.random() - 0.5) * 30, y: PIE + (an.dyFrente || 0) - 54 * TAM_BICHO, vx: Math.cos(ang) * v * 0.8 + 60, vy: Math.sin(ang) * v, a: Math.random() * 6, va: (Math.random() - 0.5) * 24, edad: 0 });
    };
    for (let i = 0; i < MOV.huesos; i++) sale("hueso", i, MOV.huesos);
    if (MOV.calavera) sale("calavera", 0.5, 2);
    for (let i = 0; i < MOV.monedas; i++) sale("moneda", i, MOV.monedas);
    if (an.restos.length > 40) an.restos.splice(0, an.restos.length - 40);
    an.muerte = 0;
    an.marcas = (an.marcas || []).filter(function (mk) { return ["lento", "atrapado", "aturdido", "menos", "desarmado", "sangrado"].indexOf(mk.tipo) < 0; }); // las marcas del bicho se van con él
    for (let i = 0; i < MOV.chispas; i++) { const ang = Math.PI * 2 * i / MOV.chispas + Math.random() * 0.5; an.chispas.push({ x: an.posX || 540, y: PIE + (an.dyFrente || 0) - 70 * TAM_BICHO, vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260 - 120, edad: 0 }); }
  }
});
an.balas.forEach(function (b) {
  b.edad += dt;
  if (b.lugar === -1 && !b.sono && b.edad >= 0) { b.sono = true; sonar("disparo"); } // sale el tiro de la abeja
  if (b.edad >= b.dur && !b.llego) { b.llego = true; pegar(b.gp); } });
an.balas = an.balas.filter(function (b) { return !b.llego; });
if ((j.ataquesMonstruo || 0) !== an.ataques) { an.ataques = j.ataquesMonstruo || 0; an.ataque = 0; }
// círculo con el pintor (si no hay círculos, un cuadradito)
const C = function (x, y, r, color, op) {
  if (pintor && pintor.drawCircle) { pintor.setFillColor(color); pintor.setFillOpacity(op === undefined ? 255 : op); pintor.drawCircle(x, y, r); }
  else R(x - r, y - r, x + r, y + r, color, op);
};
// lo mismo pero arriba de los dibujos (para destellos e impactos que tienen que verse encima del monstruo)
const CA = function (x, y, r, color, op) {
  if (pintorArriba && pintorArriba.drawCircle) { pintorArriba.setFillColor(color); pintorArriba.setFillOpacity(op === undefined ? 255 : op); pintorArriba.drawCircle(x, y, r); }
  else C(x, y, r, color, op);
};
const curva = function (edad, dur) { return edad < dur ? Math.sin(Math.PI * edad / dur) : 0; }; // 0 → 1 → 0
const suave = function (k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// Pose por "claves": [segundo, aplasta, giro, avance]; entre clave y clave pasa suave
const pose = function (t, claves) {
  for (let i = 1; i < claves.length; i++) {
    const a = claves[i - 1], b = claves[i];
    if (t < b[0]) { const k = suave((t - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k]; }
  }
  return [0, 0, 0];
};
const A_ = MOV.anticipo, S_ = MOV.soltar, V_ = MOV.volver;
const CLAVES_DISPARO = [[0, 0, 0, 0], [A_, MOV.aplastaImpulso, MOV.giroImpulso, -MOV.avanceSoltar * 0.4],
  [A_ + S_ * 0.6, -MOV.estiraSoltar, MOV.giroSoltar, MOV.avanceSoltar], [A_ + S_ + V_ * 0.45, MOV.rebote, -2, 2], [A_ + S_ + V_, 0, 0, 0]];
const CLAVES_RECIBE = [[0, 0, 0, 0], [MOV.recibeDur * 0.25, MOV.recibeAplasta, MOV.recibeGiro, -MOV.recibeEmpuje], [MOV.recibeDur, 0, 0, 0]];

// ---------- Caminata entre oleadas ----------
// Llega la oleada del jefe: presentación "VS" (como Legend of Mushroom) y recién después empieza la pelea (y su reloj)
{
  const clave = o.etapa + "-" + (o.ola || 1);
  if (an.claveOla !== clave) { if (an.claveOla !== undefined && o.jefe) an.vs = 0; an.claveOla = clave; }
  if (an.vs === undefined) an.vs = 99;
  an.vs += dt;
  if (an.vs < MOV.vsDur) j.descansando = Math.max(j.descansando, 0.05); // la pelea espera
}
const enPelea = j.descansando <= 0;
if (enPelea && an.enPeleaAntes === false) { an.entrada = 0; an.posX = an.grupoX = 540 + MOV.entradaDist; } // empieza la oleada nueva: el monstruo entra caminando
an.enPeleaAntes = enPelea;
// Los bichos caminan hacia la abeja (pedido de Agustin 17-dic): los de cuerpo a cuerpo hasta pegarle al lado; los que tiran
// (polvo, gas, fuego) se quedan lejos (en MOV.lejosBicho, adentro del alcance de la abeja). Mientras caminan no pegan.
// Los menores no salen juntos (pedido de Macarena): 3, después 3 y al final 2 (Agustin 18-dic: más bichos; antes 2 y 3). Igual que TANDAS de core.js
const TANDAS = [3, 3, 2], EN_TANDAS = TANDAS.reduce(function (a, b) { return a + b; }, 0);
// Fila fija de cada bicho de la tanda: el 1.º en la del medio, el 2.º atrás y el 3.º adelante, y no se mueve de ahí aunque mueran los otros
const iniTanda = (function () {
  const f0 = j.frente();
  if (o.jefe || o.monstruos !== EN_TANDAS) return f0;
  let ini = 0;
  for (let k = 0; k < TANDAS.length; k++) { if (f0 < ini + TANDAS[k]) return ini; ini += TANDAS[k]; }
  return f0;
})();
const filaDe = function (n) { return MOV.filas[Math.max(0, n - iniTanda) % MOV.filas.length]; }; // n = número del bicho en la oleada
const A_DISTANCIA = { m06: 1, m07: 1, m09: 1, m11: 1, m12: 1, m13: 1, m14: 1, m15: 1, m18: 1, m20: 1, j08: 1, j09: 1 };
const lugarBicho = (function () {
  const b = j.bicho(j.frente()), nm = (b.jefe ? "j" : "m") + String(b.numero).padStart(2, "0");
  if (b.jefe) return A_DISTANCIA[nm] ? MOV.lejosJefe : MOV.cercaJefe;
  const dx = filaDe(j.frente())[3];
  return A_DISTANCIA[nm] ? MOV.lejosBicho + Math.min(0, dx) : MOV.cercaBicho + dx; // los de lejos nunca pasan el límite
})();
if (an.posX === undefined) { an.posX = an.grupoX = 540 + MOV.entradaDist; an.entrada = 0; }
if (an.grupoX === undefined) an.grupoX = an.posX;
if (enPelea) an.grupoX -= MOV.caminaBicho * dt; // la tanda entra caminando junta; cada uno se frena en su lugar // al abrir el juego los bichos entran caminando desde la derecha (pedido de Agustin)
// Si muere el de cuerpo a cuerpo y pasa adelante uno de lejos, ese se queda atrás, en su lugar (no camina hasta la abeja).
if (an.posX < lugarBicho && an.muerte >= MOV.muerteDur) an.posX = lugarBicho;
const caminando = enPelea && an.posX > lugarBicho + 0.5;
j.monstruoCaminando = caminando;
if (caminando) {
  an.posX = Math.max(lugarBicho, an.posX - MOV.caminaBicho * dt);
  // mientras camina no pega (core.js: j.monstruoCaminando) y llega listo para pegar enseguida
  if (an.posX > (o.jefe ? MOV.alcanceJefe : MOV.alcanceAbeja)) j._timerAbeja = 0;         // todavía fuera del alcance del ataque básico de la abeja
}
an.camina += ((enPelea ? 0 : 1) - an.camina) * Math.min(1, dt * 8); // 0 = peleando, 1 = caminando (pasa suave)
const w = an.camina, paso = estado.tiempo * MOV.pasoVel;
const pasito = Math.abs(Math.sin(paso)); // 0 = pie en el piso, 1 = arriba
// El fondo se mueve hacia la izquierda. Cada grupo (Normal 1-1 a 1-10 = fondo 1, 2-1 a 2-10 = fondo 2…) tiene su fondo (fondo_mapa_01..10, temático de su jefe) que ya empalma
// solo: 2 copias seguidas y se corren en loop. Si falta, el de antes: dibujo normal + espejado al lado.
const ANCHO_FONDO = [1264, 1264, 1264, 1264, 1264, 1264, 1264, 1264, 1264, 1264]; // ancho de cada fondo_mapa_NN
{
  const fondos = todos("SprFondo");
  const mapa = (j.oleada && j.oleada.grupo) || 1, nombre = "f" + String(mapa).padStart(2, "0");
  estado.fondoX = (estado.fondoX || 0) + MOV.fondoVel * w * dt;
  fondos.forEach(function (fo, i) {
    if (i > 1) return;
    if (fo.__anim !== nombre) {
      fo.__anim = nombre;
      fo.setAnimationName(nombre);
      if (fo.getAnimationName && fo.getAnimationName() !== nombre) fo.setAnimationName("normal");
    }
    const propio = !fo.getAnimationName || fo.getAnimationName() !== "normal";
    const ancho = propio ? ANCHO_FONDO[mapa - 1] : 720, x0 = -(estado.fondoX % (propio ? ancho : 1440));
    let x = x0 + ancho * i;
    if (!propio && i === 0 && x <= -720) x += 1440;
    fo.setX(x); fo.setY(0);
    if (fo.flipX) fo.flipX(!propio && i === 1);
  });
}
// Rayas de velocidad y nubecitas de polvo en los pies
an.rayas.forEach(function (r) { r.x -= r.vel * dt; });
an.rayas = an.rayas.filter(function (r) { return r.x + r.largo > 0; });
if (w > 0.3) while (an.rayas.length < MOV.rayas) an.rayas.push({ x: 720 + Math.random() * 300, y: 300 + BAJA + Math.random() * 280, largo: 60 + Math.random() * 120, vel: 900 + Math.random() * 600 });
an.rayas.forEach(function (r) { R(r.x, r.y, r.x + r.largo, r.y + 3, "255;255;255", 150 * w); });
an.polvoT += dt;
if (w > 0.5 && an.polvoT > MOV.polvo) { an.polvoT = 0; an.polvos.push({ x: 175, y: 450 + BAJA, edad: 0 }); }
an.polvos.forEach(function (p) { p.edad += dt; p.x -= (MOV.fondoVel * 0.6) * dt; p.y -= 25 * dt; });
an.polvos = an.polvos.filter(function (p) { return p.edad < 0.45; });
an.polvos.forEach(function (p) { const k = p.edad / 0.45; C(p.x, p.y, 6 + 12 * k, "235;225;200", 170 * (1 - k)); });

// Compañeros equipados: vuelan alrededor de la abeja con su dibujo (pedido de Macarena, como en Legend of Mushroom)
const LUGAR = [[80, 452], [92, 362], [296, 456], [300, 366], [30, 408]].map(function (l) { return [l[0], l[1] + BAJA]; }); // dónde apoya los pies cada lugar (1 a 5)
{
  const sprs = U.todos(runtimeScene, "SprCompPelea");
  const abiertos = j.lugaresAbiertos("companeros");
  const t = estado.tiempo;
  let n = 0;
  g.equipados.companeros.forEach(function (k, i) {
    if (k < 0 || i >= abiertos) return;
    const c = LUGAR[i % LUGAR.length], lado = 84;
    const sube = Math.sin(t * MOV.compVel + i * 1.3) * MOV.compFlota  // flotan suave, cada uno a su ritmo
      + w * Math.abs(Math.sin(paso + i * 0.9)) * MOV.pasoAlto * 0.8; // y saltan al caminar
    const salto = curva(an.saltos[i], MOV.compSaltoDur) * MOV.compSalto; // saltito hacia adelante al disparar
    const spr = sprs[n++];
    if (spr) {
      const nombre = "c" + String(k + 1).padStart(2, "0");
      if (spr.__anim !== nombre) { spr.__anim = nombre; spr.setAnimationName(nombre); }
      U.mostrar(spr, true); spr.setScale(lado / 224);
      spr.setX(c[0] - lado / 2 + salto); spr.setY(c[1] - lado - sube - salto * 0.5);
      if (spr.setAngle) spr.setAngle(w * (MOV.giroCamina * 0.6 + Math.sin(paso + i) * 3));
    } else R(c[0] - 22 + salto, c[1] - 44 - sube, c[0] + 22 + salto, c[1] - sube, U.COLORES_GACHA[A.BALANCE.companeros[k].rareza]);
  });
  for (; n < sprs.length; n++) U.mostrar(sprs[n], false);
}
// Abeja: el dibujo según nivel y clase. Respira, flota, hace impulso y se estira al disparar, se aplasta al recibir
// y camina entre oleadas. Todo gira alrededor de los pies (como un muñeco con resorte).
// La abeja base viene en piezas (alas, cuerpo, brazo, caras): aletea, levanta el brazo y cambia la cara.
const sprAlas = obj("SprAbejaAlas"), sprBrazo = obj("SprAbejaBrazo"), sprCara = obj("SprAbejaCara");
const piernas = [obj("SprAbejaPiernaAtras"), obj("SprAbejaPiernaAdelante")];
const PIES = [160, 318]; // punto de los pies en el dibujo de 320x320
// Evoluciones animadas por piezas como la base (hilo de arte, arte/animacion/pivotes.json): pivotes en px del dibujo de 320.
// La base usa los de MOV. Se van sumando de a una: si una skin no está acá (o faltan sus piezas) va como dibujo entero.
const PIVOTES = {
  aventurera: { hombro: [190, 213], mano: [236, 216], ala: [147, 195], caderaAtras: [144, 272], caderaAdelante: [189, 274] },
  mago: { hombro: [178, 215], mano: [233, 218], ala: [131, 201], caderaAtras: [141, 264], caderaAdelante: [188, 265] },
  espadachin: { hombro: [184, 194], mano: [249, 204], ala: [155, 171], caderaAtras: [145, 248], caderaAdelante: [203, 248] },
  arquero: { hombro: [174, 210], mano: [244, 209], ala: [157, 181], caderaAtras: [152, 243], caderaAdelante: [198, 244] },
  mago_luz_50: { hombro: [178, 221], mano: [237, 219], ala: [158, 193], caderaAtras: [143, 250], caderaAdelante: [183, 251] },
  mago_luz_70: { hombro: [173, 202], mano: [246, 197], ala: [155, 188], caderaAtras: [150, 226], caderaAdelante: [184, 229] },
  mago_luz_100: { hombro: [176, 153], mano: [243, 146], ala: [134, 162], caderaAtras: [134, 228], caderaAdelante: [180, 229] },
};
const pivotesDe = function (skin) {
  if (skin === "base") return { hombro: [MOV.hombroX, MOV.hombroY], mano: [MOV.manoPiezaX, MOV.manoPiezaY], ala: [MOV.alaX, MOV.alaY], caderaAtras: [MOV.caderaAtrasX, MOV.caderaY], caderaAdelante: [MOV.caderaAdelanteX, MOV.caderaY] };
  return PIVOTES[skin] || null;
};
// nombre de la animación de cada pieza: la base usa las de siempre; las demás, el nombre de la skin
const animPieza = function (skin, base) { return skin === "base" ? base : (base === "cuerpo" || base === "enojada" || base === "parpadeo" ? base + "_" + skin : skin); };
const tienePieza = function (spr, nombre) { if (!spr) return false; if (spr.__anim === nombre) return true; spr.setAnimationName(nombre); const ok = spr.getAnimationName() === nombre; if (ok) spr.__anim = nombre; return ok; };
if (sprAbeja) {
  const skin = j.skinAbeja();
  const PV = pivotesDe(skin), CU = cuadrosDe(skin);
  const enPiezas = !CU && !!PV && !!sprAlas && !!sprBrazo && tienePieza(sprAlas, animPieza(skin, "alas")) && tienePieza(sprBrazo, animPieza(skin, "brazo"));
  let anim = enPiezas ? animPieza(skin, "cuerpo") : skin, manoCuadro = null;
  if (CU) { // cuadro de la animación: golpe (si está disparando), caminar (entre oleadas) o quieto
    const tg = Math.floor(an.disparo * CUADROS_FPS), cuadro = Math.floor(estado.tiempo * CUADROS_FPS);
    let tipo, n;
    if (CU.golpe > 0 && tg >= 0 && tg < GOLPE_SEQ.length) { tipo = "golpe"; n = Math.min(CU.golpe - 1, GOLPE_SEQ[tg]); }
    else if (CU.caminar > 0 && w > 0.3) { tipo = "caminar"; n = cuadro % CU.caminar; }
    else { tipo = "quieto"; n = cuadro % CU.quieto; }
    anim = sprAbeja.__skin = U.ponerCuadro(runtimeScene, sprAbeja, skin, tipo, n);
    manoCuadro = MANOS[skin] && MANOS[skin][tipo] && MANOS[skin][tipo][n] || null;
  }
  if (sprAbeja.__skin !== anim) {
    sprAbeja.__skin = anim;
    // si todavía no está el dibujo de esa evolución, se usa la anterior que haya (mismo camino, después los viejos)
    const probar = enPiezas ? [anim, skin] : j.skinsAlternativas();
    for (let k = 0; k < probar.length; k++) {
      sprAbeja.setAnimationName(probar[k]);
      if (sprAbeja.getAnimationName() === probar[k]) break;
    }
  }
  // con cuadros el dibujo ya trae el movimiento: sin impulso, respiración ni flote por código (sí se aplasta al recibir)
  const pd = CU ? [0, 0, 0, 0] : pose(an.disparo, CLAVES_DISPARO), pr = pose(an.ataque, CLAVES_RECIBE);
  const respira = CU ? 0 : Math.sin(estado.tiempo * MOV.respiraVel) * (1 - w);
  const aplasta = pd[0] + pr[0] + (CU ? 0 : w * MOV.pasoAplasta * (1 - pasito)) - MOV.respiraTam * respira; // + aplasta, - estira
  const sx = 0.5 * TAM_ABEJA * (1 + aplasta), sy = 0.5 * TAM_ABEJA * (1 - aplasta);
  const giro = pd[1] + pr[1] + (CU ? 0 : w * (MOV.giroCamina + Math.sin(paso) * 3));
  const flota = CU ? 0 : (Math.sin(estado.tiempo * MOV.flotaVel) + 1) / 2 * MOV.flotaAlto * (1 - w);
  const fx = 190 + pd[2] + pr[2], fy = PIE - flota - (CU ? 0 : w * pasito * MOV.pasoAlto); // dónde están los pies en la pantalla
  const g0 = giro * Math.PI / 180;
  const rot = function (vx, vy, a) { return [vx * Math.cos(a) - vy * Math.sin(a), vx * Math.sin(a) + vy * Math.cos(a)]; };
  // dónde cae en la pantalla un punto (px, py) del dibujo
  const punto = function (px, py) { const v = rot((px - PIES[0]) * sx, (py - PIES[1]) * sy, g0); return [fx + v[0], fy + v[1]]; };
  // pone una pieza (dibujo de 320x320) con el giro de la abeja + "ang" grados propios alrededor del punto (px, py)
  const ponerPieza = function (spr, ang, px, py, lado) { // lado: tamaño real del dibujo (320 salvo los cuadros de 224)
    const P = punto(px, py), v = rot((160 - px) * sx, (160 - py) * sy, g0 + ang * Math.PI / 180), k = 320 / (lado || 320);
    spr.setScaleX(sx * k); spr.setScaleY(sy * k); spr.setX(P[0] + v[0] - 160 * sx); spr.setY(P[1] + v[1] - 160 * sy);
    if (spr.setAngle) spr.setAngle(giro + ang);
  };
  ponerPieza(sprAbeja, 0, 160, 160, CU ? CUADROS_LADO : 320);
  const op = an.ataque < MOV.recibeDur * 0.7 && an.ataque > 0.04 ? MOV.parpadeoAbeja : 255; // parpadeaba cuando la golpeaban (ahora 255: sin efecto)
  if (sprAbeja.setOpacity) sprAbeja.setOpacity(op);
  U.mostrar(sprAlas, enPiezas); U.mostrar(sprBrazo, enPiezas);
  piernas.forEach(function (p) { U.mostrar(p, enPiezas); });
  // Cara: enojada al disparar y parpadeo (al recibir no hace gesto, pedido de Macarena) (solo la abeja base; si falta el dibujo, queda la de siempre)
  let cara = an.cara.tipo && an.cara.edad < MOV.caraEnojada ? an.cara.tipo : "";
  // parpadeo: cuando no tiene otra cara, cada tanto cierra los ojos
  an.parpadeo = (an.parpadeo === undefined ? MOV.parpadeoCada : an.parpadeo) - dt;
  if (an.parpadeo < 0) { if (!cara) cara = "parpadeo"; if (an.parpadeo < -MOV.parpadeoDur) an.parpadeo = MOV.parpadeoCada * (0.6 + Math.random() * 0.8); }
  if (sprCara) {
    U.mostrar(sprCara, enPiezas && !!cara);
    const animCara = cara ? animPieza(skin, cara) : "";
    if (enPiezas && cara && !tienePieza(sprCara, animCara)) U.mostrar(sprCara, false); // esa skin todavía no tiene esa cara
    else if (enPiezas && cara) {
      ponerPieza(sprCara, 0, 160, 160);
      if (sprCara.setOpacity) sprCara.setOpacity(op);
    }
  }
  let brazoAng = 0;
  if (enPiezas) {
    const brazo = brazoAng = curva(an.brazo, MOV.brazoDur) * MOV.brazoGiro; // en reposo 0: queda igual que el dibujo original
    const aleteo = (1 - Math.cos(estado.tiempo * MOV.aleteoVel * (1 + w * 0.5))) / 2 * MOV.aleteoGiro; // de 0 (su lugar) hacia arriba y vuelve (más rápido al caminar)
    ponerPieza(sprAlas, aleteo, PV.ala[0], PV.ala[1]);
    // piernas: quietas peleando; al caminar, una va para adelante mientras la otra va para atrás
    const zancada = Math.sin(paso) * MOV.piernaGiro * w;
    const conPiernas = piernas.map(function (p, i) { return tienePieza(p, animPieza(skin, "pierna")); });
    piernas.forEach(function (p, i) { U.mostrar(p, conPiernas[i]); });
    if (conPiernas[0]) ponerPieza(piernas[0], -zancada, PV.caderaAtras[0], PV.caderaAtras[1]);
    if (conPiernas[1]) ponerPieza(piernas[1], zancada, PV.caderaAdelante[0], PV.caderaAdelante[1]);
    ponerPieza(sprBrazo, brazo, PV.hombro[0], PV.hombro[1]);
    [sprAlas, sprBrazo].concat(piernas).forEach(function (p) { if (p && p.setOpacity) p.setOpacity(op); });
    // la mano gira con el brazo: de ahí sale el disparo
    const H = punto(PV.hombro[0], PV.hombro[1]), v = rot((PV.mano[0] - PV.hombro[0]) * sx, (PV.mano[1] - PV.hombro[1]) * sy, g0 + brazo * Math.PI / 180);
    an.mano = [H[0] + v[0], H[1] + v[1]];
  } else if (CU) { const a0 = manoCuadro || ANCLAJES[skin] || ANCLAJES.base; an.mano = punto(a0[0], a0[1]); } // cuadros: el puño de ese cuadro (o el anclaje del arma de esa skin)
  else an.mano = punto(MOV.manoX, MOV.manoY); // de acá sale el disparo
  // Equipo puesto (hilo de arte): SOLO el arma en el puño, con los anclajes de cada skin (Macarena: ni casco ni antifaz
  // en el personaje). En piezas, el arma gira con el brazo.
  {
    const real = sprAbeja.getAnimationName ? sprAbeja.getAnimationName() : anim, clave = CU ? skin : real === "cuerpo" ? "base" : real.replace(/^cuerpo_/, "");
    const ac = ANCLAJES[clave] || ANCLAJES[(clave.match(/^(mago|arquero|espadachin)/) || ["base"])[0]] || ANCLAJES.base;
    const espacioDe = function (n) { return A.BALANCE.equipo.findIndex(function (e) { return sinTilde(e.nombre) === n; }); };
    const ponerSobreAbeja = function (k, it, ax, ay, tam, frac, ang, pv) {
      const o = equipos[k], nm = it ? animEquipo(it) : null;
      if (!o) return;
      if (!nm) return U.mostrar(o, false);
      if (o.__anim !== nm) { o.__anim = nm; o.setAnimationName(nm); }
      U.mostrar(o, true);
      const a = g0 + ang * Math.PI / 180, P = punto(pv[0], pv[1]);
      const va = rot((ax - pv[0]) * sx, (ay - pv[1]) * sy, a), vc = rot((0.5 - frac[0]) * tam * sx, (0.5 - frac[1]) * tam * sy, a);
      const ex = tam / 128 * sx, ey = tam / 128 * sy;
      o.setScaleX(ex); o.setScaleY(ey); o.setX(P[0] + va[0] + vc[0] - 64 * ex); o.setY(P[1] + va[1] + vc[1] - 64 * ey);
      if (o.setAngle) o.setAngle(giro + ang);
      if (o.setOpacity) o.setOpacity(op);
    };
    const agarra = manoCuadro || (enPiezas && skin !== "base" ? PV.mano : [ac[0], ac[1]]); // skins en piezas: el arma va en la mano de sus pivotes (gira con el brazo)
    ponerSobreAbeja(13, g.equipo[espacioDe("arma")], agarra[0], agarra[1], ac[2], AGARRE, enPiezas ? brazoAng : 0, enPiezas ? PV.hombro : PIES);
    ponerSobreAbeja(14, null); // antifaz: sacado del personaje (Macarena 15-dic: en el personaje solo se ve el arma); anclajes en ac[3..5] por si vuelve
  }
} else {
  R(110, 290 + BAJA, 270, 450 + BAJA, "255;209;26");
  R(150, 290 + BAJA, 175, 450 + BAJA, "0;0;0"); R(205, 290 + BAJA, 230, 450 + BAJA, "0;0;0");
}
// Abeja Espejo: el clon (copia brillante de la abeja, atrás y un poco arriba) flota y dispara mientras dura
{
  const sprClon = obj("SprClon"), resta = j.clon ? j.clon.resta : 0;
  if (an.clonDisparo === undefined) an.clonDisparo = 9;
  an.clonDisparo += dt;
  const ver = !!sprClon && resta > 0;
  U.mostrar(sprClon, ver);
  if (ver) {
    const skin = j.skinAbeja(), probar = skin === "base" ? ["base"] : j.skinsAlternativas();
    if (sprClon.__skin !== skin) { sprClon.__skin = skin; for (let k = 0; k < probar.length; k++) { sprClon.setAnimationName(probar[k]); if (sprClon.getAnimationName() === probar[k]) break; } }
    const aparece = Math.min(1, (10 - resta) / 0.3, resta / 0.4), pd = pose(an.clonDisparo, CLAVES_DISPARO);
    const e = 0.42 * TAM_ABEJA * (0.6 + 0.4 * aparece), sx = e * (1 + pd[0]), sy = e * (1 - pd[0]);
    const pies = [MOV.clonX + pd[2], PIE]; // ADELANTE de la abeja, parado en el piso: es lo primero a lo que le pegan los bichos (pedido de Macarena)
    sprClon.setScaleX(sx); sprClon.setScaleY(sy); sprClon.setX(pies[0] - 160 * sx); sprClon.setY(pies[1] - 318 * sy);
    if (sprClon.setAngle) sprClon.setAngle(pd[1]);
    if (sprClon.setOpacity) sprClon.setOpacity(170 * aparece);
    U.ponerColor(sprClon, "170;225;255"); // tinte celeste de reflejo
    an.manoClon = [pies[0] + (MOV.manoX - 160) * sx, pies[1] + (MOV.manoY - 318) * sy];
    C(pies[0], pies[1] - 75, 85 + 6 * Math.sin(estado.tiempo * 5), "200;240;255", 60 * aparece); // brillo detrás
    an.clonPies = pies; an.clonAparece = aparece;
    if (Math.random() < dt * 10) an.estallidos.push({ x: pies[0] + (Math.random() - 0.5) * 90, y: pies[1] - Math.random() * 150, edad: 0.2, tam: 8, c: "220;245;255", c2: "255;255;255" }); // chispitas
  }
}
// Barras de vida estilo Legend of Mushroom (pedido de Macarena): borde oscuro redondeado, fondo negro, relleno de color
// con un brillito arriba, y una franja dorada del daño recién recibido que se queda un ratito y después se vacía detrás.
// Van en DibujoArriba (encima de los dibujos) y flotan sobre la cabeza de cada uno.
const BARRA = {
  borde: "45;26;14", fondo: "22;14;12", dorado: "255;196;45",
  verde: "88;206;58", verdeClaro: "170;240;120", rojo: "222;48;48", rojoClaro: "255;135;120", celeste: "110;200;255", celesteClaro: "200;240;255",
  espera: 0.3, vaciaMin: 0.6, vaciaVel: 4, // la franja dorada espera espera s y después baja (rápido si falta mucho, como mínimo vaciaMin por s)
};
const redondo = function (x1, y1, x2, y2, r, color, op) {
  if (!pintorArriba || x2 - x1 <= 0.5) return;
  r = Math.min(r, (x2 - x1) / 2, (y2 - y1) / 2);
  if (pintorArriba.drawRoundedRectangle) { pintorArriba.setFillColor(color); pintorArriba.setFillOpacity(op === undefined ? 255 : op); pintorArriba.drawRoundedRectangle(x1, y1, x2, y2, r); }
  else U.rect(pintorArriba, x1, y1, x2, y2, color, op);
};
// Daño que ya hizo la lógica pero todavía no llegó en pantalla (tiro volando, habilidad en camino): la barra del bicho
// de adelante baja recién cuando llega el golpe (Agustin 19-dic: antes bajaba antes de que el tiro lo toque)
const danoEnCamino = function () {
  let d = 0;
  const suma = function (gp) { if (gp && !gp.atras && !gp.mata && gp._frente === j.frente()) d += gp.dano || 0; };
  an.balas.forEach(function (b) { if (!b.llego) suma(b.gp); });
  (an.hab || []).forEach(function (h) { h.golpes.forEach(suma); });
  return d;
};
const barraVida = function (clave, cx, y, ancho, alto, frac, color, claro, op) {
  frac = Math.max(0, Math.min(1, frac || 0));
  an.barras = an.barras || {};
  let b = an.barras[clave];
  if (!b || frac > b.lento + 1e-6) b = an.barras[clave] = { lento: frac, antes: frac, espera: 0 }; // se curó o es otro bicho: sin franja
  if (frac < b.antes - 1e-6 && b.lento <= b.antes + 1e-6) b.espera = BARRA.espera; // golpe con la franja al día: espera un ratito y después baja (si ya bajaba, sigue bajando)
  b.antes = frac; b.visto = estado.tiempo;
  if (b.espera > 0) b.espera -= dt;
  else b.lento = Math.max(frac, b.lento - Math.max(BARRA.vaciaMin, (b.lento - frac) * BARRA.vaciaVel) * dt);
  const x1 = cx - ancho / 2, x2 = cx + ancho / 2, y2 = y + alto, g = 2.5, r = alto / 2;
  redondo(x1 - g, y - g, x2 + g, y2 + g, r + g, BARRA.borde, op);                 // borde
  redondo(x1, y, x2, y2, r, BARRA.fondo, op);                                     // fondo negro
  if (b.lento > frac) redondo(x1, y, x1 + ancho * b.lento, y2, r, BARRA.dorado, op); // daño reciente
  if (frac > 0) {
    redondo(x1, y, x1 + ancho * frac, y2, r, color, op);                           // vida
    redondo(x1 + 2, y + 2, x1 + Math.max(4, ancho * frac - 2), y + alto * 0.42, alto * 0.2, claro, op === undefined ? 150 : op * 0.6); // brillito
  }
};
{ // vida de la abeja: barra verde sobre la cabeza (sin números, como LoM)
  const yb = PIE - 182 * TAM_ABEJA;
  barraVida("abeja", 190, yb, 112, 15, j.abejaHp / s.hp, BARRA.verde, BARRA.verdeClaro);
  if (j.escudo && j.escudo.hp > 0) redondo(190 - 56, yb - 9, 190 - 56 + 112 * Math.min(1, j.escudo.hp / s.hp), yb - 3, 3, BARRA.celeste); // escudo (franja celeste arriba de la vida)
}
U.mostrar(obj("TxtAbeja"), false);
// Monstruo: entra caminando, salta mientras espera, se sacude y se va para atrás al recibir, muere con chispas y aparece el siguiente
const sprMonstruo = obj("SprMonstruo");
const nombreBicho = function (b) { return (b.jefe ? "j" : "m") + String(b.numero).padStart(2, "0"); };
const frenteNombre = nombreBicho(j.bicho(j.frente()));
an.frenteNombre = frenteNombre;
// Animación por CUADROS de bichos y jefes (grillas de Gemini, pedido de Agustin 16-dic): <bicho>_caminar_0..7 y _golpe_0..7,
// alineados al dibujo quieto. Quieto = golpe_0; camina al entrar o al dar el pasito; pega cuando ataca.
// Los que vuelan aletean siempre (su "caminar" es volar en el lugar). Solo quedan cargados los de la zona (U.cuadrosBichos).
// Los cuadros tienen un lienzo BICHO_MARGEN veces más grande que el dibujo quieto (364 / 520 px), con el bicho centrado y los
// pies abajo, para que el golpe estirado no se corte: ladoCuadro() dice cuánto sobra a cada lado (en px del dibujo quieto).
const BICHO_FPS = 14, BICHO_MARGEN = 1.3, VUELAN = { m01: 1, m06: 1, m09: 1, m13: 1, m14: 1, m20: 1, j09: 1 };
const ladoCuadro = function (nombre) { return Math.round((nombre[0] === "j" ? 400 : 280) * BICHO_MARGEN); };
const zonaBichos = (function () { const n = j.bicho().numero, nn = String(n).padStart(2, "0"); return ["m" + nn, "m" + (n + 10), "j" + nn]; })(); // la pareja de bichos y el jefe
const listosBichos = U.cuadrosBichos(runtimeScene, zonaBichos);
// pone en spr el cuadro que toca; devuelve false si el bicho no tiene cuadros (queda su dibujo quieto)
const cuadroBicho = function (spr, nombre, ataque, camina, fase) {
  const cu = listosBichos[nombre];
  spr.__bicho = nombre;
  if (!cu) return false;
  let tipo = "golpe", n = 0;
  const tg = Math.floor(ataque * BICHO_FPS), ciclo = Math.floor(estado.tiempo * BICHO_FPS + (fase || 0));
  if (cu.golpe && ataque >= 0 && tg < cu.golpe) n = tg;
  else if (cu.caminar && (camina || VUELAN[nombre])) { tipo = "caminar"; n = ciclo % cu.caminar; }
  spr.__anim = null; // la próxima vez que no tenga cuadros vuelve a poner su dibujo
  U.ponerDibujo(runtimeScene, spr, U.nombreCuadroBicho(nombre, tipo, n), "v" + ladoCuadro(nombre));
  return true;
};
// Los menores no salen juntos (pedido de Macarena): 3, después 3 y al final 2 (Agustin 18-dic: más bichos; antes 2 y 3). Igual que TANDAS de core.js
const frente = j.frente();
let finTanda = 0;
for (let k = 0; k < TANDAS.length && finTanda <= frente; k++) finTanda += TANDAS[k];
if (!o.jefe && o.monstruos === EN_TANDAS && frente > 0 && frente === finTanda - (TANDAS.find(function (n, k) { return TANDAS.slice(0, k + 1).reduce(function (a, b) { return a + b; }, 0) === finTanda; }) || 0) && an.frenteAntes === frente - 1) { an.entrada = 0; an.posX = an.grupoX = 540 + MOV.entradaDist; } // entra la tanda siguiente caminando
else if (an.frenteAntes === frente - 1 && an.xCola && an.xCola[1] !== undefined) an.posX = an.xCola[1]; // el nuevo de adelante sigue desde donde estaba (no salta)
an.frenteAntes = frente;
// Los que esperan su turno en la tanda: atrás del primero, un poco más chicos, saltando
{
  const cola = U.todos(runtimeScene, "SprMonstruoCola");
  const quedan = enPelea && !o.jefe ? Math.max(0, Math.min(j.monstruosRestantes, o.monstruos === EN_TANDAS ? finTanda - frente : j.monstruosRestantes) - 1) : 0;
  // Cuando muere el de adelante, los otros NO desaparecen (pedido de Macarena): mientras se ve la muerte, el nuevo primero
  // lo dibuja la cola en su lugar, y todos dan un pasito adelante (an.paso) hasta su lugar nuevo.
  const muere = an.muerte < MOV.muerteDur, desliza = 1 - suave((an.paso === undefined ? 9 : an.paso) / MOV.pasoDur);
  const extra = muere && enPelea && an.vienePaso ? 1 : 0;
  an.quedanAntes = quedan;
  an.xCola = []; an.yCola = []; // dónde está cada uno de los de atrás (para sus números de daño y restos)
  cola.forEach(function (spr, i) {
    const k = i + 1 - extra; // lugar en la tanda (0 = el de adelante)
    const ver = i < quedan + extra;
    U.mostrar(spr, ver);
    if (!ver) return;
    const nombre = nombreBicho(j.bicho(frente + k)); // los de la tanda se turnan: bicho de cerca y de lejos
    const enCuadros = cuadroBicho(spr, nombre, an.ataque - 0.06 * (k + 1), enPelea && an.grupoX + MOV.entraSeparados * (frente + k - iniTanda) > (A_DISTANCIA[nombre] ? MOV.lejosBicho + Math.min(0, filaDe(frente + k)[3]) : MOV.cercaBicho + filaDe(frente + k)[3]), (k + 1) * 3);
    if (!enCuadros && spr.__anim !== nombre) { spr.__anim = nombre; spr.setAnimationName(nombre); }
    // ya no esperan: pegan junto con el de adelante (embisten un poquito después, cada uno a su ritmo)
    const embiste = curva(an.ataque - 0.06 * (k + 1), MOV.ataqueDur) * MOV.ataqueDist;
    const lugar = k, tamK = 1;
    // cada uno en su fila (fija) y en su lugar: los de cuerpo a cuerpo al lado de la abeja, los que tiran desde lejos se quedan lejos
    const fila = filaDe(frente + k), dy = fila[0], tamF = fila[1];
    const meta = A_DISTANCIA[nombre] ? MOV.lejosBicho + Math.min(0, fila[3]) : MOV.cercaBicho + fila[3]; // los de lejos nunca pasan el límite
    const base = Math.max(meta, an.grupoX + MOV.entraSeparados * (frente + k - iniTanda)) - MOV.colaPaso * lugar;
    if (spr.setZOrder) spr.setZOrder(fila[2]); // la fila de adelante tapa a la de atrás
    const gk = (estado.tiempo || 0) - ((an.golpeCola && an.golpeCola[k] !== undefined) ? an.golpeCola[k] : -9), golpeK = gk >= 0 && gk < MOV.golpeDur ? 1 - gk / MOV.golpeDur : 0; // le pegó un golpe de área
    const t = 140 * TAM_BICHO * tamK * tamF, cx = base + MOV.colaPaso * lugar - embiste + (k > 0 ? Math.sin(gk * 70) * MOV.sacudon * golpeK : 0);
    if (k > 0) { an.xCola[k] = base + MOV.colaPaso * k; an.yCola[k] = dy; an.cabezaCola = an.cabezaCola || []; an.cabezaCola[k] = PIE + dy - t - MOV.colaAlto * k - 22; } // su barra de vida (ahí salen sus números)
    const salto = Math.abs(Math.sin(estado.tiempo * MOV.saltoVel + (k + 1) * 1.7)) * MOV.saltoMonstruo * 0.4;
    const sobra = enCuadros ? (ladoCuadro(nombre) - 280) * t / 280 : 0; // el lienzo de los cuadros es más grande
    spr.setScale(t / 280); spr.setX(cx - t / 2 - sobra / 2); spr.setY(PIE + dy - t - MOV.colaAlto * lugar - salto - sobra);
    if (spr.setOpacity) spr.setOpacity(k > 0 && golpeK > 0.5 ? MOV.parpadeo : k === 0 ? 255 : 230);
    // su barra de vida (llena hasta que le pegue algo en área)
    const vida = k === 0 ? Math.min(o.hp, j.monstruoHp + danoEnCamino()) / o.hp : (j.hpAtras && j.hpAtras[k - 1] !== undefined ? j.hpAtras[k - 1] / o.hp : 1);
    barraVida(k === 0 ? "frente" + frente : "cola" + (k - 1) + "-" + frente, cx, PIE + dy - t - MOV.colaAlto * lugar - 22, k === 0 ? 96 : 78, k === 0 ? 13 : 12, vida, BARRA.rojo, BARRA.rojoClaro);
  });
}
const muriendo = an.muerte < MOV.muerteDur, apareciendo = !muriendo && !an.vienePaso && an.muerte < MOV.muerteDur + MOV.apareceDur;
U.mostrar(sprMonstruo, enPelea || muriendo);
if (enPelea || muriendo) {
  // su fila fija (mientras muere, la del que murió)
  const filaF = o.jefe ? MOV.filas[0] : muriendo && an.filaMuerto ? an.filaMuerto : filaDe(frente);
  if (!muriendo) an.filaFrente = filaF;
  an.dyFrente = filaF[0];
  if (sprMonstruo && sprMonstruo.setZOrder) sprMonstruo.setZOrder(filaF[2]);
  const t = (o.jefe ? 200 : 140) * TAM_BICHO * filaF[1], cx = an.posX;
  // qué bicho se ve: los menores van rotando (monstruo_01..20, dos por zona, 280 px) y cada jefe es distinto (jefe_01..10, 400 px).
  // Mientras muere se sigue viendo el que murió. Si falta el dibujo, el slime de antes.
  const nombre = muriendo && an.muertoNombre ? an.muertoNombre : frenteNombre;
  let lienzo = 280, conCuadrosBicho = false;
  if (sprMonstruo) {
    const camina = caminando || (!muriendo && an.vienePaso && an.paso < MOV.pasoDur);
    conCuadrosBicho = cuadroBicho(sprMonstruo, nombre, muriendo ? 9 : an.ataque, camina && !muriendo, 0);
    if (conCuadrosBicho) lienzo = nombre[0] === "j" ? 400 : 280;
    else if (sprMonstruo.__anim !== nombre) {
      sprMonstruo.__anim = nombre;
      sprMonstruo.setAnimationName(nombre);
      if (sprMonstruo.getAnimationName && sprMonstruo.getAnimationName() !== nombre) sprMonstruo.setAnimationName("monstruo");
    }
    if (!conCuadrosBicho && sprMonstruo.getAnimationName && sprMonstruo.getAnimationName()[0] === "j") lienzo = 400;
  }
  const conDibujoPropio = conCuadrosBicho || (!!sprMonstruo && sprMonstruo.getAnimationName && sprMonstruo.getAnimationName() !== "monstruo");
  let esc = t / lienzo, x = cx - t / 2, y = PIE + filaF[0] - t, op = 255, sx = 1, sy = 1, ang = 0;
  const golpe = curva(an.golpe, MOV.golpeDur), empuje = curva(an.impacto, MOV.impactoDur * 0.8);
  x += Math.sin(an.golpe * 70) * MOV.sacudon * golpe;                       // sacudón
  sx = 1 + MOV.aplastar * golpe; sy = 1 - MOV.aplastar * golpe;               // se aplasta un poco
  x += empuje * MOV.empujeMonstruo; ang = empuje * MOV.giroMonstruo;           // el tiro de la abeja lo tira para atrás
  x -= curva(an.ataque, MOV.ataqueDur) * MOV.ataqueDist;                      // embiste a la abeja
  let pasito = 0;
  if (!muriendo && an.vienePaso) { // el que estaba al lado pasa adelante: un pasito desde su lugar, creciendo a tamaño normal
    pasito = 0; // ya está en su fila y en su lugar: no da el pasito al medio (Agustin 19-dic)
  }
  if (!conCuadrosBicho || !caminando) y -= Math.abs(Math.sin(estado.tiempo * (caminando ? MOV.saltoVel * 3 : MOV.saltoVel))) * MOV.saltoMonstruo * (caminando ? 2 : 1); // saltito (con cuadros, caminando ya se mueve)
  if (muriendo) { const p = an.muerte / MOV.muerteDur; sx = sy = 1 - 0.6 * p; y -= 40 * p; op = 255 * (1 - p); }
  if (apareciendo) { const p = (an.muerte - MOV.muerteDur) / MOV.apareceDur; sx = sy = 0.4 + 0.6 * p + 0.15 * Math.sin(Math.PI * p); }
  if (sprMonstruo) {
    sprMonstruo.setScaleX(esc * sx); sprMonstruo.setScaleY(esc * sy);
    const sobra = conCuadrosBicho ? (ladoCuadro(nombre) - lienzo) * esc : 0; // el lienzo de los cuadros es más grande
    sprMonstruo.setX(x + t * (1 - sx) / 2 - sobra * sx / 2); sprMonstruo.setY(y + t * (1 - sy) - sobra * sy);
    if (sprMonstruo.setAngle) sprMonstruo.setAngle(ang);
    if (sprMonstruo.setOpacity) sprMonstruo.setOpacity(golpe > 0.5 && !muriendo ? MOV.parpadeo : op); // parpadea al recibir
    U.ponerColor(sprMonstruo, o.jefe && !conDibujoPropio ? "255;140;140" : "255;255;255"); // rojizo solo si el jefe no tiene dibujo
  } else R(cx - t / 2, 450 + BAJA - t, cx + t / 2, 450 + BAJA, o.jefe ? "140;13;26" : "128;51;153");
  if (enPelea && !muriendo) { // su barra de vida, sobre la cabeza (sigue al bicho cuando entra, no cuando salta)
    const xm = cx + MOV.colaPaso * pasito;
    an.cabezaBicho = { x: xm, y: PIE + filaF[0] - t - 24 }; // ahí salen sus números de daño
    barraVida("frente" + frente, xm, PIE + filaF[0] - t - 24, o.jefe ? 150 : 96, o.jefe ? 16 : 13, Math.min(o.hp, j.monstruoHp + danoEnCamino()) / o.hp, BARRA.rojo, BARRA.rojoClaro);
  }
}
// Proyectil del ataque básico (pedido de Macarena 15-dic): una versión chiquita del arma. Abeja y Abeja Aventurera tiran
// el arma que tengan puesta (aguijón), el Espadachín su espada; el Mago una esfera (luz: sol, oscuridad: luna) y el Arquero
// flechas (luz: flecha dorada, oscuridad: virote de ballesta). Sin arma: el aguijón o la espada dibujados. SprTiro ×12
// (proyectil + 2 copias transparentes de estela); si no está el objeto, queda la bola de energía de antes.
const sprTiros = runtimeScene.getObjects("SprTiro") || [];
let tiroUsado = 0;
const TIRO_CLASE = { mago: "esfera", mago_luz: "sol", mago_oscuridad: "luna", arquero: "flecha", arquero_luz: "flecha_dorada", arquero_oscuridad: "virote" };
const dibujoTiro = function () {
  const fam = j.familiaArma();
  if (TIRO_CLASE[fam]) return { anim: "efecto_" + TIRO_CLASE[fam], px: 256, ang: 0, lado: MOV.tiroEfecto };
  const esp = A.BALANCE.equipo.findIndex(function (e) { return sinTilde(e.nombre) === "arma"; });
  const nm = esp >= 0 && g.equipo[esp] ? animEquipo(g.equipo[esp]) : null;
  if (nm) return { anim: nm, px: 128, ang: 45, lado: MOV.tiroArma }; // los íconos apuntan en diagonal: girado 45° apunta al bicho
  return fam.indexOf("espadachin") === 0 ? { anim: "efecto_espada", px: 256, ang: 90, lado: MOV.tiroEfecto } : { anim: "efecto_aguijon", px: 256, ang: 0, lado: MOV.tiroEfecto };
};
const ponerTiro = function (d, x, y, lado, ang, color, op) {
  const o = sprTiros[tiroUsado++];
  if (!o) return;
  if (o.__anim !== d.anim) { o.__anim = d.anim; o.setAnimationName(d.anim); }
  U.mostrar(o, true);
  const e = lado / d.px; o.setScale(e); o.setX(x - d.px / 2 * e); o.setY(y - d.px / 2 * e);
  if (o.setAngle) o.setAngle(ang);
  if (o.setOpacity) o.setOpacity(op);
  U.ponerColor(o, color);
};
// Disparos: los de la abeja (su arma en chiquito, recta) y bolitas de miel de los compañeros (en arco)
an.balas.forEach(function (b) {
  if (b.edad < 0) return; // todavía está en el impulso
  const p = Math.min(1, b.edad / b.dur);
  if (b.lugar < 0) {
    const clon = b.lugar === -2;
    const m = clon ? (an.manoClon || [150, PIE - 114 * TAM_ABEJA]) : an.mano || [232, PIE - 65 * TAM_ABEJA], x1 = an.posX - 25, y1 = PIE + (an.dyFrente || 0) - 69 * TAM_BICHO, critico = b.gp.tipo === "critico";
    if (sprTiros.length) {
      const d = dibujoTiro(), lado = d.lado * (critico ? 1.35 : 1), color = clon ? "170;225;255" : critico ? "255;190;170" : "255;255;255";
      const ang = d.ang + Math.atan2(y1 - m[1], x1 - m[0]) * 180 / Math.PI;
      for (let k = 2; k >= 0; k--) { // estela: dos copias transparentes atrás y el proyectil adelante
        const q = Math.max(0, p - k * MOV.tiroEstela);
        if (k > 0 && q <= 0) continue;
        ponerTiro(d, m[0] + (x1 - m[0]) * q, m[1] + (y1 - m[1]) * q, lado * (1 - k * 0.12), ang, color, k === 0 ? 255 : 110 - k * 40);
      }
      return;
    }
    const color = clon ? "170;225;255" : critico ? MOV.tiroCritico : MOV.tiroColor, r = MOV.tiroTam * (critico ? 1.4 : 1);
    for (let k = 5; k >= 0; k--) { // estela de fuego: círculos más chicos y transparentes atrás
      const q = Math.max(0, p - k * 0.06), x = m[0] + (x1 - m[0]) * q, y = m[1] + (y1 - m[1]) * q;
      C(x, y, r * (1 - k * 0.13), k > 2 ? "255;120;30" : color, k === 0 ? 255 : 150 - k * 22);
    }
    const x = m[0] + (x1 - m[0]) * p, y = m[1] + (y1 - m[1]) * p;
    C(x, y, r + 4, "255;150;30", 110); // halo
    C(x, y, r, color);
    C(x, y, r * 0.45, "255;255;235"); // centro brillante
    return;
  }
  const c = LUGAR[b.lugar % LUGAR.length];
  const x0 = c[0] + 30, y0 = c[1] - 50, x1 = an.posX - 20, y1 = PIE + (an.dyFrente || 0) - 64 * TAM_BICHO;
  const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - Math.sin(Math.PI * p) * 40, r = MOV.balaTam;
  C(x, y, r, "120;70;20");
  C(x, y, r - 2, MOV.balaColor);
  C(x - r / 3, y - r / 3, r / 3, "255;250;220"); // brillito
});
for (let i = tiroUsado; i < sprTiros.length; i++) U.mostrar(sprTiros[i], false);
// Fogonazo en la mano de la abeja cuando suelta el tiro
{ const k = an.disparo - anticipoTiro(); if (k >= 0 && k < 0.1 && an.mano) CA(an.mano[0], an.mano[1], 18 * (1 - k / 0.1) + 5, "255;245;180", 210); }
// Impactos del tiro: destello que crece, chispas que salen disparadas y polvo
an.efectos.forEach(function (e) { e.edad += dt; });
an.efectos = an.efectos.filter(function (e) { return e.edad < MOV.impactoDur; });
an.efectos.forEach(function (e) {
  const k = e.edad / MOV.impactoDur, tam = MOV.impactoTam * (e.critico ? 1.4 : 1), apaga = 1 - k;
  CA(e.x, e.y, tam * (0.35 + 0.65 * Math.sqrt(k)), e.critico ? "255;120;60" : "255;230;120", 150 * apaga * apaga); // onda
  if (k < 0.35) CA(e.x, e.y, tam * 0.55 * (1 - k / 0.35), "255;255;240", 240);                              // destello blanco
  e.chispas.forEach(function (c) { // cada chispa es una rayita de 3 puntos
    const d = tam * (0.3 + 1.3 * Math.sqrt(k)) * c[2];
    for (let s = 0; s < 3; s++) CA(e.x + c[0] * (d - s * 7), e.y + c[1] * (d - s * 7), (4 - s) * apaga + 1, e.critico ? "255;90;50" : "255;210;60", 255 * apaga);
  });
  for (let s = 0; s < 3; s++) CA(e.x + 10 - s * 14, e.y + 26 - k * 30, 8 + 16 * k, "230;220;205", 140 * apaga); // polvo
});
// Dibujos sobre la pelea (arriba de los bichos): estrella, elipse, línea y rectángulo, con lo que tenga el pintor
const EST = function (x, y, puntas, r, ri, giro, color, op) {
  if (pintorArriba && pintorArriba.drawStar) { pintorArriba.setFillColor(color); pintorArriba.setFillOpacity(op === undefined ? 255 : op); pintorArriba.drawStar(x, y, puntas, r, ri, giro); }
  else CA(x, y, (r + ri) / 2, color, op);
};
const ELI = function (x, y, an_, al, color, op) {
  if (pintorArriba && pintorArriba.drawEllipse) { pintorArriba.setFillColor(color); pintorArriba.setFillOpacity(op === undefined ? 255 : op); pintorArriba.drawEllipse(x, y, an_, al); }
  else CA(x, y, Math.min(an_, al) / 2, color, op);
};
const ELIabajo = function (x, y, an_, al, color, op) { // en el piso, detrás de los bichos
  if (pintor && pintor.drawEllipse) { pintor.setFillColor(color); pintor.setFillOpacity(op === undefined ? 255 : op); pintor.drawEllipse(x, y, an_, al); }
  else C(x, y, Math.min(an_, al) / 2, color, op);
};
const LIN = function (x1, y1, x2, y2, grosor, color, op) {
  if (pintorArriba && pintorArriba.drawLineV2 && pintorArriba.setOutlineColor) {
    pintorArriba.setOutlineColor(color); if (pintorArriba.setOutlineOpacity) pintorArriba.setOutlineOpacity(op === undefined ? 255 : op);
    pintorArriba.drawLineV2(x1, y1, x2, y2, grosor);
  } else { const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / Math.max(3, grosor * 0.7))); for (let i = 0; i <= n; i++) CA(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, grosor / 2, color, op); }
};
const RA = function (x1, y1, x2, y2, c, op) { U.rect(pintorArriba, x1, y1, x2, y2, c, op); };
const HB = { // dónde pasan las cosas en la pelea
  bicho: [an.posX - 10, PIE + (an.dyFrente || 0) - 69 * TAM_BICHO], piso: PIE, abeja: [190, PIE - 74 * TAM_ABEJA],
  cabeza: function () { return PIE + (an.dyFrente || 0) - (o.jefe ? 200 : 140) * TAM_BICHO; },
};
const ORIENT_EF = { espada: -Math.PI / 2, martillo: -Math.PI / 2, pluma: -Math.PI / 2, gota: -Math.PI / 2, meteoro: -0.35 };
const FIJO_EF = { sol: 0, charco: 1, raices: 1, onda_grito: 1, onda_zumbido: 1, onda_panal: 1, tornado: 1, rayo_dorado: 1, rayo_jalea: 1, rayo_celeste: 1, burbuja_dorada: 1, colmena: 0, llama: 1, polen: 1, humo: 1, castana: 1, esfera: 1, luna: 1, escudo: 1, reina: 1, dragon: 1, celdas: 1, cardo: 0 };
// Pieza de efecto: el dibujo efecto_<d>.png si está (SprEfecto), si no, una forma de su color
const efectosSpr = U.todos(runtimeScene, "SprEfecto");
let efectoUsado = 0;
// ¿hay dibujo de Macarena para este efecto?
const dib = function (d) {
  const spr = efectosSpr[0];
  if (!spr || !d) return false;
  const antes = spr.getAnimationName ? spr.getAnimationName() : null;
  spr.setAnimationName(d); const ok = spr.getAnimationName && spr.getAnimationName() === d;
  if (antes) spr.setAnimationName(antes); spr.__anim = antes;
  return ok;
};
const pieza = function (d, x, y, tam, ang, c, c2, op, alto) {
  op = op === undefined ? 255 : op; alto = alto || 1;
  const spr = efectosSpr[efectoUsado];
  if (spr && d) {
    if (spr.__anim !== d) { spr.__anim = d; spr.setAnimationName(d); }
    if (spr.getAnimationName && spr.getAnimationName() === d) { // hay dibujo (256 px, centrado)
      efectoUsado++;
      const e = tam * 3.4 / 256; // el dibujo trae su brillo alrededor: un poco más grande que la forma
      U.mostrar(spr, true); spr.setScale(e); if (alto !== 1 && spr.setScaleY) spr.setScaleY(e * alto); spr.setX(x - 128 * e); spr.setY(y - 128 * e * alto);
      // los dibujos miran a la derecha; estos están parados (espada, martillo...) o no tienen que girar con el viaje
      const rot = FIJO_EF[d] ? 0 : ang + (ORIENT_EF[d] || 0);
      if (spr.setAngle) spr.setAngle(rot * 180 / Math.PI);
      if (spr.setOpacity) spr.setOpacity(op);
      return;
    }
  }
  d = d === "virote" ? "flecha" : String(d).split("_")[0]; // variantes de color (aguijon_rojo, flecha_dorada...): sin su dibujo, la forma de la base
  const cs = Math.cos(ang), sn = Math.sin(ang);
  const at = function (k) { return [x - cs * tam * k, y - sn * tam * k]; }; // punto "k tamaños" para atrás
  const OSC = "70;42;25";
  if (d === "aguijon" || d === "flecha" || d === "espada" || d === "pluma") {
    const cola = at(d === "espada" ? 2.6 : 1.5);
    LIN(cola[0], cola[1], x, y, tam * 0.55 + 2, OSC, op);
    LIN(cola[0], cola[1], x, y, tam * 0.4, c, op);
    if (d === "flecha") { const p = at(1.3); EST(p[0], p[1], 3, tam * 0.55, tam * 0.3, ang * 180 / Math.PI, c2, op); }
    if (d === "espada") { const p = at(2.0); LIN(p[0] - sn * tam * 0.7, p[1] + cs * tam * 0.7, p[0] + sn * tam * 0.7, p[1] - cs * tam * 0.7, tam * 0.3, "255;215;90", op); }
    CA(x, y, tam * 0.22, c2, op); // la punta brilla
    return;
  }
  if (d === "cristal" || d === "panal" || d === "celdas") {
    EST(x, y, 6, tam + 2, (tam + 2) * 0.88, ang * 57 + 30, OSC, op);
    EST(x, y, 6, tam, tam * 0.88, ang * 57 + 30, c, op);
    EST(x, y, 6, tam * 0.5, tam * 0.44, ang * 57 + 30, c2, op);
    return;
  }
  if (d === "estrella") { EST(x, y, 5, tam + 3, tam * 0.45 + 2, ang * 57, OSC, op); EST(x, y, 5, tam, tam * 0.45, ang * 57, c, op); CA(x, y, tam * 0.25, c2, op); return; }
  if (d === "cardo") { EST(x, y, 14, tam * 1.3, tam * 0.75, ang * 57, OSC, op); EST(x, y, 14, tam * 1.15, tam * 0.7, ang * 57, c2, op); CA(x, y, tam * 0.7, c, op); CA(x - tam * 0.2, y - tam * 0.25, tam * 0.25, "255;220;255", op); return; }
  if (d === "colmena") { // colmenita en llamas
    for (let k = 0; k < 4; k++) CA(x - cs * tam * (0.8 + k * 0.35), y - sn * tam * (0.8 + k * 0.35) + Math.sin(estado.tiempo * 30 + k) * 3, tam * (0.7 - k * 0.13), k % 2 ? "255;220;80" : c2, op * 0.85);
    EST(x, y, 6, tam + 3, (tam + 3) * 0.88, 30, OSC, op); EST(x, y, 6, tam, tam * 0.88, 30, c, op);
    RA(x - tam * 0.55, y - tam * 0.1, x + tam * 0.55, y + tam * 0.05, OSC, op * 0.8); CA(x, y + tam * 0.35, tam * 0.18, OSC, op);
    return;
  }
  if (d === "castana") { EST(x, y, 12, tam * 1.25, tam * 0.8, ang * 57, OSC, op); CA(x, y, tam * 0.85, c, op); CA(x - tam * 0.25, y - tam * 0.25, tam * 0.3, c2, op); return; }
  if (d === "petalo") { ELI(x, y, tam * 2.2, tam * 1.2, c, op); ELI(x - tam * 0.2, y - tam * 0.1, tam * 1.1, tam * 0.5, c2, op); return; }
  if (d === "moneda") { const w = Math.abs(Math.cos(ang * 3)) * tam * 2 + 4; ELI(x, y, w + 4, tam * 2 + 4, OSC, op); ELI(x, y, w, tam * 2, c, op); ELI(x, y, w * 0.5, tam, c2, op); return; }
  if (d === "carta") { RA(x - tam * 0.7, y - tam, x + tam * 0.7, y + tam, OSC, op); RA(x - tam * 0.6, y - tam * 0.9, x + tam * 0.6, y + tam * 0.9, c2, op); EST(x, y, 4, tam * 0.45, tam * 0.2, 0, c, op); return; }
  if (d === "martillo") { RA(x - tam * 0.18, y - tam * 2.2, x + tam * 0.18, y, "150;95;50", op); RA(x - tam, y - tam * 0.2, x + tam, y + tam * 0.7, OSC, op); RA(x - tam + 4, y - tam * 0.2 + 4, x + tam - 4, y + tam * 0.7 - 4, c, op); return; }
  if (d === "obrera" || d === "avispa" || d === "zangano") {
    const ala = Math.abs(Math.sin(estado.tiempo * 40 + x)) * tam * 0.5;
    ELI(x - tam * 0.2, y - tam * 0.6 - ala * 0.3, tam * 1.1, tam * 0.6 + ala, "235;250;255", op * 0.8); // ala
    ELI(x, y, tam * 2 + 4, tam * 1.2 + 4, OSC, op); ELI(x, y, tam * 2, tam * 1.2, c, op);
    for (let k = -1; k <= 1; k += 2) ELI(x + k * tam * 0.3, y, tam * 0.22, tam * 1.1, c2, op); // rayas
    CA(x + tam * 0.75, y - tam * 0.1, tam * 0.4, d === "zangano" ? "120;80;40" : c, op); // cabeza
    if (d === "zangano") EST(x + tam * 1.1, y + tam * 0.1, 6, tam * 0.7, tam * 0.6, 30, c2, op * 0.85); // escudito
    return;
  }
  if (d === "mariposa") {
    const ala = 0.4 + Math.abs(Math.sin(estado.tiempo * 18 + x)) * 0.6;
    CA(x - tam * 0.5 * ala, y - tam * 0.4, tam * 0.7, c, op); CA(x + tam * 0.5 * ala, y - tam * 0.4, tam * 0.7, c, op);
    CA(x - tam * 0.4 * ala, y + tam * 0.4, tam * 0.5, c2, op); CA(x + tam * 0.4 * ala, y + tam * 0.4, tam * 0.5, c2, op);
    ELI(x, y, tam * 0.3, tam * 1.4, OSC, op);
    return;
  }
  if (d === "llama") { CA(x, y, tam, c, op * 0.8); CA(x, y - tam * 0.4, tam * 0.6, c2, op * 0.8); return; }
  if (d === "polen" || d === "humo") { CA(x, y, tam, c, op * 0.75); CA(x - tam * 0.3, y - tam * 0.3, tam * 0.45, c2, op * 0.6); return; }
  if (d === "meteoro" || d === "esfera" || d === "gota" || d === "luna") {
    CA(x, y, tam + 3, OSC, op); CA(x, y, tam, c, op); CA(x - tam * 0.3, y - tam * 0.3, tam * 0.35, c2, op);
    if (d === "gota") EST(x - cs * tam * 0.8, y - sn * tam * 0.8, 3, tam * 0.7, tam * 0.4, ang * 57 + 180, c, op);
    return;
  }
  CA(x, y, tam, c, op); CA(x, y, tam * 0.5, c2, op);
};
// Habilidades Exóticas (rareza máxima): cada una con su propia animación (pedido de Macarena, como en LoM)
// dibujo(h, e, m, T, E): e = edad, m = mano, T = bicho, E = tamaño
const NOCHE = function (e, dur, op) { const k = Math.min(1, e / 0.2, (dur - e) / 0.25); if (k > 0) RA(0, 0, 720, 702, "15;10;40", op * k); };
const ESPECIAL = {
  sol: { dibujo: function (h, e, m, T, E) {
    const sube = suave(e / 0.4), apaga = Math.min(1, (h.dur - e) / 0.3), sy = 330 - 60 * sube;
    if (dib("sol")) { // dibujos de Macarena: sol, pilares de luz y burbuja dorada
      pieza("sol", T[0] + 55, sy, 42 * Math.max(0.05, sube), e * 0.6, "255;220;80", "255;255;230", 255 * apaga);
      [0.5, 0.65, 0.8].forEach(function (t0, i) {
        const k = e - t0; if (k < 0 || k > 0.35) return;
        const w = 50 * E * curva(k, 0.35), x = T[0] + 55 + (i - 1) * 30, tam = Math.max(1, w * 1.4 / 0.4 / 3.4), esc = tam * 3.4 / 256;
        pieza("rayo_dorado", x, (sy + HB.piso + 25) / 2, tam, 0, "255;210;60", "255;255;230", 255, (HB.piso + 25 - sy) / 256 / esc);
      });
      if (e > 0.5) pieza("burbuja_dorada", HB.abeja[0], HB.abeja[1] - 20, 36, 0, "255;220;80", "255;255;230", 150 * apaga);
      return;
    }
    for (let i = 0; i < 3; i++) C(T[0], sy, (120 - i * 30) * sube, "255;230;120", 60 * apaga);
    EST(T[0], sy, 16, 90 * sube, 55 * sube, e * 60, "255;200;60", 220 * apaga);
    CA(T[0], sy, 50 * sube, "255;240;160", 255 * apaga); CA(T[0], sy, 30 * sube, "255;255;235", 255 * apaga);
    [0.5, 0.65, 0.8].forEach(function (t0, i) {
      const k = e - t0; if (k < 0 || k > 0.35) return;
      const w = 50 * E * curva(k, 0.35), x = T[0] + (i - 1) * 30;
      RA(x - w / 2, sy, x + w / 2, HB.piso, "255;210;60", 190); RA(x - w / 5, sy, x + w / 5, HB.piso, "255;255;230", 240);
    });
    if (e > 0.5) C(HB.abeja[0], HB.abeja[1] - 20, 110, "255;220;80", 70 * apaga); // burbuja dorada: invulnerable
  } },
  perforante: { dibujo: function (h, e, m, T, E) {
    if (e < 0.4) for (let i = 0; i < 10; i++) { const a = i * 0.63 + e * 4, r = 90 * (1 - e / 0.4); CA(m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r, 4, "220;230;255", 230); } // junta energía
    if (e < 0.45) CA(m[0], m[1], 8 + 22 * e / 0.4, "230;240;255", 200);
    const p = (e - 0.45) / 0.3;
    if (p > 0 && p < 1.2) {
      const x = m[0] + (800 - m[0]) * Math.min(1, p), y = m[1] + (T[1] - m[1]) * Math.min(1, p) * 0.6;
      LIN(m[0], m[1], x, y, 14 * (1.2 - p), "200;215;240", 150); // estela recta
      pieza("aguijon_plata", x, y, 30 * E, Math.atan2(T[1] - m[1], 800 - m[0]), "210;220;235", "255;255;255");
      for (let i = 0; i < 3; i++) { const q = Math.min(1, p) - i * 0.18; if (q > 0) { const rx = m[0] + (800 - m[0]) * q; for (let k = 0; k < 10; k++) { const a = k * 0.63; CA(rx, y + Math.sin(a) * 30 * (1 + i * 0.4), 3, "255;255;255", 200 - i * 50); } } }
    }
    const k = e - 0.62; if (k > 0 && k < 0.25) { LIN(T[0] - 110, T[1] + 10, T[0] + 110, T[1] - 10, 16 * (1 - k / 0.25) + 1, "255;255;255", 255); }
  } },
  remolino: { dibujo: function (h, e, m, T, E) {
    const n = 12, ab = HB.abeja;
    for (let i = 0; i < n; i++) {
      const sale = 0.45 + i * 0.05, a = i * Math.PI * 2 / n + e * 7;
      const aparece = suave(e / 0.25);
      if (e < sale) { const r = 95 * aparece; pieza("aguijon", ab[0] + Math.cos(a) * r, ab[1] - 30 + Math.sin(a) * r * 0.8, 13 * E, a + Math.PI / 2, "255;200;40", "255;245;180", 255 * aparece); continue; }
      const p = (e - sale) / 0.22; if (p > 1) continue;
      const x0 = ab[0] + Math.cos(a) * 95, y0 = ab[1] - 30 + Math.sin(a) * 76, x = x0 + (T[0] - x0) * p, y = y0 + (T[1] - y0) * p;
      for (let k = 3; k >= 1; k--) CA(x - (T[0] - x0) * 0.05 * k, y - (T[1] - y0) * 0.05 * k, 9 - k * 2, "255;220;90", 160 - k * 40);
      pieza("aguijon", x, y, 14 * E, Math.atan2(T[1] - y0, T[0] - x0), "255;200;40", "255;245;180");
    }
  } },
  espejo: { dibujo: function (h, e, m, T, E) { // aparece el clon: un espejo de panal que brilla y se rompe en chispitas
    const x = HB.abeja[0] - 95, y = HB.abeja[1] - 45, k = suave(e / 0.25), rompe = Math.max(0, (e - 0.3) / 0.4);
    if (rompe <= 0) { EST(x, y, 6, 95 * k, 84 * k, 30, "200;240;255", 140); EST(x, y, 6, 80 * k, 71 * k, 30, "235;250;255", 110); }
    else for (let i = 0; i < 14; i++) { const a = i * 0.45, r = 40 + 120 * rompe; EST(x + Math.cos(a) * r, y + Math.sin(a) * r, 6, 9, 8, 30 + e * 300, "200;240;255", 255 * (1 - rompe)); }
    if (e < 0.15) RA(0, 0, 720, 702, "220;245;255", 120 * (1 - e / 0.15));
  } },
  petalos: { dibujo: function (h, e, m, T, E) {
    const ab = HB.abeja, n = 16;
    for (let i = 0; i < n; i++) {
      const sale = 0.35 + i * 0.04, a = i * 0.9 + e * 9;
      if (e < sale) { const r = 40 + (i % 4) * 18; pieza("petalo", ab[0] + Math.cos(a) * r, ab[1] + 20 - e * 120 * (0.5 + (i % 3) * 0.25), 10, a, "255;140;190", "255;220;235", 230 * Math.min(1, e / 0.15)); continue; }
      const p = (e - sale) / 0.35; if (p > 1) continue;
      const x0 = ab[0], y0 = ab[1] - 80, x = x0 + (T[0] - x0) * p, y = y0 + (T[1] - y0) * p - Math.sin(Math.PI * p) * (60 + (i % 3) * 40);
      pieza("petalo", x, y, 11, a, "255;140;190", "255;220;235");
    }
    const k = (e - 1.1) / 0.4; if (k > 0 && k < 1) { EST(T[0], T[1], 8, 110 * suave(k * 2), 50 * suave(k * 2), e * 40, "255;120;180", 220 * (1 - k)); EST(T[0], T[1], 8, 60 * suave(k * 2), 25 * suave(k * 2), -e * 40, "255;230;240", 240 * (1 - k)); CA(T[0], T[1], 18, "255;240;120", 255 * (1 - k)); } // flor que se abre
  } },
  dragon: { dibujo: function (h, e, m, T, E) {
    const ab = HB.abeja, sube = suave(e / 0.4), apaga = Math.min(1, (h.dur - e) / 0.3);
    const hx = ab[0] + 30, hy = ab[1] - 150 + 60 * (1 - sube), boca = [hx + 75, hy + 25];
    // cabeza de dragón de miel (detrás, arriba de la abeja)
    if (efectosSpr.length) pieza("dragon", hx + 10, hy + 10, 75 * sube, 0, "240;150;30", "255;220;120", 255 * apaga); // dibujo de la cabeza
    else {
      ELI(hx - 40, hy + 40, 120, 70, "200;110;20", 200 * apaga);
      ELI(hx, hy, 150 * sube, 100 * sube, "240;150;30", 255 * apaga); ELI(hx + 55, hy + 20, 80 * sube, 50 * sube, "250;175;50", 255 * apaga);
      EST(hx - 50, hy - 45, 3, 30 * sube, 12 * sube, -30, "255;220;120", 255 * apaga); EST(hx - 15, hy - 55, 3, 30 * sube, 12 * sube, -10, "255;220;120", 255 * apaga);
      CA(hx + 10, hy - 15, 10 * sube, "255;255;220", 255 * apaga); CA(hx + 13, hy - 15, 5 * sube, "120;20;0", 255 * apaga);
    }
    if (e > 0.35 && e < 0.6) for (let i = 0; i < 3; i++) { const r = 30 + ((e - 0.35) / 0.25 + i * 0.33) % 1 * 90; for (let k = 0; k < 12; k++) { const a = k * 0.52; CA(boca[0] + Math.cos(a) * r, boca[1] + Math.sin(a) * r, 3, "255;230;150", 180); } } // rugido
    if (e > 0.55 && e < h.dur - 0.15) for (let i = 0; i < 26; i++) { // aliento de fuego de miel (cono)
      const q = ((e * 2.2 + i / 26) % 1), x = boca[0] + (T[0] + 40 - boca[0]) * q, y = boca[1] + (T[1] - boca[1]) * q + Math.sin(i * 7.3 + e * 20) * 40 * q;
      CA(x, y, (8 + 30 * q) * E / 1.4, i % 3 ? "255;150;30" : "255;230;120", 220 * (1 - q * 0.6) * apaga);
    }
  } },
  luna: { dibujo: function (h, e, m, T, E) {
    NOCHE(e, h.dur, 130);
    const sube = suave(e / 0.45), lx = T[0] - 40, ly = 340 - 90 * sube;
    C(lx, ly, 80 * sube, "230;40;60", 60);
    if (efectosSpr.length) pieza("luna", lx, ly, 45 * sube, 0, "230;40;60", "255;170;170"); else { CA(lx, ly, 52 * sube, "235;50;70", 255); CA(lx + 18, ly - 12, 44 * sube, "120;20;40", 160); } // luna roja
    [0.6, 0.75, 0.9].forEach(function (t0, i) { // tres medialunas que cortan
      const k = (e - t0) / 0.25; if (k < 0 || k > 1) return;
      const a = -0.8 + i * 0.8, x = T[0] - 120 + 240 * k, y = T[1] - 60 + i * 40;
      for (let s = 0; s < 8; s++) { const q = s / 7 - 0.5; CA(x + Math.sin(a) * q * 90, y + q * 90 * Math.cos(a) - Math.abs(q) * 30, 9 - Math.abs(q) * 10, "255;80;90", 240 * (1 - k * 0.5)); }
    });
    if (e > 0.55) { const k = curva(e - 0.55, 0.6); RA(lx - 25 * k, ly, lx + 25 * k, HB.piso, "230;40;60", 150); }
  } },
  cartas: { dibujo: function (h, e, m, T, E) {
    const ab = HB.abeja, n = 5, abre = suave(e / 0.35);
    for (let i = 0; i < n; i++) {
      const a = (i - 2) * 0.35 * abre, x0 = ab[0] + 40 + Math.sin(a) * 110, y0 = ab[1] - 120 - Math.cos(a) * 40;
      const sale = 0.42 + i * 0.12, p = (e - sale) / 0.2;
      if (p < 0) { pieza("carta", x0, y0, 22, a, i % 2 ? "230;40;60" : "40;40;60", "255;255;255", 255 * abre); continue; }
      if (p > 1) continue;
      pieza("carta", x0 + (T[0] - x0) * p, y0 + (T[1] - y0) * p, 22, e * 25, i % 2 ? "230;40;60" : "40;40;60", "255;255;255");
    }
    const k = (e - 1.0) / 0.45; // carta gigante: la reina
    if (k > 0 && k < 1) { const w = Math.abs(Math.cos(k * Math.PI * 1.5)); RA(T[0] - 60 * w, T[1] - 85, T[0] + 60 * w, T[1] + 85, "255;215;90", 255 * (1 - k * 0.6)); RA(T[0] - 50 * w, T[1] - 75, T[0] + 50 * w, T[1] + 75, "255;255;255", 255 * (1 - k * 0.6)); EST(T[0], T[1], 5, 40 * w, 18 * w, 0, "230;40;60", 255 * (1 - k * 0.6)); }
  } },
  mariposas: { dibujo: function (h, e, m, T, E) {
    const ab = HB.abeja, n = 8;
    for (let i = 0; i < 16; i++) { const k = (e * 0.8 + i / 16) % 1; CA(ab[0] - 80 + (i * 53) % 160, ab[1] + 40 - k * 160, 3, "255;230;255", 200 * (1 - k) * Math.min(1, (h.dur - e) / 0.3)); } // brillitos de sueño
    for (let i = 0; i < n; i++) {
      const nace = i * 0.05, a = i * 0.785;
      if (e < nace) continue;
      let x, y;
      if (e < 0.6) { const r = 60 + 30 * Math.sin(e * 6 + i); x = ab[0] + Math.cos(a + e * 3) * r; y = ab[1] - 40 + Math.sin(a + e * 3) * r * 0.6; }
      else { const p = Math.min(1, (e - 0.6) / 0.3), r = 90 * (1 - p * 0.5), xs = ab[0] + Math.cos(a + 1.8) * 70, ys = ab[1] - 40 + Math.sin(a + 1.8) * 42;
        const xt = T[0] + Math.cos(a + e * 8) * r, yt = T[1] + Math.sin(a + e * 8) * r * 0.6; x = xs + (xt - xs) * suave(p); y = ys + (yt - ys) * suave(p); }
      const op = e > 1.15 ? 255 * Math.max(0, 1 - (e - 1.15) / 0.3) : 255;
      if (op > 0) pieza(i % 2 ? "mariposa" : "mariposa_celeste", x, y, 13 * E, 0, i % 2 ? "190;120;255" : "255;150;220", "255;220;250", op);
    }
    const k = (e - 1.1) / 0.4; if (k > 0 && k < 1) for (let s = 0; s < 14; s++) { const a = s * 0.45, r = 30 + 110 * k; EST(T[0] + Math.cos(a) * r, T[1] + Math.sin(a) * r, 4, 8, 3, 45, "255;220;255", 255 * (1 - k)); }
  } },
  reina: { dibujo: function (h, e, m, T, E) {
    const ab = HB.abeja, sube = suave(e / 0.5), op = 150 * Math.min(1, (h.dur - e) / 0.35), x = ab[0] + 20, y = ab[1] - 120 - 50 * sube;
    C(x, y + 30, 120 * sube, "180;230;255", op * 0.35); // halo
    if (efectosSpr.length) pieza("reina", x, y + 20, 75 * sube, 0, "200;235;255", "255;255;255", Math.min(255, op * 1.5)); // la reina fantasma (dibujo)
    else {
      ELI(x - 60, y - 10, 110 * sube, 150 * sube, "220;245;255", op * 0.8); ELI(x + 60, y - 10, 110 * sube, 150 * sube, "220;245;255", op * 0.8);
      ELI(x, y + 60, 70 * sube, 110 * sube, "200;235;255", op); CA(x, y, 40 * sube, "215;240;255", op);
      EST(x, y - 42 * sube, 5, 26 * sube, 12 * sube, 0, "255;220;80", 255 * Math.min(1, (h.dur - e) / 0.35));
    }
    [0.55, 0.7, 0.85, 1.0].forEach(function (t0, i) { // orbes de espíritu
      const p = (e - t0) / 0.22; if (p < 0 || p > 1) return;
      const px = x + (T[0] - x) * p, py = y + (T[1] - y) * p - Math.sin(Math.PI * p) * 50;
      CA(px, py, 18, "180;230;255", 160); CA(px, py, 9, "255;255;255", 240);
    });
    if (e > 0.5) LUGAR.forEach(function (l) { CA(l[0], l[1] - 50, 30, "180;230;255", 60 * Math.min(1, (h.dur - e) / 0.35)); }); // bendice a los compañeros
  } },
  constelacion: { dibujo: function (h, e, m, T, E) {
    NOCHE(e, h.dur, 140);
    const cx = T[0] - 80, cy = 310, P = [];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.52; P.push([cx + Math.cos(a) * 110, cy + Math.sin(a) * 70]); }
    P.push([cx, cy]);
    P.forEach(function (p, i) {
      const k = (e - 0.1 - i * 0.07) / 0.15; if (k < 0) return;
      const op = 255 * Math.min(1, k) * Math.min(1, (h.dur - e) / 0.3);
      if (i > 0 && i < 6) LIN(P[i - 1][0], P[i - 1][1], p[0], p[1], 3, "170;210;255", op * 0.8);
      if (i === 5) LIN(p[0], p[1], P[0][0], P[0][1], 3, "170;210;255", op * 0.8);
      if (i === 6) for (let s = 0; s < 6; s++) LIN(p[0], p[1], P[s][0], P[s][1], 2, "170;210;255", op * 0.5);
      pieza("estrella_panal", p[0], p[1], 16 + 4 * Math.sin(e * 10 + i), e * 0.9, "255;255;255", "150;210;255", op);
    });
    for (let i = 0; i < 6; i++) { const k = (e - 0.75 - i * 0.1) / 0.25; if (k < 0 || k > 1) continue; const p = P[i]; // cada estrella dispara un rayo
      const x = p[0] + (T[0] - p[0]) * Math.min(1, k * 1.5), y = p[1] + (T[1] - p[1]) * Math.min(1, k * 1.5); LIN(p[0], p[1], x, y, 10 * (1 - k) + 2, "200;230;255", 230); }
  } },
};
// Avanzan las animaciones de habilidades: en cada impacto salen sus golpes (número y sacudón), estallido y marca
an.hab.forEach(function (h) {
  h.edad += dt;
  while (h.hechos < h.impactos.length && h.edad >= h.impactos[h.hechos]) {
    const quedan = h.impactos.length - h.hechos;
    h.golpes.splice(0, Math.ceil(h.golpes.length / quedan)).forEach(pegar);
    const d = h.def;
    let x = HB.bicho[0] + (Math.random() - 0.5) * 40, y = HB.bicho[1] + (Math.random() - 0.5) * 40;
    if (d.m === "B") { y = HB.piso - 30; }
    an.estallidos.push({ x: x, y: y, edad: 0, tam: (d.durar ? 24 : 46) * h.esc, c: d.c, c2: d.c2 });
    if (an.estallidos.length > 14) an.estallidos.shift();
    an.golpe = 0; an.impacto = 0; // el bicho se sacude y se va para atrás
    if (h.hechos === 0) {
      if (h.poder || h.rareza >= 5) an.destello = 0;
      if (h.poder || h.rareza >= 6) an.temblor = h.poder ? 0.3 : 0.2;
      if (d.marca && !h.poder) {
        an.marcas = an.marcas.filter(function (m) { return m.tipo !== d.marca; });
        an.marcas.push({ tipo: d.marca, resta: d.seg || 3, c: d.c, c2: d.c2, d: d.d });
      }
    }
    h.hechos++;
  }
});
an.hab = an.hab.filter(function (h) { if (h.edad < h.dur) return true; h.golpes.forEach(pegar); return false; });
// Dibujo de cada molde
an.hab.forEach(function (h) {
  const d = h.def, e = h.edad, E = h.esc, T = HB.bicho, n = d.n || 1;
  const m = an.mano || [232, PIE - 65 * TAM_ABEJA];
  // G: aura propia (círculo en los pies, chispas que suben) y brillo de la abeja en los poderes
  if (d.aura || h.poder) {
    const k = Math.min(1, e / 0.6), col = d.aura || d.c, apaga = 1 - k;
    ELIabajo(HB.abeja[0], HB.piso, 120 + 120 * k, 30 + 26 * k, col, 170 * apaga);
    for (let i = 0; i < 7; i++) { const px = HB.abeja[0] - 60 + i * 20, py = HB.piso - 20 - k * (80 + (i % 3) * 40); CA(px, py, 5 * apaga + 1, col, 230 * apaga); }
    if (h.poder && !efectosSpr.length) C(HB.abeja[0], HB.abeja[1] - 10, 95 + 20 * curva(e, 0.6), d.c2, 110 * apaga);
  }
  if (d.rayas) for (let i = 0; i < 5; i++) { const k = (e * 3 + i * 0.2) % 1; RA(250 - k * 260, HB.abeja[1] - 70 + i * 30, 330 - k * 260, HB.abeja[1] - 67 + i * 30, "255;255;255", 200 * (1 - e / h.dur)); }
  if (d.alas && !efectosSpr.length) { const k = curva(e, h.dur); ELI(HB.abeja[0] - 70, HB.abeja[1] - 70, 160 * k, 260 * k, "255;250;220", 120 * k); ELI(HB.abeja[0] + 30, HB.abeja[1] - 80, 130 * k, 220 * k, "255;250;220", 90 * k); }
  if (d.m === "X") ESPECIAL[d.u].dibujo(h, e, m, T, E);
  else if (d.m === "A") {
    if (d.espejo) { const k = curva(e, h.dur); C(HB.abeja[0] - 70, HB.abeja[1] - 40, 70 * k, d.c, 90 * k); C(HB.abeja[0] - 70, HB.abeja[1] - 40, 45 * k, d.c2, 120 * k); }
    for (let i = 0; i < n; i++) {
      const p = (e - salidaHab(h, i)) / viajeHab(h);
      if (p < 0 || p > 1) continue;
      const x1 = d.atraviesa ? 780 : T[0], y1 = T[1] + (d.abanico ? (i - (n - 1) / 2) * 45 : 0);
      const pos = function (q) { return [m[0] + (x1 - m[0]) * q, m[1] + (y1 - m[1]) * q - (d.arco ? Math.sin(Math.PI * q) * d.arco : 0) - (d.abanico ? Math.sin(Math.PI * q) * (i - (n - 1) / 2) * 30 : 0)]; };
      const P = pos(p), Q = pos(Math.max(0, p - 0.05)), ang = Math.atan2(P[1] - Q[1], P[0] - Q[0]) + (d.gira ? e * 20 : 0);
      const tam = (d.chorro ? 11 : 22) * E;
      for (let k = 5; k >= 1; k--) { const S = pos(Math.max(0, p - k * 0.05)); CA(S[0], S[1], tam * (1 - k * 0.14), k > 2 ? d.c : d.c2, 140 - k * 22); } // estela gruesa
      pieza(d.d, P[0], P[1], tam, ang, d.c, d.c2);
    }
    if (d.corte && e > h.impactos[0] && e < h.impactos[0] + 0.2) { const k = (e - h.impactos[0]) / 0.2; LIN(T[0] - 90, T[1] + 70, T[0] + 90, T[1] - 70, 10 * (1 - k) + 1, "255;255;255", 255 * (1 - k)); }
    if (d.piso && e > h.impactos[0]) { const k = Math.min(1, (e - h.impactos[0]) / 0.2); ELIabajo(T[0], HB.piso, 200 * k, 40 * k, d.c, 200 * (1 - Math.max(0, (e - h.dur + 0.2) / 0.2))); }
  } else if (d.m === "B") {
    for (let i = 0; i < n; i++) {
      const st = 0.05 + i * (d.durar ? (d.durar - 0.4) / n : n > 6 ? 0.06 : 0.1), cae = d.diagonal ? 0.5 : 0.35, p = (e - st) / cae;
      if (p < 0) continue;
      const tx = T[0] + (n > 1 ? ((i * 37) % 7 - 3) * 22 : 0), ty = HB.piso - 30 * E;
      if (p > 1) { // ya cayó: se queda un ratito y se apaga
        const k = (e - st - cae) / 0.3;
        if (k < 1 && String(d.d).indexOf("flecha") !== 0) pieza(d.d, tx, ty, 14 * E, 0, d.c, d.c2, 255 * (1 - k));
        if (d.onda && k < 1) ELIabajo(tx, HB.piso, 300 * k, 60 * k, d.c2, 180 * (1 - k));
        if (d.lineas && i > 0) LIN(tx, ty, T[0] + (((i - 1) * 37) % 7 - 3) * 22, ty - ((i % 2) * 40), 3, d.c2, 160 * Math.max(0, 1 - k));
        continue;
      }
      const q = p * p, x0 = d.diagonal ? tx - 360 : tx + (String(d.d).indexOf("flecha") === 0 ? -60 : 0), y0 = -60;
      const x = x0 + (tx - x0) * q, y = y0 + (ty - y0) * q, ang = Math.atan2(ty - y0, tx - x0) + (d.d === "estrella" || d.d === "cristal" || d.d === "panal" ? e * 6 : 0);
      if (d.diagonal) for (let k = 4; k >= 1; k--) CA(x - (tx - x0) * 0.04 * k, y - (ty - y0) * 0.04 * k, 14 * E * (1 - k * 0.15), d.c2, 150 - k * 30); // cola de fuego
      pieza(d.d, x, y, 18 * E, ang, d.c, d.c2);
    }
    if (d.rayo) { const k = curva(e, h.dur); RA(T[0] - 40 * k, 0, T[0] + 40 * k, HB.piso, d.c2, 90 * k); }
  } else if (d.m === "C") {
    for (let i = 0; i < n; i++) {
      const st = d.durar && !d.guardia && !d.quedan ? i * (d.durar - 0.4) / n : i * 0.09, p = (e - st) / 0.55;
      if (p < 0) continue;
      const x0 = d.desdeColmena ? 360 : 110 - (i % 3) * 25, y0 = d.desdeColmena ? 1000 : HB.abeja[1] - 50 + ((i % 3) - 1) * 50;
      const x1 = d.guardia ? 300 : T[0] - 20, y1 = d.guardia ? HB.abeja[1] - 60 + ((i % 3) - 1) * 60 : T[1] + ((i % 3) - 1) * 30;
      const q = suave(Math.min(1, p)), x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q + Math.sin(p * Math.PI * 3 + i) * 30 * (1 - q);
      const op = d.guardia || d.quedan ? 255 * Math.min(1, (h.dur - e) / 0.3) : p > 1 ? 255 * Math.max(0, 1 - (p - 1) * 4) : 255;
      if (d.quedan && p >= 1) { // las avispas se quedan zumbando alrededor del bicho y pican
        const a = e * 4 + i * 2.1, pica = Math.max(0, Math.sin(e * 6 + i * 2)) ;
        pieza(d.d, T[0] + Math.cos(a) * (75 - 40 * pica), T[1] - 30 + Math.sin(a) * 40, 16 * E, 0, d.c, d.c2, op);
        continue;
      }
      if (op > 0) pieza(d.d, x, y, 16 * E, 0, d.c, d.c2, op);
      if (d.guardia && p >= 1) { const q = ((e - st - 0.55) * 3 + i / 3) % 1; CA(x + 20 + (T[0] - 40 - x - 20) * q, y + (T[1] - y) * q, 6, "200;235;255", 230); CA(x + 20 + (T[0] - 40 - x - 20) * q, y + (T[1] - y) * q, 3, "255;255;255", 255); } // tiros de espíritu (3 por segundo)
    }
  } else if (d.m === "D") {
    const crece = Math.min(1, e / 0.25), apaga = Math.max(0, Math.min(1, (h.dur - e) / 0.3));
    if ((d.d === "charco" || d.d === "raices" || d.d === "celdas") && dib(d.d)) { // dibujos de Macarena
      // cuando ya pegó, la jaula o las raíces quedan como marca sobre el bicho (abajo): no dibujar dos veces
      if (d.marca && an.marcas.some(function (mk) { return mk.tipo === d.marca && mk.d === d.d && mk.resta > 0; })) { /* sigue la marca */ }
      else if (d.d === "celdas") { const cae = suave(Math.min(1, e / 0.35)), rebote = e > 0.35 ? Math.sin(Math.min(1, (e - 0.35) / 0.2) * Math.PI) * 10 : 0; pieza("celdas", T[0] + 55, 220 + (HB.piso - 80 - 220) * cae - rebote, 50, 0, d.c, d.c2, 240 * apaga); }
      else if (d.d === "charco") pieza("charco", T[0], HB.piso - 8, 72 * E, 0, d.c, d.c2, 255 * apaga, 0.35 + 0.65 * crece);
      else { const sube = Math.max(0.05, suave((e - 0.1) / 0.3)); pieza("raices", T[0] + 55, HB.piso + 15 - 85 * sube, 52, 0, d.c, d.c2, 255 * apaga, sube); }
    } else {
    ELIabajo(T[0], HB.piso, 230 * crece * E, 50 * crece * E, d.c, 200 * apaga);
    ELIabajo(T[0], HB.piso, 150 * crece * E, 30 * crece * E, d.c2, 170 * apaga);
    const sube = suave((e - 0.2) / 0.2);
    if (d.d !== "charco") for (let i = 0; i < 6; i++) {
      const px = T[0] - 75 + i * 30, alto = (40 + (i % 2) * 25) * sube * E;
      if (alto <= 1) continue;
      if (d.d === "celdas") { pieza("celdas", px, HB.piso - alto * 0.7, 15 * sube, 0, d.c, d.c2, 255 * apaga); continue; }
      LIN(px, HB.piso, px + (i % 2 ? 8 : -8), HB.piso - alto, 9, d.d === "cardo" ? d.c2 : d.c, 255 * apaga);
      if (d.d === "raices") CA(px + (i % 2 ? 8 : -8), HB.piso - alto, 7, d.c2, 255 * apaga);
      if (d.d === "cardo") EST(px + (i % 2 ? 8 : -8), HB.piso - alto, 10, 13, 7, 0, d.c, 255 * apaga);
    }
    else for (let i = 0; i < 4; i++) { const k = (e * 2 + i * 0.25) % 1; CA(T[0] - 60 + i * 40, HB.piso - 6 - k * 14, 7 * (1 - k) + 2, d.c2, 220 * apaga); } // burbujas
    }
  } else if (d.m === "E") {
    const k = curva(e, h.dur), ancho = 70 * E * Math.min(1, e / 0.15) * (e > h.dur - 0.25 ? (h.dur - e) / 0.25 : 1);
    if (d.horizontal) {
      pieza(d.d, m[0] + 20, m[1], 30 * E * k, 0, d.c, d.c2);
      if (e > 0.12) { RA(m[0] + 20, T[1] - ancho * 0.45, 720, T[1] + ancho * 0.45, d.c, 200); RA(m[0] + 20, T[1] - ancho * 0.2, 720, T[1] + ancho * 0.2, d.c2, 235); }
    } else {
      if (d.luna) pieza("luna", T[0], 260, 40 * k, 0, d.c, d.c2);
      if (d.espiritu) { C(T[0] - 20, 320, 90 * k, d.c2, 70 * k); EST(T[0] - 20, 250, 5, 30 * k, 14 * k, 0, "255;220;80", 220 * k); }
      if (d.espada) { const caida = suave(Math.min(1, e / 0.2)); pieza("espada", T[0] + 55, -120 + (HB.piso - 20 + 120) * caida, 40 * E, Math.PI / 2, d.c, d.c2, 255 * Math.min(1, (h.dur - e) / 0.3)); }
      const y0 = d.luna ? 260 : 230; // el cielo de la pelea empieza abajo del perfil
      if (d.pilar && dib(d.pilar)) { // pilar de luz dibujado, estirado de arriba al piso
        const tam = Math.max(1, ancho * 1.4 / 0.4 / 3.4), esc = tam * 3.4 / 256, alto = (HB.piso + 25 - y0) / 256 / esc;
        pieza(d.pilar, T[0] + 55, (y0 + HB.piso + 25) / 2, tam, 0, d.c, d.c2, 255 * Math.min(1, k * 2), alto);
      } else {
      RA(T[0] - ancho / 2, y0, T[0] + ancho / 2, HB.piso, d.c, 170);
      RA(T[0] - ancho / 4, y0, T[0] + ancho / 4, HB.piso, d.c2, 230);
      ELI(T[0], HB.piso, ancho * 2.6, ancho * 0.6, d.c2, 200 * k);
      }
      if (d.plumas) for (let i = 0; i < d.plumas; i++) { const q = (e * 0.9 + i / d.plumas) % 1; pieza("pluma", T[0] - 160 + i * 45, q * HB.piso, 10, Math.PI / 2 + Math.sin(e * 6 + i) * 0.6, d.c, d.c2, 220 * k); }
    }
  } else if (d.m === "F") {
    const ondaDib = d.f === "ondas" && dib(d.onda);
    if (d.f === "ondas") for (let i = 0; i < 3; i++) {
      const p = (e - i * 0.12) / 0.35;
      if (p < 0 || p > 1.3) continue;
      const cx = m[0] + (T[0] - m[0]) * Math.min(1, p), r = (25 + 45 * p) * E, op = 230 * Math.max(0, 1 - Math.max(0, p - 1) / 0.3);
      if (ondaDib) { pieza(d.onda, cx, m[1], r * 0.85, 0, d.c, d.c2, op); continue; }
      for (let k = 0; k < 14; k++) { const a = Math.PI * 2 * k / 14; if (d.hex) EST(cx + Math.cos(a) * r, m[1] + Math.sin(a) * r, 6, 8, 7, 30, d.c, op); else CA(cx + Math.cos(a) * r, m[1] + Math.sin(a) * r, 5, k % 2 ? d.c : d.c2, op); }
    }
    if (d.f === "nube") for (let i = 0; i < n; i++) {
      const p = Math.min(1, e / 0.45), ang = i * 2.4 + e * (d.envuelve ? 4 : 0), rad = (20 + (i % 4) * 14) * (d.envuelve && p >= 1 ? 1.6 : p) * E;
      const cx = m[0] + (T[0] - m[0]) * suave(p), cy = m[1] + (T[1] - m[1]) * suave(p);
      pieza(d.d, cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.7, (14 + (i % 3) * 5) * E, 0, d.c, d.c2, 230 * Math.min(1, (h.dur - e) / 0.3));
    }
    if (d.f === "remolino") for (let i = 0; i < n; i++) {
      const p = Math.min(1, e / 0.2), ang = e * 12 + i * Math.PI * 2 / n, rad = (110 - 50 * Math.min(1, e / h.dur)) * p * E / 1.3;
      const x = T[0] + Math.cos(ang) * rad, y = T[1] + Math.sin(ang) * rad * 0.55;
      pieza(d.d, x, y, 12 * E, ang + Math.PI / 2, d.c, d.c2, 255 * Math.min(1, (h.dur - e) / 0.25));
    }
    if (d.f === "tornado" && dib("tornado")) {
      const p = Math.min(1, e / 0.45), cx = m[0] + (T[0] - m[0]) * suave(p);
      const tt = 0.5 + 0.5 * suave(p); pieza("tornado", cx + Math.sin(e * 25) * 8, HB.piso + 5 - 80 * tt, 50 * tt, 0, d.c, d.c2, 255 * Math.min(1, (h.dur - e) / 0.3));
    } else if (d.f === "tornado") {
      const p = Math.min(1, e / 0.45), cx = m[0] + (T[0] - m[0]) * suave(p);
      for (let k = 0; k < 7; k++) ELI(cx + Math.sin(e * 25 + k) * 10, HB.piso - 20 - k * 26, (40 + k * 16) * E, 18, k % 2 ? d.c : d.c2, 170 * Math.min(1, (h.dur - e) / 0.3));
    }
  }
});
// Estallidos de las habilidades: destello, anillo de chispas de su color
an.estallidos.forEach(function (s) { s.edad += dt; });
an.estallidos = an.estallidos.filter(function (s) { return s.edad < 0.4; });
const impactoDib = dib("impacto");
an.estallidos.forEach(function (s) {
  const k = s.edad / 0.4, apaga = 1 - k;
  if (impactoDib && s.tam >= 12) { pieza("impacto", s.x, s.y, s.tam * (0.45 + 0.5 * Math.sqrt(k)), s.tam, s.c, s.c2, 255 * Math.min(1, apaga * 1.6)); return; }
  CA(s.x, s.y, s.tam * (0.4 + 0.8 * Math.sqrt(k)), s.c, 140 * apaga * apaga);
  if (k < 0.3) CA(s.x, s.y, s.tam * 0.6 * (1 - k / 0.3), "255;255;245", 240);
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + s.tam, r = s.tam * (0.4 + 1.3 * Math.sqrt(k)); CA(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, 5 * apaga + 1, s.c2, 255 * apaga); }
});
// Destello de pantalla y temblor (poderes y habilidades de rareza alta)
an.destello += dt;
if (an.destello < 0.18) RA(0, 0, 720, 702, "255;255;240", 110 * (1 - an.destello / 0.18));
{
  const capa = runtimeScene.getLayer && runtimeScene.getLayer("");
  if (capa && capa.setCameraX) {
    if (an.temblor > 0) { an.temblor -= dt; capa.setCameraX(360 + (Math.random() - 0.5) * 12); capa.setCameraY(640 + (Math.random() - 0.5) * 12); }
    else if (an.temblor > -1) { an.temblor = -9; capa.setCameraX(360); capa.setCameraY(640); }
  }
}
// Marcas que quedan: las de las habilidades (por tiempo) y las de los poderes (estado real de la pelea)
an.marcas.forEach(function (mk) { mk.resta -= dt; });
an.marcas = an.marcas.filter(function (mk) { return mk.resta > 0; });
{
  const activas = {};
  an.marcas.forEach(function (mk) { activas[mk.tipo] = mk; });
  if (j._lento && j._lento.resta > 0) activas.lento = activas.lento || { c: "240;160;20" };
  if (j._vulnerable && j._vulnerable.resta > 0) activas.menos = activas.menos || {};
  if (j.escudo && j.escudo.hp > 0) activas.escudo = activas.escudo || {};
  (j._buffs || []).forEach(function (b) { if (b.resta > 0) activas[b.codigo === "bonusVelocidad" ? "abejaVel" : "abejaAtk"] = activas.abejaAtk || {}; });
  const t = estado.tiempo, cab = HB.cabeza(), ab = HB.abeja, hayBicho = enPelea && !muriendo;
  if (hayBicho && activas.lento) for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; CA(HB.bicho[0] - 30 + i * 30, HB.piso - 60 + k * 50, 6 * (1 - k * 0.5), activas.lento.c || "240;160;20", 220 * (1 - k)); }
  if (hayBicho && activas.sangrado) for (let i = 0; i < 3; i++) { const k = (t * 1.2 + i / 3) % 1; CA(HB.bicho[0] - 25 + i * 25, cab + 40 + k * 70, 4, "200;20;30", 230 * (1 - k)); }
  if (hayBicho && activas.atrapado && (activas.atrapado.d === "celdas" || activas.atrapado.d === "raices") && dib(activas.atrapado.d)) {
    const mk = activas.atrapado, op = 240 * Math.min(1, mk.resta / 0.3);
    if (mk.d === "celdas") pieza("celdas", HB.bicho[0] + 55, HB.piso - 80, 50, 0, mk.c, mk.c2, op);
    else pieza("raices", HB.bicho[0] + 55, HB.piso + 15 - 85, 52, 0, mk.c, mk.c2, op);
  } else if (hayBicho && activas.atrapado) for (let i = 0; i < 5; i++) LIN(HB.bicho[0] - 60 + i * 30, HB.piso, HB.bicho[0] - 60 + i * 30 + (i % 2 ? 6 : -6), HB.piso - 34, 8, activas.atrapado.c || "250;205;90", 230);
  if (hayBicho && activas.aturdido) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.09; EST(HB.bicho[0] + Math.cos(a) * 40, cab - 6 + Math.sin(a) * 10, 5, 10, 4.5, t * 200, "255;230;60", 255); }
  if (hayBicho && (activas.menos || activas.desarmado)) { const y = cab - 22 + Math.sin(t * 5) * 4, x = HB.bicho[0] + 55; RA(x - 4, y - 14, x + 4, y + 4, "230;40;40"); EST(x, y + 8, 3, 12, 6, 90, "230;40;40", 255); }
  if (activas.escudo && efectosSpr.length) pieza("escudo", ab[0], ab[1] - 20, 50 + 2 * Math.sin(t * 4), 0, "150;220;255", "255;255;255", 150); // burbuja de panal (dibujo)
  else if (activas.escudo) { C(ab[0], ab[1] - 20, 105, "150;220;255", 45); for (let i = 0; i < 16; i++) { const a = i * 0.3927 + t * 0.6; EST(ab[0] + Math.cos(a) * 105, ab[1] - 20 + Math.sin(a) * 105, 6, 9, 8, 30, "170;230;255", 120 + 60 * Math.sin(t * 4 + i)); } }
  if (activas.cura) for (let i = 0; i < 4; i++) { const k = (t * 0.9 + i / 4) % 1, x = ab[0] - 60 + i * 40, y = ab[1] + 20 - k * 120; RA(x - 9, y - 3, x + 9, y + 3, "90;230;90", 230 * (1 - k)); RA(x - 3, y - 9, x + 3, y + 9, "90;230;90", 230 * (1 - k)); }
  if (activas.abejaAtk || activas.abejaVel) ELIabajo(ab[0], HB.piso, 150 + 12 * Math.sin(t * 6), 34, activas.abejaVel && !activas.abejaAtk ? "120;220;255" : "255;110;60", 130);
  if (activas.invulnerable) { if (dib("burbuja_dorada")) pieza("burbuja_dorada", ab[0], ab[1] - 20, 36 + 2 * Math.sin(t * 8), 0, "255;220;80", "255;255;230", 140); else C(ab[0], ab[1] - 20, 110 + 6 * Math.sin(t * 8), "255;220;80", 70); }
  if (j.clon && j.clon.resta > 0 && an.clonPies) { // Abeja Espejo: escudo compartido y vida del clon
    const P = an.clonPies, ap = an.clonAparece || 1;
    if (j.clon.escudo > 0) pieza("escudo", P[0], P[1] - 75 * TAM_ABEJA, 42 + 2 * Math.sin(t * 4), 0, "150;220;255", "255;255;255", 150 * ap);
    if (j.clon.hpMax > 0) { const k = Math.max(0, j.clon.hp / j.clon.hpMax), y = P[1] - 160 * TAM_ABEJA; barraVida("clon", P[0], y, 80, 11, k, BARRA.celeste, BARRA.celesteClaro, 255 * ap); }
  }
  if (activas.carga) pieza("luna", ab[0], ab[1] - 150, 12, 0, "230;40;60", "255;170;170", 220);
}
// lo que no se usó del dibujo de efectos, oculto
for (let i = efectoUsado; i < efectosSpr.length; i++) U.mostrar(efectosSpr[i], false);
// Chispas de la muerte del monstruo
an.chispas.forEach(function (c) { c.edad += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 600 * dt; });
an.chispas = an.chispas.filter(function (c) { return c.edad < 0.5; });
an.chispas.forEach(function (c) { const r = 7 * (1 - c.edad / 0.5) + 2; C(c.x, c.y, r, o.jefe ? "255;120;90" : "150;235;110", 255 * (1 - c.edad / 0.5)); });
// Restos del monstruo: huesos y calavera giran, rebotan y se desvanecen; las monedas rebotan y vuelan al oro
an.restos.forEach(function (r) {
  r.edad += dt;
  if (r.tipo === "moneda" && r.edad > MOV.monedaVuela) { // vuela al contador de oro (arriba a la izquierda)
    const k = Math.min(1, (r.edad - MOV.monedaVuela) / 0.35);
    if (!r.desde) r.desde = [r.x, r.y];
    r.x = r.desde[0] + (78 - r.desde[0]) * k * k; r.y = r.desde[1] + (150 - r.desde[1]) * k * k;
    if (k >= 1) r.edad = 99;
    return;
  }
  r.x += r.vx * dt; r.y += r.vy * dt; r.vy += MOV.restosGravedad * dt; r.a += r.va * dt;
  if (r.y > MOV.piso && r.vy > 0) { r.y = MOV.piso; r.vy *= -MOV.reboteRestos; r.vx *= 0.6; r.va *= 0.5; } // rebota en el piso
});
// Colmenitas (pedido de Macarena): las colmenas que suelta la oleada caen donde murió el bicho, rebotan en el piso
// y después vuelan a la colmena grande de abajo (se suman a los taps). Dibujo = la colmena grande en chiquito.
{
  const cc = j.colmenasCaidas || { n: 0, vez: 0 };
  if (an.vezColmenas === undefined) an.vezColmenas = cc.vez; // al cargar no repite las viejas
  if (!an.colmenitas) an.colmenitas = [];
  if (cc.vez !== an.vezColmenas) {
    an.vezColmenas = cc.vez;
    for (let i = 0; i < cc.n; i++) {
      const ang = -Math.PI / 2 + (cc.n > 1 ? (i / (cc.n - 1) - 0.5) * 1.4 : 0) + (Math.random() - 0.5) * 0.3, v = 380 + Math.random() * 80;
      an.colmenitas.push({ x: an.posX - 10 + (Math.random() - 0.5) * 20, y: PIE + (an.dyFrente || 0) - 64 * TAM_BICHO, vx: Math.cos(ang) * v * 0.7 - 40, vy: Math.sin(ang) * v, edad: -i * 0.08 });
    }
  }
  const sprs = runtimeScene.getObjects("SprMiniColmena") || [];
  an.colmenitas.forEach(function (c) {
    c.edad += dt;
    if (c.edad < 0) return;
    if (c.edad > MOV.colmenitaVuela) { // vuela a la colmena grande
      if (!c.desde) c.desde = [c.x, c.y];
      const k = Math.min(1, (c.edad - MOV.colmenitaVuela) / MOV.colmenitaViaje), kk = suave(k);
      c.x = c.desde[0] + (360 - c.desde[0]) * kk; c.y = c.desde[1] + (1090 - c.desde[1]) * kk - Math.sin(Math.PI * k) * 120;
      c.tam = 1 - 0.35 * k;
      if (k >= 1) c.listo = true;
      return;
    }
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += MOV.restosGravedad * dt;
    if (c.y > MOV.piso - 18 && c.vy > 0) { c.y = MOV.piso - 18; c.vy *= -MOV.reboteRestos; c.vx *= 0.5; }
  });
  an.colmenitas = an.colmenitas.filter(function (c) { return !c.listo; }).slice(-sprs.length || undefined);
  sprs.forEach(function (sp, i) {
    const c = an.colmenitas[i];
    U.mostrar(sp, !!c && c.edad >= 0);
    if (!c || c.edad < 0) return;
    const late = c.edad < MOV.colmenitaVuela ? 1 + 0.08 * Math.sin(c.edad * 14) : 1;
    const e = MOV.colmenitaTam / 440 * (c.tam || 1) * late;
    sp.setScale(e); sp.setX(c.x - 220 * e); sp.setY(c.y - 180 * e);
  });
}
an.restos = an.restos.filter(function (r) { return r.edad < (r.tipo === "moneda" ? MOV.monedaVuela + 0.4 : MOV.restosDur); });
an.restos.forEach(function (r) {
  const op = r.tipo === "moneda" ? 255 : 255 * Math.min(1, (MOV.restosDur - r.edad) / 0.35);
  if (r.tipo === "moneda") { CA(r.x, r.y, 9, "150;90;10", op); CA(r.x, r.y, 7, "255;200;40", op); CA(r.x - 2, r.y - 2, 2.5, "255;250;200", op); return; }
  if (r.tipo === "calavera") {
    CA(r.x, r.y, 13, "70;55;45", op); CA(r.x, r.y, 11.5, "250;245;230", op);       // cráneo
    CA(r.x + 2, r.y + 10, 7, "70;55;45", op); CA(r.x + 2, r.y + 10, 5.5, "240;232;215", op); // mandíbula
    const dx = Math.cos(r.a) * 4.5, dy = Math.sin(r.a) * 1.5;
    CA(r.x - dx, r.y - 1 - dy, 3.5, "40;30;30", op); CA(r.x + dx, r.y - 1 + dy, 3.5, "40;30;30", op); // ojos
    return;
  }
  // hueso: un palito de círculos con dos bolitas en cada punta, girando
  const c = Math.cos(r.a), sn = Math.sin(r.a), L = 13;
  [["70;55;45", 1.5], ["250;245;230", 0]].forEach(function (capa) {
    const g = capa[1];
    for (let k = -2; k <= 2; k++) CA(r.x + c * L * k / 2.5, r.y + sn * L * k / 2.5, 3 + g, capa[0], op);
    [-1, 1].forEach(function (lado) {
      const px = r.x + c * L * lado, py = r.y + sn * L * lado;
      CA(px - sn * 3.5, py + c * 3.5, 4 + g, capa[0], op); CA(px + sn * 3.5, py - c * 3.5, 4 + g, capa[0], op);
    });
  });
});
U.mostrar(obj("TxtMonstruo"), false); // las vidas ahora son barras sobre cada uno (estilo LoM)
// Números de daño estilo Legend of Mushroom (pedido de Macarena con video de referencia): cada uno tiene su columna
// sobre la cabeza (abeja, clon, bicho de adelante, los de atrás). Salen grandes, se achican, suben despacio apilándose
// (el más nuevo abajo) y se desvanecen. Daño a los bichos: blanco; crítico: rojo grande; habilidades: dorado en cursiva.
// Daño que recibe la abeja: rojo. Sobre el que ataca aparecen las palabras "Combo" y "Contraataque" (marrón dorado con
// borde claro, como LoM); "Esquiva", "Aturdido" y las curaciones (+verde) salen sobre quien le pasa.
{
  const N = NUM;
  estado.numeros = estado.numeros || [];
  const cabeza = an.cabezaBicho || { x: an.posX, y: 300 };
  const col = function (clave, atras) {
    if (clave === "abeja") return { x: 190, y: PIE - 182 * TAM_ABEJA - 20 };
    if (clave === "clon" && an.clonPies) return { x: an.clonPies[0], y: an.clonPies[1] - 180 };
    if (clave === "clon") return { x: 190, y: PIE - 182 * TAM_ABEJA - 20 };
    if (atras) return { x: (an.xCola && an.xCola[atras] ? an.xCola[atras] - an.posX + cabeza.x : cabeza.x + MOV.colaPaso * atras) + 10, y: (an.cabezaCola && an.cabezaCola[atras] !== undefined ? an.cabezaCola[atras] : PIE - 140 * TAM_BICHO) - 18 }; // sobre su barra, a la altura de su fila
    return { x: cabeza.x, y: cabeza.y - 14 };
  };
  const nuevo = function (clave, atras, texto, estilo, tipo) {
    const c = clave + (atras ? atras : "");
    if (estilo.palabra && estado.numeros.some(function (n) { return n.col === c && n.texto === texto && n.edad < N.repetida; })) return; // no repetir la misma palabra encimada
    const b = col(clave, atras);
    estado.numeros.push({ col: c, texto: texto, est: estilo, tipo: tipo || "", edad: 0, x: b.x + (Math.random() - 0.5) * N.mezcla, base: b.y, y: b.y });
  };
  const palabraDe = { combo: "COMBO", contra: "CONTRAATAQUE" }; // todas en mayúsculas (Agustin 19-dic)
  // El número de daño sale arriba del que RECIBE (Agustin 19-dic) y las palabras "Crítico", "Combo" y "Contraataque",
  // arriba del que pega (la abeja o el clon).
  llegadas.forEach(function (gp) {
    const hab = gp.tipo === "habilidad" || gp.tipo === "poder", quien = gp.tipo === "clon" ? "clon" : "abeja";
    let est = N.estilos[gp.tipo] || N.estilos.abeja;
    if (gp.crit) est = hab ? N.estilos.criticoHab : N.estilos.critico;
    nuevo("bicho", gp.atras || 0, completo(gp.dano), est, gp.tipo);
    if (gp.crit || gp.tipo === "critico") nuevo(quien, 0, "CRÍTICO", N.estilos.palabraCritico);
    if (!gp.atras && palabraDe[gp.clase] && (gp.tipo === "abeja" || gp.tipo === "critico")) nuevo(quien, 0, palabraDe[gp.clase], N.estilos.palabra);
  });
  // lo que le pasa a la abeja y a los bichos (core: j.avisos); el daño sale cuando el bicho la embiste
  an.avisos = an.avisos || [];
  j.avisos.splice(0).slice(-8).forEach(function (a) { a.espera = a.dano !== undefined ? N.retrasoRecibido : 0; an.avisos.push(a); });
  an.avisos = an.avisos.filter(function (a) {
    a.espera -= dt;
    if (a.espera > 0) return true;
    if (!enPelea && !muriendo) return false;
    const quien = a.quien === "bicho" ? "bicho" : a.quien;
    if (a.esquiva) nuevo(quien, 0, "ESQUIVA", N.estilos.esquiva);
    else if (a.aturde) nuevo(quien, 0, "ATURDIDO", N.estilos.aturdido);
    else if (a.cura !== undefined) nuevo(quien, 0, "+" + completo(a.cura), N.estilos.cura);
    else {
      // el daño que hace el bicho sale arriba de la abeja (la que recibe); sus palabras, arriba del bicho
      nuevo(quien, 0, completo(a.dano), a.crit ? N.estilos.recibidoCritico : N.estilos.recibido, "recibido");
      if (a.crit) nuevo("bicho", 0, "CRÍTICO", N.estilos.palabraCritico);
      if (palabraDe[a.clase]) nuevo("bicho", 0, palabraDe[a.clase], N.estilos.palabra);
    }
    return false;
  });
  estado.numeros.forEach(function (n) { n.edad += dt; });
  estado.numeros = estado.numeros.filter(function (n) { return n.edad < N.dur; });
  // apilar: por columna, el más nuevo abajo y cada uno de los viejos por lo menos "alto" más arriba que el de abajo
  const porCol = {};
  estado.numeros.forEach(function (n) { (porCol[n.col] = porCol[n.col] || []).push(n); });
  const visibles = [];
  Object.keys(porCol).forEach(function (c) {
    const lista = porCol[c].sort(function (a, b) { return a.edad - b.edad; }).slice(0, N.porColumna);
    let techo = Infinity;
    lista.forEach(function (n) {
      const media = n.est.tam * N.separa / 2; // media altura (con el borde)
      const meta = Math.min(n.base - n.edad * N.sube, techo - media);
      n.y = n.edad < dt * 1.5 ? meta : Math.min(n.y + (meta - n.y) * Math.min(1, dt * N.suave), techo - media * 0.8);
      techo = n.y - media;
      visibles.push(n);
    });
  });
  visibles.sort(function (a, b) { return b.edad - a.edad; }); // los más nuevos se dibujan arriba de los viejos
  const textos = U.todos(runtimeScene, "TxtDano");
  // Palabras (CRÍTICO, COMBO...): con dibujo si está; si no, con texto
  const palabras = runtimeScene.getObjects("SprPalabra") || [];
  const animPalabra = { "CRÍTICO": "critico", "COMBO": "combo", "CONTRAATAQUE": "contraataque", "ESQUIVA": "esquiva", "ATURDIDO": "aturdido" };
  let usadas = 0;
  // Números: dibujos de dígitos (blanco y rojo); las comas y letras (K, M...) van con texto chico al lado
  const sprNum = runtimeScene.getObjects("SprNum") || [], letras = U.todos(runtimeScene, "TxtDanoLetra");
  let usadosNum = 0, usadasLetra = 0;
  textos.forEach(function (t, i) {
    const n = visibles[i];
    U.mostrar(t, !!n && (enPelea || muriendo));
    if (!n) return;
    const e = n.est;
    const anim = animPalabra[n.texto];
    if (anim && usadas < palabras.length) {
      const sp = palabras[usadas++];
      U.mostrar(t, false);
      U.mostrar(sp, enPelea || muriendo);
      if (sp.__anim !== anim) { sp.__anim = anim; sp.setAnimationName(anim); }
      const popP = 1 + N.pop * Math.max(0, 1 - n.edad / N.popDur), esc = e.tam * popP * N.altoPalabra / 64;
      sp.setScale(esc);
      const finP = N.dur * N.desvanece;
      if (sp.setOpacity) sp.setOpacity(n.edad > finP ? 255 * Math.max(0, 1 - (n.edad - finP) / (N.dur - finP)) : 255);
      const w = sp.getWidth ? sp.getWidth() : 200 * esc, h = sp.getHeight ? sp.getHeight() : 64 * esc;
      sp.setX(Math.round(n.x - w / 2)); sp.setY(Math.round(n.y - h / 2));
      return;
    }
    if (sprNum.length && /[0-9]/.test(n.texto) && !e.palabra) { // número con los dibujos de Gemini (Agustin 19-dic)
      U.mostrar(t, false);
      const rojo = e.color === N.estilos.critico.color, popN = 1 + N.pop * Math.max(0, 1 - n.edad / N.popDur);
      const esc = e.tam * popN * N.altoNumero / 64, finN = N.dur * N.desvanece;
      const op = n.edad > finN ? 255 * Math.max(0, 1 - (n.edad - finN) / (N.dur - finN)) : 255;
      const piezas = []; let ancho = 0;
      n.texto.split("").forEach(function (ch) {
        if (ch >= "0" && ch <= "9") {
          if (usadosNum >= sprNum.length) return;
          const sp = sprNum[usadosNum++], anim = (rojo ? "r" : "b") + ch;
          if (sp.__anim !== anim) { sp.__anim = anim; sp.setAnimationName(anim); }
          sp.setScale(esc); if (sp.setOpacity) sp.setOpacity(op); U.mostrar(sp, enPelea || muriendo);
          const w = (rojo ? ANCHO_NUM.r : ANCHO_NUM.b)[+ch] * esc; // ancho del dibujo (64 de alto)
          piezas.push([sp, w, true]); ancho += w - N.pegaNumero * esc;
        } else {
          if (usadasLetra >= letras.length) return;
          const tl = letras[usadasLetra++], tam = Math.round(e.tam * popN * 0.95);
          U.texto(tl, ch); U.ponerColor(tl, e.color);
          if (tl.setOutlineColor && tl.__borde !== e.borde) { tl.__borde = e.borde; tl.setOutlineColor(e.borde); }
          if (tl.setCharacterSize && tl.__tam !== tam) { tl.__tam = tam; tl.setCharacterSize(tam); }
          if (tl.setOpacity) tl.setOpacity(op); U.mostrar(tl, enPelea || muriendo);
          const w = tl.getWidth ? tl.getWidth() : tam * 0.55;
          piezas.push([tl, w, false, tam]); ancho += w;
        }
      });
      let x = n.x - ancho / 2;
      const alto = 64 * esc;
      piezas.forEach(function (pz) {
        if (pz[2]) { pz[0].setX(Math.round(x)); pz[0].setY(Math.round(n.y - alto / 2)); x += pz[1] - N.pegaNumero * esc; }
        else { pz[0].setX(Math.round(x)); pz[0].setY(Math.round(n.y + alto / 2 - pz[3] * 1.15)); x += pz[1]; }
      });
      return;
    }
    U.texto(t, n.texto);
    U.ponerColor(t, e.color);
    if (t.setOutlineColor && t.__borde !== e.borde) { t.__borde = e.borde; t.setOutlineColor(e.borde); }
    if (t.setItalic && t.__cursiva !== !!e.cursiva) { t.__cursiva = !!e.cursiva; t.setItalic(!!e.cursiva); }
    const pop = 1 + N.pop * Math.max(0, 1 - n.edad / N.popDur), tam = Math.round(e.tam * pop);
    if (t.setCharacterSize && t.__tam !== tam) { t.__tam = tam; t.setCharacterSize(tam); }
    const fin = N.dur * N.desvanece;
    if (t.setOpacity) t.setOpacity(n.edad > fin ? 255 * Math.max(0, 1 - (n.edad - fin) / (N.dur - fin)) : 255);
    const w = t.getWidth ? t.getWidth() : n.texto.length * tam * 0.55;
    t.setX(Math.round(n.x - w / 2)); t.setY(Math.round(n.y - tam * pop * 0.5));
  });
  for (let k = usadas; k < palabras.length; k++) U.mostrar(palabras[k], false);
  for (let k = usadosNum; k < sprNum.length; k++) U.mostrar(sprNum[k], false);
  for (let k = usadasLetra; k < letras.length; k++) U.mostrar(letras[k], false);
}

// =====================================================================
// FILA DE HABILIDADES: AUTO + 5 lugares
// =====================================================================
if (!obj("SprFondo")) R(0, 600, 720, 702, "50;36;24");
// AUTO (dibujo; apagado se ve gris y dice OFF)
const sprAuto = obj("SprAuto");
if (sprAuto) {
  const c = FILA(0);
  sprAuto.setScale(0.5); sprAuto.setX(c.x1); sprAuto.setY(c.y1);
  U.ponerColor(sprAuto, g.autoHabilidades ? "255;255;255" : "110;110;110");
  U.texto(btnAuto, g.autoHabilidades ? "" : "OFF");
  U.centrarEn(btnAuto, undefined, c.cx, c.y1 + 60);
  U.ponerColor(btnAuto, "255;255;255");
} else {
  U.texto(btnAuto, "AUTO\n" + (g.autoHabilidades ? "ON" : "OFF"));
  U.fondoBoton(pintor, btnAuto, true, g.autoHabilidades ? "255;209;26" : "200;200;200");
}
// Poder base: la abeja hasta elegir clase, después el ícono de la clase
const sprPoder = obj("SprPoder");
if (sprPoder) {
  const c = FILA(1), poder = ["abeja", "mago", "arquero", "espadachin"][g.clase] || "abeja";
  if (sprPoder.__poder !== poder) { sprPoder.__poder = poder; sprPoder.setAnimationName(poder); }
  sprPoder.setScale(0.5); sprPoder.setX(c.x1); sprPoder.setY(c.y1);
}
// Carga del poder: sombra redonda que se despeja y los segundos que faltan (igual que las habilidades)
{
  const c = FILA(1), carga = j.cargaPoder(), pod = j.poder(), tp = obj("TxtPoderCarga");
  const tapa = obj("DibujoFicha") || pintorArriba, cy = c.y1 + 40.5;
  if (pod && carga < 1 && !estado.verMejora && !estado.verAuto && !estado.verEvento && !comparando() && !j.eligiendo()) { // con una ventana abierta no se ve la espera (Agustin 19-dic)
    const rad = (g.clase || 0) === 0 ? 28.5 : 31, hasta = cy - rad + 2 * rad * (1 - carga);
    for (let y = cy - rad; y < hasta; y += 1) { // franjas de 1 px
      const yy = Math.min(y + 1, hasta), dy = Math.abs((y + yy) / 2 - cy), mitad = Math.sqrt(Math.max(0, rad * rad - dy * dy));
      if (mitad > 0) U.rect(tapa, c.cx - mitad, y, c.cx + mitad, yy, "0;0;0", 150);
    }
    if (tp) { U.centrarEn(tp, String(Math.ceil(pod.espera * (1 - carga) / (j.stats.energia || 1))), c.cx, cy); U.ponerColor(tp, "255;255;255"); }
  } else if (tp) U.texto(tp, "");
  // listo: se ve limpio, sin sombra ni segundos (nada por fuera del borde dorado, pedido de Agustin)
}
// Habilidades: "+" si el lugar está vacío (tocalo para equipar); si no, el ícono de la habilidad.
// La carga se ve sobre el mismo ícono (pedido de Macarena): una sombra que se va despejando y los segundos que faltan.
// Con AUTO apagado, cuando está lista se marca con un borde y se toca para usarla.
{
  const textos = U.todos(runtimeScene, "TxtHabilidad"), marcos = runtimeScene.getObjects("SprHabilidad") || [];
  const iconosFila = runtimeScene.getObjects("SprHabFila") || [], aros = runtimeScene.getObjects("SprHabAro") || [];
  const ICONO_ESC = 0.325; // el ícono (224) se achica para que su borde quede debajo del aro dorado del lugar
  aros.forEach(function (a) { U.mostrar(a, false); });
  const tapa = obj("DibujoFicha") || pintorArriba; // encima de los íconos
  const ventanaAbierta = !!estado.verMejora || !!estado.verAuto || !!estado.verEvento || comparando() || j.eligiendo();
  for (let i = 0; i < j.lugares("habilidades"); i++) {
    const h = HAB(i), r = i < j.lugaresAbiertos("habilidades") ? g.equipados.habilidades[i] : -1, t = textos[i], ic = iconosFila[i]; // cerrado = vacío ("+")
    const vacia = r === undefined || r < 0;
    let m = marcos[i];
    if (ic) {
      U.mostrar(ic, !vacia);
      if (!vacia) {
        const anim = "h" + (r < 9 ? "0" : "") + (r + 1);
        if (ic.__anim !== anim) { ic.__anim = anim; ic.setAnimationName(anim); }
        // el ícono va adentro del aro dorado del lugar (habilidad_aro.png, encima): así no sobresale del borde (pedido de Agustin)
        const LADO_IC = 224 * ICONO_ESC; ic.setScale(ICONO_ESC); ic.setX(h.cx - LADO_IC / 2); ic.setY(h.y1 + 40 - LADO_IC / 2);
        const aro = aros[i]; if (aro) { U.mostrar(aro, true); aro.setScale(0.5); aro.setX(h.x1); aro.setY(h.y1); }
        U.mostrar(m, false); m = null; // el ícono reemplaza al marco redondo
        const carga = j.cargaHabilidad(i), hab = A.BALANCE.habilidades[r];
        if (carga < 1 && !ventanaAbierta) {
          // sombra redonda (en franjas) que se va despejando de arriba hacia abajo a medida que carga
          const cy = h.y1 + 40, rad = 28.5, hasta = cy - rad + 2 * rad * (1 - carga); // adentro del aro dorado
          for (let y = cy - rad; y < hasta; y += 1) { // franjas de 1 px: la sombra llena todo el círculo (pedido de Agustin)
            const yy = Math.min(y + 1, hasta), dy = Math.abs((y + yy) / 2 - cy), mitad = Math.sqrt(Math.max(0, rad * rad - dy * dy));
            if (mitad > 0) U.rect(tapa, h.cx - mitad, y, h.cx + mitad, yy, "0;0;0", 150);
          }
          const faltan = Math.ceil(hab.enfriamiento * (1 - carga) / (j.stats.energia || 1));
          if (t && t.setCharacterSize && t.__tam !== 30) { t.__tam = 30; t.setCharacterSize(30); }
          U.centrarEn(t, String(faltan), h.cx, h.y1 + 40); U.ponerColor(t, "255;255;255");
        } else U.texto(t, "");
        // lista: se ve limpia, sin sombra ni segundos (sin aro amarillo: Agustin no quiere nada por fuera del borde dorado)
        continue;
      }
    }
    if (m) {
      U.mostrar(m, true);
      if (m.__anim !== (vacia ? "mas" : "marco")) { m.__anim = vacia ? "mas" : "marco"; m.setAnimationName(m.__anim); }
      m.setScale(0.5); m.setX(h.x1); m.setY(h.y1);
    }
    if (vacia) {
      if (!m) R(h.x1, h.y1, h.x2, h.y2, "90;75;60");
      U.texto(t, m ? "" : "vacío"); U.ponerColor(t, "170;160;150");
      continue;
    }
    const carga = j.cargaHabilidad(i), hab = A.BALANCE.habilidades[r], nombre = hab.corto, rareza = hab.rareza;
    if (m) {
      if (m.setOpacity) m.setOpacity(carga >= 1 ? 255 : 210);
      R(h.x1 + 8, h.y2 + 3, h.x2 - 8, h.y2 + 9, "0;0;0", 200);
      R(h.x1 + 8, h.y2 + 3, h.x1 + 8 + (h.x2 - h.x1 - 16) * carga, h.y2 + 9, carga >= 1 ? "255;230;80" : "120;200;255");
      U.centrarEn(t, nombre, h.cx, (h.y1 + h.y2) / 2);
      U.ponerColor(t, U.COLORES_GACHA[rareza]);
    } else {
      R(h.x1, h.y1, h.x2, h.y2, U.COLORES_GACHA[rareza]);
      R(h.x1, h.y1, h.x2, h.y1 + (h.y2 - h.y1) * (1 - carga), "0;0;0", 150);
      U.texto(t, nombre); U.ponerColor(t, "0;0;0");
    }
    if (carga >= 1 && !g.autoHabilidades) R(h.x1 - 4, h.y2 + 2, h.x2 + 4, h.y2 + 10, "255;255;255"); // lista: tocala
  }
}

// =====================================================================
// PANEL DE EQUIPO (izquierda; la zona de la derecha queda libre)
// =====================================================================
{
  const sprPanel = obj("SprPanel");
  const casillas = runtimeScene.getObjects("SprCasilla") || [], iconos = runtimeScene.getObjects("SprIcono") || [];
  const textos = runtimeScene.getObjects("TxtEspacio") || [];
  if (sprPanel) { sprPanel.setScale(1); sprPanel.setX(0); sprPanel.setY(PANEL.y); } // panel + madera de abajo (720x578)
  else R(PANEL.x, PANEL.y, PANEL.x + 1244 * PANEL.escX, PANEL.y + 667 * PANEL.esc, "235;222;190");
  // espacio de equipo (índice de la planilla) de cada casillero, o -1 si es de un sistema futuro
  const espacioDe = CASILLAS.map(function (c) {
    return A.BALANCE.equipo.findIndex(function (e) { return sinTilde(e.nombre) === c[0]; });
  });
  let nTexto = 0;
  CASILLAS.forEach(function (c, k) {
    const centro = centroCasilla(c), x1 = centro.x - LADO / 2, y1 = centro.y - LADO / 2;
    const esp = espacioDe[k], it = esp >= 0 ? g.equipo[esp] : null;
    const color = it ? U.COLORES_RAREZA[it.rareza % U.COLORES_RAREZA.length] : "255;255;255";
    const cas = casillas[k], ico = iconos[k];
    if (cas) { cas.setScale(PANEL.esc); cas.setX(x1); cas.setY(y1); U.ponerColor(cas, color); }
    else R(x1, y1, x1 + LADO, y1 + LADO, it ? color : "215;200;170");
    const conDibujo = esp >= 0 && ponerEquipo(esp, it, centro.x, centro.y - 5, LADO * 0.86); // dibujo del ítem puesto
    if (ico) U.mostrar(ico, !conDibujo);
    if (ico && !conDibujo) {
      if (ico.__icono !== c[0]) { ico.__icono = c[0]; ico.setAnimationName(c[0]); }
      const e = PANEL.esc * 0.8;
      ico.setScale(e); ico.setX(centro.x - 72 * e); ico.setY(centro.y - 72 * e - (it ? 8 : 0));
      if (ico.setOpacity) ico.setOpacity(it ? 255 : esp >= 0 ? 150 : 70);
    }
    if (esp >= 0) {
      const t = textos[nTexto++];
      if (!t) return;
      const d = A.BALANCE.equipo[esp];
      U.texto(t, it ? "Nv " + it.nivel : (ico ? "" : d.nombre)); // como LoM: el casillero muestra el nivel
      t.setX(x1 + 6); t.setY(y1 + LADO - 24);
      U.ponerColor(t, "255;255;255");
    }
  });
}

// Ítem nuevo de la colmena: ventana Comparar equipo (como LoM), o la ventanita vieja si no está el dibujo
mirarLampara(); // por si el ítem salió con un toque de este mismo cuadro
const item = hayItem();
const nombreAtrCmp = function (cod) {
  if (cod === "velItem") return "Vel. ATK";
  const at = (A.BALANCE.atributos || []).find(function (x) { return x.codigo === cod; });
  return at ? at.nombre : cod;
};
{
  const ventana = obj("SprVentanaComparar"), ver = !!ventana && comparando() && !eligiendo && !estado.verAuto;
  const cintas = runtimeScene.getObjects("TxtCmpCinta") || [], nombres = runtimeScene.getObjects("TxtCmpNombre") || [];
  const etqs = runtimeScene.getObjects("TxtCmpEtiqueta") || [], vals = runtimeScene.getObjects("TxtCmpValor") || [];
  const casillas = runtimeScene.getObjects("SprCmpCasilla") || [], iconos = runtimeScene.getObjects("SprCmpIcono") || [];
  const flechas = runtimeScene.getObjects("SprCmpFlecha") || []; const niveles = runtimeScene.getObjects("TxtCmpNivel") || [];
  [ventana, obj("SprCmpNuevo"), obj("SprCmpEspadas"), obj("TxtCmpPoder")].concat(cintas, nombres).forEach(function (o) { U.mostrar(o, ver); });
  etqs.concat(vals, casillas, iconos, flechas, niveles).forEach(function (o) { U.mostrar(o, false); });
  if (ventana && !ver) [obj("TxtItemNuevo"), obj("TxtItemActual"), btnEquipar, btnDescartar].forEach(function (o) { U.mostrar(o, false); });
  if (!ver) { ponerEquipo(10, null); ponerEquipo(11, null); }
  if (ver) {
    const n = g.itemNuevo, actual = g.equipo[n.espacio], d = A.BALANCE.equipo[n.espacio];
    U.rect(pintorArriba, 0, 0, 720, 1280, "0;0;0", 140); // oscurece lo de atrás
    ventana.setScale(AVE.esc); ventana.setX(AVE.x); ventana.setY(AVE.y);
    const fmtExtra = function (x) { return x.codigo === "velItem" ? String(Math.round(x.valor * 100) / 100).replace(".", ",") : String(Math.round(x.valor * 1000) / 10).replace(".", ",") + "%"; };
    const filas = function (it) { // [etiqueta, texto, número para comparar o null]
      if (!it) return [];
      return [["Vida", f(it.hp || 0), it.hp || 0], ["ATK", f(it.atk || 0), it.atk || 0], ["Defensa", f(it.def || 0), it.def || 0]]
        .concat((it.extras || []).map(function (x) { return [nombreAtrCmp(x.codigo), fmtExtra(x), x.codigo === "velItem" ? x.valor : null]; }));
    };
    let fe = 0, fv = 0, ff = 0;
    [actual, n].forEach(function (it, lado) {
      const caja = CMP.caja[lado], ic = CMP.icono[lado], ci = CMP.cinta[lado];
      // cinta: "Equipamiento actual" arriba; abajo la cinta roja NUEVO con la diferencia de poder
      if (lado === 0) U.centrarEn(cintas[0], "Equipamiento actual", (ci.x1 + ci.x2) / 2 - 10, (ci.y1 + ci.y2) / 2);
      else {
        const nuevo = obj("SprCmpNuevo");
        if (nuevo) { nuevo.setScale(1); nuevo.setX(ci.x1 - 6); nuevo.setY((ci.y1 + ci.y2) / 2 - 47); }
        U.centrarEn(cintas[1], "NUEVO", (ci.x1 + ci.x2) / 2 - 30, (ci.y1 + ci.y2) / 2);
        if (cintas[1]) U.ponerColor(cintas[1], "255;230;90");
        const dif = (n.valor || 0) - (actual ? actual.valor || 0 : 0), sube = dif >= 0;
        const fl = flechas[ff++], pod = obj("TxtCmpPoder"), esp = obj("SprCmpEspadas");
        const x0 = ci.x2 + 10, cy = (ci.y1 + ci.y2) / 2;
        if (fl) { U.mostrar(fl, true); const an = sube ? "sube" : "baja"; if (fl.__anim !== an) { fl.__anim = an; fl.setAnimationName(an); } fl.setScale(0.45); fl.setX(x0); fl.setY(cy - 18); }
        U.texto(pod, (sube ? "+" : "−") + f(Math.abs(dif)));
        if (pod) { U.ponerColor(pod, sube ? "90;200;40" : "220;50;40"); const a = pod.getAABB(); pod.setX(x0 + 34); pod.setY(cy - (a.max[1] - a.min[1]) / 2); if (esp) { esp.setScale(0.45); esp.setX(a.max[0] + (x0 + 34 - a.min[0]) + 6); esp.setY(cy - 18); } }
      }
      // ícono: casilla del color de la rareza + silueta de la pieza
      const cas = casillas[lado], ico = iconos[lado], cx = (ic.x1 + ic.x2) / 2, cyI = (ic.y1 + ic.y2) / 2, lado2 = ic.x2 - ic.x1 - 10;
      if (it) {
        if (cas) { U.mostrar(cas, true); cas.setScale(lado2 / 150); cas.setX(cx - lado2 / 2); cas.setY(cyI - lado2 / 2); U.ponerColor(cas, U.COLORES_RAREZA[it.rareza % U.COLORES_RAREZA.length]); }
        else U.rect(obj("DibujoFicha") || pintorArriba, cx - lado2 / 2, cyI - lado2 / 2, cx + lado2 / 2, cyI + lado2 / 2, U.COLORES_RAREZA[it.rareza % U.COLORES_RAREZA.length]);
      }
      const conDibujo = ponerEquipo(10 + lado, it, cx, cyI - 4, lado2 * 0.92);
      if (ico && !conDibujo) {
        U.mostrar(ico, true);
        const nom = sinTilde(d.nombre); if (ico.__icono !== nom) { ico.__icono = nom; ico.setAnimationName(nom); }
        const e = lado2 * 0.8 / 144; ico.setScale(e); ico.setX(cx - 72 * e); ico.setY(cyI - 72 * e);
        if (ico.setOpacity) ico.setOpacity(it ? 255 : 120);
      }
      if (it && niveles[lado]) { // "Nv N" abajo del ícono, como el Lv de LoM
        U.mostrar(niveles[lado], true);
        U.centrarEn(niveles[lado], "Nv " + it.nivel, cx, ic.y2 - 12);
        U.rect(obj("DibujoFicha") || pintorArriba, cx - 30, ic.y2 - 24, cx + 30, ic.y2 - 2, "40;25;15", 170);
      }
      // nombre: [Rareza] Nombre  Nv N, del color de la rareza
      const nom = nombres[lado], x1 = caja.x1 + 16, x2 = caja.x2 - 50;
      U.texto(nom, it ? (it.nombre || d.nombre) + " [" + A.BALANCE.rarezas[it.rareza].nombre + "]" : d.nombre + " (vacío)");
      if (nom) { nom.setX(x1); nom.setY(caja.y1 + 12); const c = it ? U.COLORES_RAREZA[it.rareza % U.COLORES_RAREZA.length] : "150;130;110"; U.ponerColor(nom, c.split(";").map(function (v) { return Math.round(v * 0.75); }).join(";")); }
      // filas: etiqueta a la izquierda, valor a la derecha; en el nuevo, flecha si sube o baja contra el actual
      const fa = filas(actual);
      filas(it).forEach(function (fl, k) {
        const y = caja.y1 + 56 + k * 30, te = etqs[fe++], tv = vals[fv++];
        if (te) { U.mostrar(te, true); U.texto(te, fl[0]); te.setX(x1); te.setY(y); }
        if (tv) { U.mostrar(tv, true); U.texto(tv, fl[1]); const a = tv.getAABB(); tv.setX(x2 - (a.max[0] - a.min[0])); tv.setY(y); }
        if (lado === 1 && fl[2] !== null) {
          const otra = fa.find(function (q) { return q[0] === fl[0]; }), antes = otra ? otra[2] || 0 : 0;
          const ar = flechas[ff++];
          if (ar && fl[2] !== antes) {
            U.mostrar(ar, true); const an = fl[2] > antes ? "sube" : "baja";
            if (ar.__anim !== an) { ar.__anim = an; ar.setAnimationName(an); }
            ar.setScale(0.36); ar.setX(x2 + 8); ar.setY(y - 1);
          }
        }
      });
    });
    // botones del dibujo: Vender (rojo, con el oro) y Equipar (verde)
    U.centrarEn(btnDescartar, "Vender  +" + f(j.oroAlDescartar(n)), (CMP.vender.x1 + CMP.vender.x2) / 2, (CMP.vender.y1 + CMP.vender.y2) / 2 - 3);
    U.centrarEn(btnEquipar, "Equipar", (CMP.equipar.x1 + CMP.equipar.x2) / 2, (CMP.equipar.y1 + CMP.equipar.y2) / 2 - 3);
    U.ponerColor(btnDescartar, "255;255;255"); U.ponerColor(btnEquipar, "255;255;255");
    U.mostrar(btnDescartar, true); U.mostrar(btnEquipar, true);
    U.mostrar(obj("TxtItemNuevo"), false); U.mostrar(obj("TxtItemActual"), false);
  }
}
if (!obj("SprVentanaComparar")) {
[obj("TxtItemNuevo"), obj("TxtItemActual"), btnEquipar, btnDescartar].forEach(function (x) { U.mostrar(x, item && !eligiendo && !estado.verAuto); });
if (item && !eligiendo && !estado.verAuto) {
  const n = g.itemNuevo, actual = g.equipo[n.espacio];
  const describir = function (titulo, it, espacio) {
    if (!it) return titulo + "\n" + A.BALANCE.equipo[espacio].nombre + "\n(vacío)";
    const e = A.BALANCE.equipo[it.espacio];
    // Como LoM: Vida, ATK y Defensa, y abajo los extras
    const nombreAtr = function (cod) {
      if (cod === "velItem") return "Vel. ATK";
      const at = (A.BALANCE.atributos || []).find(function (x) { return x.codigo === cod; });
      return at ? at.nombre : cod;
    };
    const extras = (it.extras || []).map(function (x) {
      return nombreAtr(x.codigo) + " +" + (x.codigo === "velItem" ? String(Math.round(x.valor * 100) / 100).replace(".", ",") : String(Math.round(x.valor * 1000) / 10).replace(".", ",") + "%");
    });
    // Como LoM: [rareza] nombre, Vida/ATK/DEF (+ Vel. ATK del arma) y los extras al azar debajo de una línea
    const fijos = extras.filter(function (t, k) { return it.extras[k].codigo === "velItem"; });
    const azarosos = extras.filter(function (t, k) { return it.extras[k].codigo !== "velItem"; });
    return titulo + "\n[" + A.BALANCE.rarezas[it.rareza].nombre + "] " + (it.nombre || e.nombre) + "  Nv " + it.nivel +
      "\nVida +" + f(it.hp || 0) + "  ATK +" + f(it.atk || 0) + "  DEF +" + f(it.def || 0) +
      (fijos.length ? "\n" + fijos.join("\n") : "") +
      (azarosos.length ? "\n────────\n" + azarosos.join("\n") : "") + "\nPoder " + f(it.valor);
  };
  U.rect(pintorArriba, 0, 702, 720, 1057, "40;30;20");
  U.rect(pintorArriba, 32, 714, 352, 930, U.COLORES_RAREZA[n.rareza % U.COLORES_RAREZA.length], 90);
  U.rect(pintorArriba, 368, 714, 688, 930, actual ? U.COLORES_RAREZA[actual.rareza % U.COLORES_RAREZA.length] : "120;120;120", 60);
  U.texto(obj("TxtItemNuevo"), describir("NUEVO", n));
  U.texto(obj("TxtItemActual"), describir("EQUIPADO", actual, n.espacio));
  U.texto(btnEquipar, j.itemNuevoEsMejor() ? "Equipar (¡mejor!)" : "Equipar");
  U.texto(btnDescartar, "Descartar (+" + f(j.oroAlDescartar(n)) + " oro)");
  [[btnEquipar, "120;230;120"], [btnDescartar, "230;150;120"]].forEach(function (b) {
    const c = U.caja(b[0], 14);
    U.rect(pintorArriba, c.x1, c.y1, c.x2, c.y2, b[1]);
    U.ponerColor(b[0], "0;0;0");
  });
}
}

// =====================================================================
// ABAJO: mejorar colmena, la colmena, Auto
// =====================================================================
if (!obj("SprPanel")) R(0, 1057, 720, 1180, "60;44;30"); // si no, el fondo de madera
U.texto(btnMejorar, j.colmenaAlMaximo() ? "Colmena\nal máximo" : "Mejorar\ncolmena"); // abre la ventana Mejora de Colmena
U.fondoBoton(pintor, btnMejorar, j.puedeMejorar(), "120;200;255");
dibujarMision();
// Cartel de misión (como LoM: una misión a la vez, abajo a la izquierda). Cumplida: (10/10) en verde, el cartel late y se cobra tocándola.
// Al cobrar, el premio sube volando un ratito (estado.misionCobrada).
function dibujarMision() {
  const m = j.mision(), tm = obj("TxtMision"), tp = obj("TxtMisionProgreso"), tr = obj("TxtMisionPremio");
  const iconos = todos("SprMisionPremio"), tt = estado.tiempo || 0;
  [tm, tp, tr].forEach(function (o) { U.mostrar(o, !!m); });
  iconos.forEach(function (o) { U.mostrar(o, false); });
  const ponerIcono = function (o, premio, cx, cy, lado, op) {
    if (!o) return;
    if (o.__anim !== premio) { o.__anim = premio; o.setAnimationName(premio); }
    const n = MISION.tam[premio] || [224, 224], e = lado / Math.max(n[0], n[1]);
    U.mostrar(o, true); o.setScale(e); o.setX(cx - n[0] / 2 * e); o.setY(cy - n[1] / 2 * e);
    if (o.setOpacity) o.setOpacity(op === undefined ? 255 : op);
  };
  const c = estado.misionCobrada;
  if (c) { // premio cobrado: sube y se desvanece
    c.t += dt;
    const k = Math.min(1, c.t / MISION.vuelo);
    ponerIcono(iconos[1], c.premio, MISION.x2 - 52, MISION.y1 - 10 - 70 * k, 34, Math.round(255 * (1 - k * k)));
    if (k >= 1) estado.misionCobrada = null;
  }
  if (!m) return;
  const lista = j.misionCumplida(), late = lista ? 0.5 + 0.5 * Math.sin(tt * 6) : 0;
  R(MISION.x1, MISION.y1, MISION.x2, MISION.y2, lista ? "60;150;40" : "40;25;15", lista ? 200 + Math.round(40 * late) : 190);
  if (lista) R(MISION.x1, MISION.y1, MISION.x2, MISION.y1 + 3, "255;230;120", 160 + Math.round(90 * late));
  U.texto(tm, m.texto); tm.setX(MISION.x1 + 8); tm.setY(MISION.y1 + 3);
  U.texto(tp, "(" + j.progresoMision() + "/" + j.metaMision() + ")"); tp.setX(MISION.x1 + 8); tp.setY(MISION.y1 + 24); // cumplida: (10/10) en verde (Agustin: sin "¡Cobrar!")
  U.ponerColor(tp, lista ? "140;255;90" : "255;120;100");
  U.texto(tr, f(m.premioCantidad)); tr.setX(MISION.x2 - 62); tr.setY(MISION.y1 + 23);
  ponerIcono(iconos[0], m.premio, MISION.x2 - 78, MISION.y1 + 34, 30);
}
// Humo de miel sobre la colmena (como el humo de la lámpara de LoM): una columna que sale de la boca de la colmena y
// una nube ancha arriba donde flota el ítem; brillitos y gotas de miel que caen. Todo se mece mientras el ítem espera.
function dibujarHumoMiel() {
  const humos = runtimeScene.getObjects("SprHumoMiel") || [], brillos = runtimeScene.getObjects("SprBrilloMiel") || [];
  const gotas = runtimeScene.getObjects("SprGotaMiel") || [], cas = obj("SprHumoCasilla"), ico = obj("SprHumoIcono");
  const tt = estado.tiempo || 0, it = g.itemNuevo, conItem = !!it;
  const suave = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const pof = conItem ? 0 : L.pof / LAMP.pof; // sin ítem: solo la bocanada corta del Auto
  const visible = conItem || pof < 1;
  const crece = conItem ? suave(L.t / 0.35) : 1, abre = conItem ? suave((L.t - 0.2) / 0.35) : 0;
  const alfa = conItem ? 1 : 1 - pof;
  const nCol = 5;
  humos.forEach(function (h, i) {
    if (!visible || (!conItem && i >= nCol)) return U.mostrar(h, false);
    let x, y, e, a;
    if (i < nCol) { // columna: de la boca de la colmena hasta la nube, ondulando
      const s = i / (nCol - 1);
      if (s > crece + 0.01) return U.mostrar(h, false);
      const sube = conItem ? s : s * suave(pof * 1.6); // la bocanada del Auto sube y se desarma
      x = LAMP.cx + Math.sin(tt * 3 + i * 1.3) * 9 * sube;
      y = LAMP.boca - (LAMP.boca - LAMP.nube) * sube - (conItem ? 0 : 30 * pof);
      e = (0.3 + 0.14 * s) * (1 + 0.08 * Math.sin(tt * 4 + i)); a = 210 + 40 * s;
    } else { // nube de arriba: se abre a los costados y se ondula
      const k = i - nCol, n = humos.length - nCol, u = n > 1 ? k / (n - 1) * 2 - 1 : 0;
      if (abre <= 0) return U.mostrar(h, false);
      x = LAMP.cx + u * LAMP.ancho * abre + Math.sin(tt * 1.7 + k * 1.1) * 10;
      y = LAMP.nube - 10 * Math.cos(u * Math.PI / 2) + Math.sin(tt * 2.2 + k * 0.9) * 6 + 10 * Math.abs(u);
      e = (0.55 - 0.2 * Math.abs(u)) * (0.6 + 0.4 * abre) * (1 + 0.08 * Math.sin(tt * 2.6 + k));
      a = 250 - 70 * Math.abs(u);
    }
    const ex = i < nCol ? e : e * 1.35; U.mostrar(h, true); if (h.setScaleX) { h.setScaleX(ex); h.setScaleY(e); } else h.setScale(e); h.setX(x - 128 * ex); h.setY(y - 128 * e);
    if (h.setOpacity) h.setOpacity(Math.round(a * alfa));
  });
  // el ítem: sale de la colmena, sube con el humo y queda flotando arriba de la nube
  const sube = suave(L.t / 0.45), pop = L.t < 0.45 ? 0.6 + 0.4 * sube + 0.25 * Math.sin(sube * Math.PI) : 1;
  const ix = LAMP.cx + Math.sin(tt * 1.3) * 4, iy = LAMP.boca - (LAMP.boca - (LAMP.nube - 22)) * sube + (sube >= 1 ? Math.sin(tt * 2.4) * 5 : 0);
  const lado = 74 * pop;
  [cas, ico].forEach(function (o) { U.mostrar(o, conItem); });
  if (conItem) {
    const d = A.BALANCE.equipo[it.espacio], color = U.COLORES_RAREZA[it.rareza % U.COLORES_RAREZA.length];
    if (cas) { cas.setScale(lado / 150); cas.setX(ix - lado / 2); cas.setY(iy - lado / 2); U.ponerColor(cas, color); }
    const conDibujo = ponerEquipo(12, it, ix, iy - 3, lado * 0.92);
    U.mostrar(ico, !conDibujo);
    if (ico && !conDibujo) {
      const nom = sinTilde(d.nombre); if (ico.__icono !== nom) { ico.__icono = nom; ico.setAnimationName(nom); }
      const e = lado * 0.8 / 144; ico.setScale(e); ico.setX(ix - 72 * e); ico.setY(iy - 72 * e);
    }
  } else ponerEquipo(12, null);
  // brillitos que aparecen y se apagan alrededor de la nube
  brillos.forEach(function (b, i) {
    const per = 1.1 + i * 0.13, fase = (tt + i * 0.37) / per, ciclo = Math.floor(fase), p = fase - ciclo;
    if (!conItem || abre < 1) return U.mostrar(b, false);
    const azar = Math.abs(Math.sin(ciclo * 12.9898 + i * 78.233) * 43758.5453) % 1, azar2 = Math.abs(Math.sin(ciclo * 4.1 + i * 9.7) * 9631.7) % 1;
    const bx = LAMP.cx + (azar * 2 - 1) * (LAMP.ancho + 20), by = LAMP.nube - 40 + azar2 * 60, e = 0.42 * Math.sin(p * Math.PI);
    U.mostrar(b, true); b.setScale(Math.max(0.01, e)); b.setX(bx - 32 * e); b.setY(by - 32 * e);
    if (b.setAngle) b.setAngle(p * 90);
  });
  // gotas de miel que se escurren de la nube y caen hacia la colmena
  gotas.forEach(function (gt, i) {
    const per = 1.6, fase = (tt / per + i / gotas.length), p = fase - Math.floor(fase);
    if (!conItem || abre < 1) return U.mostrar(gt, false);
    const gx = LAMP.cx + [-70, 55, -25, 85][i % 4], gy = LAMP.nube + 18 + 70 * p * p, e = 0.36 * (p < 0.15 ? p / 0.15 : 1);
    U.mostrar(gt, true); gt.setScale(e); gt.setX(gx - 24 * e); gt.setY(gy - 32 * e);
    if (gt.setOpacity) gt.setOpacity(Math.round(255 * (p > 0.75 ? (1 - p) / 0.25 : 1)));
  });
}
// Colmena grande (el dibujo, o un rectángulo provisorio si falta)
{
  const activa = j.puedeTocarColmena(), conTaps = g.taps > 0 || hayItem(), sprColmena = obj("SprColmena");
  const base = obj("SprColmenaBase"), cartel = obj("SprColmenaCartel");
  // Pedestal con almohadón (581x274 a escala 0,26); la placa oscura lleva SOLO el número de taps
  const BASE = { x: 284, y: 1109, esc: 0.26 };
  if (base) { base.setScale(BASE.esc); base.setX(BASE.x); base.setY(BASE.y); }
  if (sprColmena) {
    // la colmena apoyada sobre el almohadón (late un poco cuando se puede tocar)
    const tt = estado.tiempo || 0, latido = activa ? 1 + 0.03 * Math.sin(tt * 5) : 1, esc = 0.24 * latido;
    const apoyo = base ? BASE.y + 26 : 1176;
    // sacudida al salir un ítem (se aplasta, se estira y se bambolea) y, mientras el ítem espera, se mece despacito
    let ex = esc, ey = esc, giro = 0;
    if (L.sacude < LAMP.sacude) {
      const k = L.sacude / LAMP.sacude, amp = 1 - k;
      ex = esc * (1 + 0.14 * amp * Math.sin(k * Math.PI * 4)); ey = esc * (1 - 0.14 * amp * Math.sin(k * Math.PI * 4));
      giro = 9 * amp * Math.sin(k * Math.PI * 6);
    } else if (hayItem()) {
      giro = 3.5 * Math.sin(tt * 3.2); ey = esc * (1 + 0.025 * Math.sin(tt * 6.4)); ex = esc * (1 - 0.02 * Math.sin(tt * 6.4));
    }
    if (sprColmena.setScaleX) { sprColmena.setScaleX(ex); sprColmena.setScaleY(ey); } else sprColmena.setScale(esc);
    if (sprColmena.setAngle) sprColmena.setAngle(giro);
    sprColmena.setX(360 - 220 * ex); sprColmena.setY(apoyo - 360 * ey);
    U.ponerColor(sprColmena, conTaps ? "255;255;255" : "150;150;150");
  } else R(COLMENA.x1, COLMENA.y1, COLMENA.x2, COLMENA.y2, activa ? "255;176;0" : "150;120;70");
  if (!base) R(310, 1144, 410, 1174, "0;0;0", 170);
  dibujarHumoMiel();
  U.texto(btnColmena, String(g.taps));
  U.ponerColor(btnColmena, "255;255;255");
  U.centrarEn(btnColmena, undefined, BASE.x + 290 * BASE.esc, BASE.y + 190 * BASE.esc); // centro de la placa
  // Cartelito colgante con el nivel de la colmena (299x441 a escala 0,2; centro del violeta en 150,273)
  const CARTEL = { x: 420, y: 1046, esc: 0.2 };
  if (cartel) { cartel.setScale(CARTEL.esc); cartel.setX(CARTEL.x); cartel.setY(CARTEL.y); }
  else R(430, 1080, 472, 1118, "150;80;220");
  const tn = obj("TxtColmenaNivel");
  if (tn) {
    U.texto(tn, String(g.colmena));
    U.centrarEn(tn, undefined, CARTEL.x + 150 * CARTEL.esc, CARTEL.y + 273 * CARTEL.esc); // centro del violeta
  }
}
{
  const sprAC = obj("SprAutoColmena");
  if (sprAC) { // dibujo de Macarena: dorado prendido, gris apagado; el texto queda chiquito abajo
    const anim = g.autoColmena ? "on" : "off";
    if (sprAC.__anim !== anim) { sprAC.__anim = anim; sprAC.setAnimationName(anim); }
    sprAC.setScale(0.5); sprAC.setX(AUTO_BOTON.x1); sprAC.setY(AUTO_BOTON.y1);
    U.centrarEn(btnAutoColmena, g.autoColmena ? "ON" : "OFF", (AUTO_BOTON.x1 + AUTO_BOTON.x2) / 2, AUTO_BOTON.y2 - 4);
    U.ponerColor(btnAutoColmena, g.autoColmena ? "255;240;150" : "230;230;230");
  } else {
    U.texto(btnAutoColmena, "Auto\n" + (g.autoColmena ? "ON" : "OFF"));
    U.fondoBoton(pintor, btnAutoColmena, true, g.autoColmena ? "255;209;26" : "200;200;200");
  }
}

// Noticias: lo último que pasó
R(0, 1180, 720, 1212, "0;0;0", obj("SprPanel") ? 140 : 200);
U.texto(obj("TxtRegistro"), j.registro.length ? j.registro[j.registro.length - 1] : "¡Bienvenida, abeja guerrera!");

// =====================================================================
// PESTAÑAS DE ABAJO
// =====================================================================
const pestanas = [
  [obj("BtnNavJuego"), "Pelea", "255;209;26"],
  [btnCompaneros, "Compañeros\n" + j.equipados("companeros").length + "/" + j.lugares("companeros"), "255;170;220"],
  [btnHabilidades, "Habilidades\n" + j.equipados("habilidades").length + "/" + j.lugares("habilidades"), "170;200;255"],
  [btnTienda, "Tienda", "255;230;150"], // tienda general (adentro, la de tickets y las que vengan)
];
const sprNavTienda = obj("SprNavTienda");
// Ícono de la tienda (puestito con cartel SHOP), centrado en su pestaña
if (sprNavTienda && btnTienda) {
  const c = NAV(3);
  sprNavTienda.setScale(0.5); sprNavTienda.setX((c.x1 + c.x2) / 2 - 32); sprNavTienda.setY(c.y1 + 1);
  btnTienda.setX((c.x1 + c.x2) / 2 - 10); btnTienda.setY(c.y1 + 20); // zona de toque
}
// Ícono de Clase (reemplaza al de Habilidades), igual que la Tienda: solo el dibujo
const sprNavHab = obj("SprNavHabilidades");
if (sprNavHab && btnHabilidades) {
  const c = NAV(2);
  sprNavHab.setScale(0.5); sprNavHab.setX((c.x1 + c.x2) / 2 - 32); sprNavHab.setY(c.y1 + 1);
  btnHabilidades.setX((c.x1 + c.x2) / 2 - 10); btnHabilidades.setY(c.y1 + 20); // zona de toque
}
// Ícono de Compañeros (caracol, mariquita y gotita), igual que las otras: solo el dibujo
const sprNavComp = obj("SprNavCompaneros");
if (sprNavComp && btnCompaneros) {
  const c = NAV(1);
  sprNavComp.setScale(0.5); sprNavComp.setX((c.x1 + c.x2) / 2 - 32); sprNavComp.setY(c.y1 + 1);
}
U.botonMazmorras(runtimeScene, pintor, false); // Cámara de Mazmorras
U.botonPueblo(runtimeScene, pintor, false); // Pueblo
U.botonJefe(runtimeScene, pintor, false); // jefe infinito
pestanas.forEach(function (p, i) {
  const c = NAV(i);
  if (i === 0) { U.mostrar(p[0], false); return; } // sin botón de pelea
  if (i === 1 && sprNavComp) { U.texto(p[0], ""); return; } // Compañeros: solo su ícono
  if (i === 3 && sprNavTienda) { U.texto(p[0], ""); return; } // la Tienda es solo su ícono, sin fondo ni texto
  if (i === 2 && sprNavHab) { U.texto(p[0], ""); return; } // Habilidades también
  if (!obj("SprPanel") || i === 0) R(c.x1, c.y1, c.x2, c.y2, i === 0 ? p[2] : "90;70;50");
  R(c.x1 + 6, c.y1 + 6, c.x2 - 6, c.y2 - 6, p[2], i === 0 ? 255 : 200);
  U.texto(p[0], p[1]);
  U.ponerColor(p[0], "0;0;0");
});

// =====================================================================
// ELEGIR CLASE (nivel 30) y CAMINO luz u oscuridad (nivel 50)
// =====================================================================
const eligeClase = j.necesitaElegirClase(), eligeCamino = j.necesitaElegirCamino();
U.mostrar(obj("TxtElegirClase"), eligeClase);
U.mostrar(obj("TxtElegirCamino"), eligeCamino);
const nombreAtr = function (cod) { const a = (A.BALANCE.atributos || []).find(function (x) { return x.codigo === cod; }); return a ? a.nombre : cod; };
const textoAtrs = function (atr) {
  return Object.keys(atr || {}).map(function (cod) { return nombreAtr(cod) + " +" + String(Math.round(atr[cod] * 1000) / 10).replace(".", ",") + "%"; }).join("\n");
};
const infoCaminos = eligeCamino ? j.caminos() : [];
for (let i = 1; i < botonesCamino.length; i++) {
  const b = botonesCamino[i];
  U.mostrar(b, eligeCamino);
  const c = infoCaminos[i - 1];
  if (eligeCamino && b && c && c.primera) {
    U.texto(b, (i === 1 ? "LUZ" : "OSCURIDAD") + ": " + c.primera.nombre + "\n" + textoAtrs(c.primera.atributos) + "\nDespertar: " + c.despertar.nombre);
  }
}
for (let i = 1; i < botonesClase.length; i++) {
  const b = botonesClase[i];
  U.mostrar(b, eligeClase);
  if (eligeClase && b) {
    const c = A.BALANCE.clases[i];
    U.texto(b, c.nombre + "\n" + c.rol + "\nHP ×" + c.hp + "  ATK ×" + c.atk + "  DEF ×" + c.def + "  Vel ×" + c.velocidad);
  }
}
if (eligiendo) {
  U.rect(pintorArriba, 0, 0, 720, 1280, "0;0;0", 210);
  for (let i = 1; i < botonesClase.length; i++) {
    const b = botonesClase[i];
    if (b && eligeClase) { const c = U.caja(b, 18); U.rect(pintorArriba, c.x1, c.y1, c.x2, c.y2, "255;209;26"); U.ponerColor(b, "0;0;0"); }
  }
  [[botonesCamino[1], "255;240;170", "0;0;0"], [botonesCamino[2], "70;40;90", "255;255;255"]].forEach(function (x) {
    if (x[0] && eligeCamino) { const c = U.caja(x[0], 18); U.rect(pintorArriba, c.x1, c.y1, c.x2, c.y2, x[1]); U.ponerColor(x[0], x[2]); }
  });
}

// =====================================================================
// Ventana "Mejora de Colmena" (como "Mejora de Lámpara Mágica" de LoM, con la plantilla de Macarena)
// =====================================================================
{
  const ver = !!estado.verMejora && !j.eligiendo();
  const ventana = obj("SprVentanaColmena"), encima = obj("DibujoFicha") || pintorArriba;
  const nombres = U.todos(runtimeScene, "TxtMejNombre"), ahora = U.todos(runtimeScene, "TxtMejAhora"), sig = U.todos(runtimeScene, "TxtMejSig");
  const monedas = runtimeScene.getObjects("SprMejMoneda") || [];
  ["TxtMejTitulo", "TxtMejOro", "TxtMejItems", "TxtMejTicketIcono", "TxtMejNivel", "TxtMejCinta", "TxtMejDesc", "TxtMejBarra", "TxtMejComprar", "TxtMejBoton"]
    .forEach(function (n) { U.mostrar(obj(n), ver); });
  nombres.concat(ahora, sig, monedas).forEach(function (o) { U.mostrar(o, ver); });
  U.mostrar(ventana, ver); U.mostrar(obj("SprMejTicket"), ver);
  if (ver) {
    const P2 = function (x, y) { return vc(x, y); };
    const maximo = j.colmenaAlMaximo(), pagada = j.mejoraColmenaPagada();
    const pa = j.probabilidades(g.colmena), ps = maximo ? null : j.probabilidades(g.colmena + 1);
    U.rect(pintorArriba, 0, 0, 720, 1280, "0;0;0", 140); // oscurece lo de atrás
    if (ventana) { ventana.setScale(VC.esc); ventana.setX(VC.x); ventana.setY(VC.y); }
    else U.rect(pintorArriba, MEJ_VENTANA.x1, MEJ_VENTANA.y1, MEJ_VENTANA.x2, MEJ_VENTANA.y2, "245;232;200");
    // título en la cinta oscura
    U.centrarEn(obj("TxtMejTitulo"), "Mejora de Colmena", P2(378, 0)[0], P2(0, 103)[1]);
    // contadores: oro (con la moneda) y tickets de tiempo (tocalo para usar uno mientras esperás)
    const m0 = monedas[0], b1 = zona(110, 170, 266, 207), b2 = zona(293, 170, 453, 207);
    if (m0) { m0.setScale(0.2); m0.setX(b1.x1 - 12); m0.setY(b1.y1 - 2); }
    U.centrarEn(obj("TxtMejOro"), f(g.oro), (b1.x1 + 22 + b1.x2) / 2, (b1.y1 + b1.y2) / 2);
    // ticket de tiempo (dibujo del hilo de arte); si falta, cartoncito naranja con "5m"
    const tk = obj("SprMejTicket");
    if (tk) { U.mostrar(tk, true); tk.setScale(0.18); tk.setX(b2.x1 - 14); tk.setY(b2.y1 - 4); U.mostrar(obj("TxtMejTicketIcono"), false); }
    else {
      U.rect(encima, b2.x1 - 12, b2.y1 - 3, b2.x1 + 28, b2.y2 + 3, "120;50;20");
      U.rect(encima, b2.x1 - 10, b2.y1 - 1, b2.x1 + 26, b2.y2 + 1, "255;120;60");
      U.centrarEn(obj("TxtMejTicketIcono"), (P.minutosPorTicketTiempo || 5) + "m", b2.x1 + 8, (b2.y1 + b2.y2) / 2);
    }
    U.centrarEn(obj("TxtMejItems"), f(g.ticketsTiempo || 0), (b2.x1 + 28 + b2.x2) / 2, (b2.y1 + b2.y2) / 2);
    // franja clara: Nivel actual >> Siguiente nivel
    const tira = zona(93, 233, 675, 283);
    U.centrarEn(obj("TxtMejNivel"), "Nivel actual: " + g.colmena + "   »   " + (maximo ? "Nivel máximo" : "Siguiente nivel: " + (g.colmena + 1)), (tira.x1 + tira.x2) / 2, (tira.y1 + tira.y2) / 2);
    // 12 filas (una por rareza de equipo): se pintan encima de las 11 filas de la plantilla
    const zonaFilas = zona(96, 290, 668, 780);
    U.rect(encima, zonaFilas.x1, zonaFilas.y1, zonaFilas.x2, zonaFilas.y2, "247;236;212");
    const alto = (zonaFilas.y2 - zonaFilas.y1) / 12, medio = P2(430, 0)[0];
    const fmt = function (p) { return String(Math.round(p * 1000) / 10).replace(".", ",") + "%"; };
    const aclarar = function (c) { return c.split(";").map(function (v) { return Math.round(+v + (255 - v) * 0.45); }).join(";"); };
    A.BALANCE.rarezas.forEach(function (r, i) {
      const y1 = zonaFilas.y1 + i * alto + 2, y2 = y1 + alto - 4, cy = (y1 + y2) / 2, color = U.COLORES_RAREZA[i];
      const x1 = P2(103, 0)[0], x2 = P2(662, 0)[0];
      U.rect(encima, x1, y1, medio, y2, color, 255);
      U.rect(encima, medio, y1, x2, y2, aclarar(color), 255);
      U.centrarEn(nombres[i], r.nombre, (x1 + P2(312, 0)[0]) / 2, cy);
      U.centrarEn(ahora[i], fmt(pa[i]), (P2(312, 0)[0] + medio) / 2, cy);
      U.centrarEn(sig[i], ps ? fmt(ps[i]) : "—", (medio + x2) / 2, cy);
    });
    // cinta de abajo, texto y barra de progreso (se llena al pagar)
    U.centrarEn(obj("TxtMejCinta"), "Mejora de Colmena", P2(378, 0)[0], P2(0, 822)[1]);
    const desc = obj("TxtMejDesc"), zd = zona(100, 872, 425, 940);
    if (desc) { U.texto(desc, "Mejorar te da más probabilidades\nde conseguir equipamiento\navanzado"); desc.setX(zd.x1 + 2); desc.setY(zd.y1); }
    const barra = zona(103, 950, 418, 978), costo = j.costoMejora(), espera = j.esperaColmena(), lista = j.mejoraColmenaLista();
    const total = Math.max(1, j.minutosEsperaColmena(g.colmena + 1) * 60);
    // siempre en minutos (pedido de Macarena): 90 min = "90:00", nunca horas
    const mmss = function (t) { t = Math.ceil(t); return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0"); };
    let lleno, textoBarra;
    if (maximo) { lleno = 1; textoBarra = "Máximo"; }
    else if (!pagada) { lleno = j.pagosHechosColmena() / j.pagosColmena(); textoBarra = "Pagos " + j.pagosHechosColmena() + "/" + j.pagosColmena() + "  (espera " + Math.round(total / 60) + " min)"; }
    else if (!lista) { lleno = 1 - espera / total; textoBarra = "Espera " + mmss(espera); }
    else { lleno = 1; textoBarra = "¡Listo para mejorar!"; }
    U.rect(encima, barra.x1 + 2, barra.y1 + 2, barra.x1 + 2 + (barra.x2 - barra.x1 - 4) * Math.max(0, lleno), barra.y2 - 2, pagada || maximo ? "140;210;60" : "230;180;60");
    if (!pagada && !maximo) for (let k = 1; k < j.pagosColmena(); k++) { // separadores: una parte por cada pago
      const xs = barra.x1 + (barra.x2 - barra.x1) * k / j.pagosColmena();
      U.rect(encima, xs - 1.5, barra.y1, xs + 1.5, barra.y2, "60;35;20");
    }
    U.centrarEn(obj("TxtMejBarra"), textoBarra, (barra.x1 + barra.x2) / 2, (barra.y1 + barra.y2) / 2);
    // botón verde: Comprar (paga el oro); mientras esperás: Terminar ya (con diamantes)
    const comprar = obj("TxtMejComprar"), m1 = monedas[1], dia = obj("SprMejDiamante"), pc = MEJ_COMPRAR;
    U.mostrar(dia, false);
    if (maximo || lista) {
      U.rect(encima, pc.x1 + 4, pc.y1 + 4, pc.x2 - 4, pc.y2 - 6, "120;120;120", 235);
      U.centrarEn(comprar, maximo ? "Máximo" : "Pagado", (pc.x1 + pc.x2) / 2, (pc.y1 + pc.y2) / 2 - 2);
      if (comprar) U.ponerColor(comprar, "255;255;255");
      U.mostrar(m1, false);
    } else if (pagada) {
      const d = j.diamantesParaTerminar();
      U.centrarEn(comprar, "Terminar ya\n     " + f(d), (pc.x1 + pc.x2) / 2, (pc.y1 + pc.y2) / 2 - 2);
      if (comprar) U.ponerColor(comprar, g.diamantes >= d ? "255;255;255" : "255;150;150");
      U.mostrar(m1, false);
      if (dia && comprar) { U.mostrar(dia, true); const a = comprar.getAABB(); dia.setScale(0.16); dia.setX((pc.x1 + pc.x2) / 2 - 40); dia.setY(a.max[1] - 28); }
    } else {
      U.centrarEn(comprar, "Comprar\n     " + f(costo), (pc.x1 + pc.x2) / 2, (pc.y1 + pc.y2) / 2 - 2);
      if (comprar) U.ponerColor(comprar, j.puedeMejorar() ? "255;255;255" : "255;150;150");
      if (m1 && comprar) { const a = comprar.getAABB(); m1.setScale(0.17); m1.setX((pc.x1 + pc.x2) / 2 - 38); m1.setY(a.max[1] - 30); }
    }
    // botón gris "Mejorar": se pone verde cuando ya pagaste
    const pb = MEJ_BOTON;
    if (lista) U.rect(encima, pb.x1 + 6, pb.y1 + 6, pb.x2 - 6, pb.y2 - 10, "100;180;50", 245);
    U.centrarEn(obj("TxtMejBoton"), "Mejorar", (pb.x1 + pb.x2) / 2, (pb.y1 + pb.y2) / 2 - 3);
  }
}

// ---------- Presentación "VS" del jefe (pantalla entera, arte de Macarena) ----------
// Animado (propuesta aceptada por Macarena): la mitad de miel entra desde la izquierda con la abeja y la de bichos
// desde la derecha con el jefe; cuando se juntan, destello + rayo dorado en la unión y las letras VS saltan rebotando.
{
  const fondoVs = obj("SprVsFondo"), letras = obj("SprVsLetras"), sprA = obj("SprVsAbeja"), sprJ = obj("SprVsJefe"), txtVs = obj("TxtVs");
  const miel = obj("SprVsMiel"), bichos = obj("SprVsBichos"), rayo = obj("SprVsRayo"), destello = obj("SprVsDestello");
  const mitades = !!miel && !!bichos;
  const ver = an.vs < MOV.vsDur;
  [letras, sprA, sprJ].forEach(function (x) { U.mostrar(x, ver); });
  U.mostrar(fondoVs, ver && !mitades);
  [miel, bichos, rayo, destello].forEach(function (x) { U.mostrar(x, ver && mitades); });
  U.mostrar(txtVs, ver && !letras);
  if (ver) {
    const t = an.vs, dur = MOV.vsDur, T = MOV.vsJunta;
    const op = Math.round(255 * Math.min(1, (dur - t) / 0.25, mitades ? 1 : t / 0.15));
    const entra = 1 - suave(Math.min(1, t / (mitades ? T : 0.3))); // 1 = afuera, 0 = en su lugar
    const tras = t - T, tiembla = mitades && tras > 0 && tras < 0.3 ? Math.sin(tras * 70) * 8 * (1 - tras / 0.3) : 0;
    const dx = mitades ? -720 * entra * entra : 0; // la mitad de miel (y la abeja) vienen desde la izquierda; la otra al revés
    const ponOp = function (x, o) { if (x && x.setOpacity) x.setOpacity(o); };
    if (mitades) {
      miel.setX(dx + tiembla); miel.setY(tiembla * 0.5); bichos.setX(-dx + tiembla); bichos.setY(-tiembla * 0.5);
      ponOp(miel, op); ponOp(bichos, op);
      if (rayo) { // aparece cuando se juntan, con un golpe de tamaño
        const k = tras < 0 ? 0 : 1, e = 1 + 0.25 * Math.max(0, 1 - tras / 0.25);
        rayo.setScale(e); rayo.setX(360 - 360 * e + tiembla); rayo.setY(640 - 640 * e);
        ponOp(rayo, Math.round(op * k * (0.85 + 0.15 * Math.sin(t * 20))));
      }
      if (destello) { // flash blanco a pantalla entera en el choque
        const f = tras < 0 ? 0 : Math.max(0, 1 - tras / MOV.vsDestello);
        destello.setScale(80); destello.setX(0); destello.setY(0); U.mostrar(destello, f > 0); ponOp(destello, Math.round(235 * f));
      }
    } else if (fondoVs) { fondoVs.setX(0); fondoVs.setY(0); ponOp(fondoVs, op); }
    else for (let y = 150; y < 702; y += 6) { // sin el dibujo: pantalla partida en diagonal hecha con rectángulos
      const xb = 360 + (425 - y) * 1.2;
      U.rect(pintorArriba, 0, y, Math.max(0, xb - 22), y + 6, "35;80;140", op);
      U.rect(pintorArriba, Math.max(0, xb - 22), y, Math.min(720, xb + 22), y + 6, "255;240;205", op);
      U.rect(pintorArriba, Math.min(720, xb + 22), y, 720, y + 6, "190;30;40", op);
    }
    const conArte = mitades || !!fondoVs;
    if (sprA) { // la abeja (skin actual) abajo a la izquierda, del lado de la miel
      const nombre = j.skinAbeja();
      if (sprA.__skin !== nombre) {
        sprA.__skin = nombre;
        const probar = [nombre].concat(j.skinsAlternativas ? j.skinsAlternativas() : []).concat(["base"]);
        for (let k = 0; k < probar.length; k++) { sprA.setAnimationName(probar[k]); if (sprA.getAnimationName() === probar[k]) break; }
      }
      sprA.setScale(conArte ? 380 / 320 : 0.8);
      sprA.setX((conArte ? 20 : 42) + (mitades ? dx + tiembla : -entra * 460)); sprA.setY(mitades ? 790 : conArte ? 700 : 416);
      ponOp(sprA, op);
    }
    if (sprJ) { // el jefe del grupo arriba a la derecha, del lado oscuro
      const b = j.bicho(), nombre = "j" + String(b.numero).padStart(2, "0");
      if (sprJ.__anim !== nombre) { sprJ.__anim = nombre; sprJ.setAnimationName(nombre); }
      sprJ.setScale(conArte ? 1 : 0.7);
      sprJ.setX((conArte ? 330 : 400) + (mitades ? -dx + tiembla : entra * 460)); sprJ.setY(mitades ? 110 : conArte ? 170 : 150);
      ponOp(sprJ, op);
    }
    if (letras && mitades) { // VS salta rebotando después del choque (0 → 1,25 → 1) y después late suave
      const k = Math.max(0, Math.min(1, (t - T - 0.05) / MOV.vsRebote));
      const c1 = 2.2, rebote = k <= 0 ? 0 : 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); // "ease out back"
      const e = 0.62 * rebote * (1 + 0.04 * Math.sin(t * 10));
      U.mostrar(letras, e > 0.01);
      letras.setScale(Math.max(0.001, e)); letras.setX(360 - 300 * e); letras.setY(640 - 285 * e);
      ponOp(letras, op);
    } else {
    const late = 1 + 0.06 * Math.sin(t * 18), pop = 1 + 0.6 * entra;
    if (letras) { // letras VS (miel y fuego) al 75 %, centradas en (360, 640), con un golpe al aparecer
      const e = 0.75 * pop * late;
      letras.setScale(e); letras.setX(360 - 300 * e); letras.setY(640 - 285 * e);
      if (letras.setOpacity) letras.setOpacity(op);
    } else {
      [[0, 0, 70, "255;120;20"], [-30, -25, 38, "255;80;20"], [28, -30, 34, "255;170;40"], [0, -10, 50, "255;210;60"]].forEach(function (c) {
        CA(360 + c[0], 425 + c[1], c[2] * late * (1 - entra * 0.6), c[3], Math.round(op * 0.85));
      });
      U.centrarEn(txtVs, "VS", 360, 425);
      if (txtVs && txtVs.setOpacity) txtVs.setOpacity(op);
    }
    }
  }
}

// =====================================================================
// Ventana "Auto de la colmena" (como "Iluminación automática" de la lámpara de LoM)
// Rareza mínima, 2 filtros de 2 extras, colmenas a la vez y modo AFK. Lo que no cumple se vende solo.
// Arte de Macarena (ventana_auto, auto_tilde, auto_lista_12/17, auto_fila_marcada); sin arte, rectángulos.
// =====================================================================
{
  const ver = !!estado.verAuto && !j.eligiendo();
  if (!ver) estado.autoLista = null;
  const la = ver ? listaAuto(estado.autoLista) : null;
  const etiquetas = U.todos(runtimeScene, "TxtAutoEtiqueta"), valores = U.todos(runtimeScene, "TxtAutoValor"), checks = U.todos(runtimeScene, "TxtAutoCheck");
  const itemsLista = runtimeScene.getObjects("TxtAutoLista") || []; // orden fijo (no por posición: se mueven al abrir cada lista)
  const ventana = obj("SprVentanaAuto"), tildes = runtimeScene.getObjects("SprAutoTilde") || [], sprLista = obj("SprAutoLista"), marca = obj("SprAutoMarca");
  ["TxtAutoTitulo", "TxtAutoIniciar"].forEach(function (n) { U.mostrar(obj(n), ver); });
  U.mostrar(obj("TxtAutoAviso"), ver);
  etiquetas.concat(valores).forEach(function (o) { U.mostrar(o, ver); }); // con la lista abierta, lo de atrás sigue a la vista (Agustin 19-dic)
  // la lista va encima: los textos de la ventana bajan detrás de ella mientras está abierta
  etiquetas.concat(valores, checks, [obj("TxtAutoIniciar"), obj("TxtAutoAviso"), obj("TxtAutoTitulo")]).forEach(function (o) { if (o && o.setZOrder) o.setZOrder(la ? 55 : 60); });
  U.mostrar(ventana, ver); U.mostrar(sprLista, !!la); U.mostrar(marca, !!la);
  if (ver) {
    const aj = j.ajustesAuto(), encima = obj("DibujoFicha") || pintorArriba, V = AV.ventana;
    const nombreExtra = function (c) {
      if (!c) return "Cualquiera";
      const x = (A.BALANCE.extrasEquipo || []).find(function (e) { return e.codigo === c; });
      return x ? x.nombre : c;
    };
    U.rect(pintorArriba, 0, 0, 720, 1280, "0;0;0", 140); // oscurece lo de atrás
    const caja = function (z) { if (!ventana) U.rect(encima, z.x1, z.y1, z.x2, z.y2, "110;70;35"); };
    if (ventana) { ventana.setScale(AVE.esc); ventana.setX(AVE.x); ventana.setY(AVE.y); }
    else {
      U.rect(encima, V.x1, V.y1, V.x2, V.y2, "70;45;25");
      U.rect(encima, V.x1 + 8, V.y1 + 8, V.x2 - 8, V.y2 - 8, "245;232;200");
      U.rect(encima, AV.titulo.x1, AV.titulo.y1, AV.titulo.x2, AV.titulo.y2, "110;70;35");
      U.rect(encima, AV.iniciar.x1, AV.iniciar.y1, AV.iniciar.x2, AV.iniciar.y2, "120;190;50");
      U.rect(encima, AV.cerrar.x1, AV.cerrar.y1, AV.cerrar.x2, AV.cerrar.y2, "200;50;40");
    }
    U.centrarEn(obj("TxtAutoTitulo"), "Auto de la colmena", (AV.titulo.x1 + AV.titulo.x2) / 2, (AV.titulo.y1 + AV.titulo.y2) / 2);
    const textos = ["Rareza\nmínima", "Filtro 1", "Filtro 2", "Colmenas a la vez", "Modo AFK: 1 cada " + j.AFK_CADA + " s"];
    textos.forEach(function (t, i) {
      const o = etiquetas[i]; if (!o) return;
      U.texto(o, t); U.ponerColor(o, "90;55;25");
      const a = o.getAABB(); o.setX(AV.etiquetas[i][0]); o.setY(AV.etiquetas[i][1] - (a.max[1] - a.min[1]) / 2);
    });
    // valor de una caja: centrado a la izquierda de la flechita del dibujo
    const valor = function (k, z, txt, color) {
      caja(z);
      U.centrarEn(valores[k], txt, (z.x1 + z.x2 - 48 * AVE.esc) / 2, (z.y1 + z.y2) / 2);
      if (valores[k]) U.ponerColor(valores[k], color || "255;255;255");
    };
    const clarito = function (c) { return c.split(";").map(function (v) { return Math.round(+v + (255 - v) * 0.3); }).join(";"); }; // se lee mejor sobre la madera
    const r = aj.rarezaMinima, ultima = A.BALANCE.rarezas.length - 1;
    valor(0, AV.rareza, A.BALANCE.rarezas[r].nombre + (r < ultima ? " o mejor" : ""), clarito(U.COLORES_RAREZA[r % U.COLORES_RAREZA.length]));
    for (let fi = 0; fi < 2; fi++) for (let k = 0; k < 2; k++) {
      valor(1 + fi * 2 + k, AV.filtro[fi][k], nombreExtra(aj.filtros[fi].extras[k]), aj.filtros[fi].activo ? "255;255;255" : "170;150;130");
    }
    valor(5, AV.cantidad, aj.cantidad + " de " + j.colmenasALaVezMaximo());
    // casilleros: tilde de Macarena (o ✓ de texto si no hay dibujo)
    [aj.filtros[0].activo, aj.filtros[1].activo, aj.afk].forEach(function (si, i) {
      const z = AV.check[i], t = tildes[i], cx = (z.x1 + z.x2) / 2, cy = (z.y1 + z.y2) / 2;
      if (!ventana) { U.rect(encima, z.x1, z.y1, z.x2, z.y2, "70;45;25"); U.rect(encima, z.x1 + 4, z.y1 + 4, z.x2 - 4, z.y2 - 4, "120;90;60"); }
      if (t) {
        U.mostrar(t, si); U.mostrar(checks[i], false);
        t.setScale(0.5); t.setX(cx - 26); t.setY(cy - 32); // la tilde se sale un poco del casillero, como en LoM
      } else { U.mostrar(checks[i], true); U.centrarEn(checks[i], si ? "✓" : "", cx, cy); if (checks[i]) U.ponerColor(checks[i], "140;230;60"); }
    });
    U.centrarEn(obj("TxtAutoIniciar"), "Iniciar", (AV.iniciar.x1 + AV.iniciar.x2) / 2, (AV.iniciar.y1 + AV.iniciar.y2) / 2 - 3);
    const avi = obj("TxtAutoAviso");
    U.centrarEn(avi, j.puedeTocarColmena() ? "Lo que no cumpla se vende solo.\nSi cumple, el auto se frena." : "No tenés taps de colmena: peleá para conseguir más.", AV.aviso[0], AV.aviso[1]);
    if (avi) U.ponerColor(avi, "200;40;30");
    // Lista desplegable abierta: una fila por opción; la elegida, marcada
    itemsLista.forEach(function (o, i) { U.mostrar(o, !!la && i < la.n); });
    if (la) {
      if (sprLista) {
        const anim = la.n === 12 ? "r12" : "r17";
        if (sprLista.__anim !== anim) { sprLista.__anim = anim; sprLista.setAnimationName(anim); }
        sprLista.setScale(AL.esc); sprLista.setX(la.x); sprLista.setY(la.y);
      } else U.rect(encima, la.x, la.y, la.x + la.ancho, la.y + la.alto, "110;70;35");
      const ops = j.opcionesFiltro();
      const elegida = estado.autoLista.tipo === "rareza" ? aj.rarezaMinima : Math.max(0, ops.indexOf(aj.filtros[estado.autoLista.fi].extras[estado.autoLista.k]));
      for (let i = 0; i < la.n; i++) {
        const z = la.fila(i), o = itemsLista[i];
        if (!sprLista) U.rect(encima, z.x1, z.y1 + 2, z.x2, z.y2 - 2, "140;95;55");
        const rareza = estado.autoLista.tipo === "rareza";
        U.centrarEn(o, rareza ? A.BALANCE.rarezas[i].nombre : nombreExtra(ops[i]), (z.x1 + z.x2) / 2, (z.y1 + z.y2) / 2);
        if (o) U.ponerColor(o, rareza ? clarito(U.COLORES_RAREZA[i % U.COLORES_RAREZA.length]) : i === elegida ? "255;225;90" : "255;255;255");
      }
      const zm = la.fila(elegida);
      if (marca) { marca.setScale(AL.esc); marca.setX(zm.x1); marca.setY(zm.y1); }
      else U.rect(encima, zm.x1, zm.y1, zm.x2, zm.y2, "255;210;60", 90);
    }
  }
  if (!ver) tildes.forEach(function (t) { U.mostrar(t, false); });
  if (!ver) checks.forEach(function (o) { U.mostrar(o, false); });
}

// =====================================================================
// Evento de apertura (como "Impulso de Apertura de Servidor" de LoM)
// Botón a la derecha de la pelea con un puntito rojo si hay algo para reclamar. La ventana muestra la lista de la hoja
// "Evento apertura" (superar etapas → tickets): primero lo que se puede reclamar, después lo que falta y al final lo cobrado.
// =====================================================================
{
  const iconos = runtimeScene.getObjects("SprEvtPremio") || [], sprBoton = obj("SprBtnEvento");
  const titulos = runtimeScene.getObjects("TxtEvtFila") || [], barras = runtimeScene.getObjects("TxtEvtBarra") || [];
  const cantidades = runtimeScene.getObjects("TxtEvtCant") || [], estados = runtimeScene.getObjects("TxtEvtEstado") || [];
  const otrasVentanas = !!estado.verMejora || !!estado.verAuto || comparando() || j.eligiendo();
  const ver = !!estado.verEvento && eventoVivo, verBoton = eventoVivo && !ver && !otrasVentanas;
  const encima = obj("DibujoFicha") || pintorArriba;
  const circulo = function (p, x, y, r, c, op) { if (p && p.drawCircle) { p.setFillColor(c); p.setFillOpacity(op === undefined ? 255 : op); p.drawCircle(x, y, r); } };
  const TAM_PREMIO = { ticketsCompanero: [224, 224], ticketsHabilidad: [224, 224], ticketsTiempo: [224, 224], oro: [172, 174], diamantes: [183, 159] };
  const ponerPremio = function (o, premio, cx, cy, lado) {
    if (!o) return;
    if (o.__anim !== premio) { o.__anim = premio; o.setAnimationName(premio); }
    const n = TAM_PREMIO[premio] || [224, 224], e = lado / Math.max(n[0], n[1]);
    U.mostrar(o, true); o.setScale(e); o.setX(cx - n[0] / 2 * e); o.setY(cy - n[1] / 2 * e);
  };
  iconos.forEach(function (o) { U.mostrar(o, false); });
  // ---- botón (el ícono definitivo lo hace Agustin: boton_evento.png) ----
  const B_ = EVT.boton, bcx = (B_.x1 + B_.x2) / 2, bcy = (B_.y1 + B_.y2) / 2;
  U.mostrar(sprBoton, verBoton); U.mostrar(obj("TxtEvtBoton"), verBoton);
  if (verBoton) {
    if (sprBoton) { const e = (B_.x2 - B_.x1) / Math.max(sprBoton.getWidth() / sprBoton.getScale(), 1); sprBoton.setScale(e); sprBoton.setX(B_.x1); sprBoton.setY(B_.y1); }
    else {
      circulo(pintorArriba, bcx, bcy, 34, "95;45;20");
      circulo(pintorArriba, bcx, bcy, 30, "150;80;200");
      circulo(pintorArriba, bcx, bcy - 6, 22, "190;130;235");
      ponerPremio(iconos[0], "ticketsCompanero", bcx, bcy, 46);
    }
    U.centrarEn(obj("TxtEvtBoton"), "Evento", bcx, B_.y2 + 10);
    if (j.eventoParaCobrar() > 0) { circulo(encima, B_.x2 - 6, B_.y1 + 6, 11, "255;255;255"); circulo(encima, B_.x2 - 6, B_.y1 + 6, 9, "230;40;30"); }
  }
  // ---- ventana ----
  ["TxtEvtTitulo", "TxtEvtSub", "TxtEvtReloj", "TxtEvtX"].forEach(function (n) { U.mostrar(obj(n), ver); });
  if (!ver) U.ocultarCerrarX(runtimeScene);
  [titulos, barras, cantidades, estados].forEach(function (l) { l.forEach(function (o) { U.mostrar(o, false); }); });
  estado.evtFilas = [];
  if (ver) {
    const V = EVT.ventana, Li = EVT.lista, cx = (V.x1 + V.x2) / 2;
    U.rect(pintorArriba, 0, 0, 720, 1280, "0;0;0", 140); // oscurece lo de atrás
    // marco de madera, cartel violeta arriba (como el de LoM) y fondo de pergamino para la lista
    U.rect(pintorArriba, V.x1, V.y1, V.x2, V.y2, "95;55;25");
    U.rect(pintorArriba, V.x1 + 6, V.y1 + 6, V.x2 - 6, V.y2 - 6, "150;95;45");
    U.rect(pintorArriba, V.x1 + 12, V.y1 + 12, V.x2 - 12, V.y1 + 128, "120;70;170");
    U.rect(pintorArriba, V.x1 + 12, V.y1 + 12, V.x2 - 12, V.y1 + 60, "150;95;200");
    U.rect(pintorArriba, V.x1 + 12, Li.y1 - 8, V.x2 - 12, V.y2 - 12, "235;215;170");
    U.centrarEn(obj("TxtEvtTitulo"), "Evento de apertura", cx, V.y1 + 42);
    U.centrarEn(obj("TxtEvtSub"), "¡Superá etapas y ganá tickets!", cx, V.y1 + 82);
    const ms = j.eventoRestante(AHORA), d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, mi = Math.floor(ms / 60000) % 60, se = Math.floor(ms / 1000) % 60;
    U.centrarEn(obj("TxtEvtReloj"), "Termina en " + d + "d " + h + "h " + mi + "m " + se + "s", cx, V.y1 + 112);
    // botón cerrar
    const C = EVT.cerrar, ccx = (C.x1 + C.x2) / 2, ccy = (C.y1 + C.y2) / 2;
    if (U.cerrarX(runtimeScene, ccx, ccy, 72)) U.mostrar(obj("TxtEvtX"), false); // la X dibujada de las ventanas
    else { circulo(encima, ccx, ccy, 30, "95;45;20"); circulo(encima, ccx, ccy, 26, "220;60;45"); U.centrarEn(obj("TxtEvtX"), "X", ccx, ccy); }
    // filas: listas para reclamar, después las que faltan, al final las cobradas
    const orden = [];
    ["listo", "falta", "cobrado"].forEach(function (e) { for (let i = 0; i < j.eventoApertura.length; i++) if (j.estadoEvento(i) === e) orden.push(i); });
    let k = 0;
    orden.forEach(function (i, pos) {
      const y = Li.y1 + pos * EVT.paso - (estado.evtScroll || 0);
      if (y < Li.y1 - 1 || y + EVT.fila > Li.y2 + 1 || k >= titulos.length) return; // solo las filas enteras
      const ev = j.eventoApertura[i], est = j.estadoEvento(i), x1 = Li.x1 + 10, x2 = Li.x2 - 10;
      U.rect(encima, x1, y, x2, y + EVT.fila, "190;150;100");
      U.rect(encima, x1 + 3, y + 3, x2 - 3, y + EVT.fila - 3, est === "cobrado" ? "225;210;180" : "250;235;200");
      // casillero dorado con el ticket y la cantidad
      U.rect(encima, x1 + 10, y + 9, x1 + 96, y + 95, "150;100;20");
      U.rect(encima, x1 + 13, y + 12, x1 + 93, y + 92, "240;190;50");
      ponerPremio(iconos[k], ev.premio, x1 + 53, y + 50, 70);
      const tc = cantidades[k]; U.mostrar(tc, true); U.texto(tc, j.formato(ev.premioCantidad));
      if (tc) { const a = tc.getAABB(); tc.setX(x1 + 92 - (a.max[0] - a.min[0])); tc.setY(y + 64); }
      // texto y barrita 0/1
      const tt = titulos[k]; U.mostrar(tt, true); U.texto(tt, ev.texto); if (tt) { tt.setX(x1 + 112); tt.setY(y + 14); }
      const hecho = est !== "falta";
      U.rect(encima, x1 + 112, y + 60, x1 + 352, y + 84, "95;75;60");
      if (hecho) U.rect(encima, x1 + 114, y + 62, x1 + 350, y + 82, "110;200;60");
      const tb = barras[k]; U.mostrar(tb, true); U.centrarEn(tb, hecho ? "1/1" : "0/1", x1 + 232, y + 72);
      // estado a la derecha: No completado / Reclamar (botón verde) / Reclamado
      const te = estados[k], bx1 = x1 + 372, bx2 = x2 - 12, ecx = (bx1 + bx2) / 2, ecy = y + EVT.fila / 2;
      U.mostrar(te, true);
      if (est === "listo") {
        const late = 0.5 + 0.5 * Math.sin((estado.tiempo || 0) * 6);
        U.rect(encima, bx1, ecy - 26, bx2, ecy + 26, "60;120;30");
        U.rect(encima, bx1 + 3, ecy - 23, bx2 - 3, ecy + 23, "110;200;60", 215 + Math.round(40 * late));
        U.centrarEn(te, "Reclamar", ecx, ecy); U.ponerColor(te, "255;255;255");
        estado.evtFilas.push({ i: i, boton: { x1: bx1, y1: ecy - 30, x2: bx2, y2: ecy + 30 } });
      } else { U.centrarEn(te, est === "cobrado" ? "Reclamado ✓" : "No completado", ecx, ecy); U.ponerColor(te, est === "cobrado" ? "90;150;50" : "110;75;45"); }
      k++;
    });
  }
}
