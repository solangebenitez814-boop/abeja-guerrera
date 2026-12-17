// =====================================================================
// PANTALLA "JefeInfinito": el Escarabajo Infinito, un jefe de vida "infinita"
// (como "Combate contra las Bestias de Lava" de Legend of Mushroom, del video que mandó Agustin).
//   entrada:  ventana con el jefe, tu récord, los premios (según el nivel del jefe) y los botones Superar y Desafío
//   VS:       el cartel VS un ratito
//   pelea:    30 s pegándole. Cada vez que se le vacía la barra sube de nivel. Abajo: tu daño, el récord,
//             los premios que vas ganando y el botón Huir (no gasta el intento, pero no da premios)
//   premios:  "Enhorabuena por conseguir": daño del desafío, daño más alto y los premios
// La lógica (vida por nivel, premios, intentos) está en src/core.js; los números en la hoja "Jefe infinito".
// Medidas en píxeles de la pantalla de 720 x 1280.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato, P = A.BALANCE.parametros;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };
const toque = U.toque(runtimeScene);
const dentro = function (c) { return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2; };

U.avanzar(runtimeScene); // la pelea de siempre sigue corriendo
const dt = Math.min(0.1, runtimeScene.getTimeManager().getElapsedTime() / 1000);
// respiración del Escarabajo Infinito (pedido de Agustin: que parezca vivo): la panza se infla y se desinfla, los pies quedan en el piso
estado.jiResp = ((estado.jiResp || 0) + dt) % 1000;
const respirar = function (spr, cx, piso, esc) {
  const r = Math.sin(estado.jiResp * 2.4), ex = esc * (1 + 0.018 * r), ey = esc * (1 + 0.035 * r) * (1 + 0.012 * Math.sin(estado.jiResp * 7.1) * Math.max(0, r));
  U.mostrar(spr, true);
  if (spr.setScaleX) { spr.setScaleX(ex); spr.setScaleY(ey); } else spr.setScale(ex);
  spr.setX(cx - 240 * ex); spr.setY(piso - 480 * ey);
};

const pintor = obj("Dibujo"), arriba = obj("DibujoArriba");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };
const RA = function (x1, y1, x2, y2, c, op) { U.rect(arriba, x1, y1, x2, y2, c, op); };
const circulo = function (p, x, y, r, c, op) { if (p && p.drawCircle) { p.setFillColor(c); p.setFillOpacity(op === undefined ? 255 : op); p.drawCircle(x, y, r); } };
const ubicar = function (spr, x, y, esc) { if (!spr) return; U.mostrar(spr, true); spr.setScale(esc); spr.setX(x); spr.setY(y); };
const animar = function (spr, nombre) { // cambia la animación si existe; devuelve si existe
  if (!spr) return false;
  if (spr.__anim === nombre) return true;
  spr.setAnimationName(nombre);
  if (spr.getAnimationName() !== nombre) return false;
  spr.__anim = nombre; return true;
};
const NOMBRE = "Escarabajo Infinito"; // supuesto mío (en LoM: Bestias de Lava); Agustin le pone el suyo
const SEGUNDOS = P.jefeInfSegundos || 30, VS_SEG = 1.2;

// ---------- Estado de esta pantalla ----------
if (!estado.ji) estado.ji = { fase: "entrada" };
const E = estado.ji, X = j.jefeInf();

// ---------- Zonas ----------
const VENT = { x1: 30, y1: 120, x2: 690, y2: 1110 };                 // ventana de la entrada
const CINTA = { x: 70, y: 52, esc: 0.5 };                             // cinta_titulo.png (1160x220) → 580x110
const INFO_BTN = { x1: 616, y1: 136, x2: 672, y2: 192 };
const CUADRO_JEFE = { x1: 60, y1: 196, x2: 660, y2: 610 };
const RECORD = { x1: 60, y1: 626, x2: 660, y2: 716 };
const FILA_PREMIOS = 812;                                             // arriba de los 6 premios de la entrada
const BTN_SUPERAR = { x1: 80, y1: 940, x2: 330, y2: 1020 }, BTN_DESAFIO = { x1: 390, y1: 940, x2: 640, y2: 1020 };
const CERRAR = { x: 360, y: 1158, r: 36 };
const HUIR = { x1: 250, y1: 1146, x2: 470, y2: 1214 };
const NOTI = { x1: 50, y1: 330, x2: 670, y2: 950, aceptar: { x1: 230, y1: 840, x2: 490, y2: 930 } };
const NAV = function (i) { return i === 0 ? { x1: -999, y1: -999, x2: -998, y2: -998 } : { x1: 240 * (i - 1) + 30, y1: 1214, x2: 240 * (i - 1) + 210, y2: 1280 }; };
const PISO = 712;                                                     // donde pisan la abeja y el jefe en la pelea
const TIRO_CLASE = { mago: "esfera", mago_luz: "sol", mago_oscuridad: "luna", arquero: "flecha", arquero_luz: "flecha_dorada", arquero_oscuridad: "virote" };
const GOLPE = [1, 2, 3, 4, 4, 5, 6, 7], FPS = 12, SALE_TIRO = 3 / 12, VUELA = 0.22; // cuadros del golpe (como la pelea)
const PREMIOS = [
  ["oro", "255;215;90"], ["diamantes", "200;150;255"], ["colmenas", "255;190;80"],
  ["ticketsCompanero", "255;170;220"], ["ticketsHabilidad", "170;200;255"], ["ambar", "255;170;60"],
  ["companeros", "255;217;26"], ["habilidades", "255;217;26"], // cuántos compañeros y habilidades al azar (pedido de Agustin)
];

// Premios de la ventana final, uno después del otro (como LoM): solo los que dan algo
const REVELA = { inicio: 0.35, paso: 0.28, pop: 0.24, destello: 0.45 };
const MAX_CASILLEROS = 30;
const premiosVer = function (r) {
  if (!r || r.sinIntento) return [];
  const lista = PREMIOS.filter(function (d) { return d[0] !== "companeros" && d[0] !== "habilidades" && (r.premios[d[0]] || 0) > 0; })
    .map(function (d) { return { premio: d[0], cant: r.premios[d[0]] }; });
  (r.items || []).forEach(function (it) { lista.push({ item: it }); });
  return lista.slice(0, MAX_CASILLEROS);
};
const tiempoPremios = function () { const n = premiosVer(E.res).length; return REVELA.inicio + n * REVELA.paso + REVELA.pop; };
// ---------- Toques ----------
const empezar = function () { Object.assign(E, { extras: null, fase: "vs", t: 0, dano: 0, ciclo: 0, tiro: null, numeros: [], vista: 0, nivelVisto: 1, sacudida: 0, aviso: "" }); };
if (E.fase === "entrada" && toque) {
  if (E.info) { if (dentro(NOTI.aceptar) || !dentro(NOTI)) E.info = false; }
  else if (dentro(INFO_BTN)) E.info = true;
  else if (dentro(BTN_DESAFIO)) { if (X.intentos > 0) empezar(); else { E.aviso = "No te quedan intentos: se reponen a la medianoche"; E.timerAviso = 0; } }
  else if (dentro(BTN_SUPERAR)) {
    if (X.intentos <= 0) { E.aviso = "No te quedan intentos: se reponen a la medianoche"; E.timerAviso = 0; }
    else if (!(X.mejorDano > 0)) { E.aviso = "Primero pelealo una vez con Desafío"; E.timerAviso = 0; }
    else { E.res = j.jefeInfSuperar(); E.fase = "premios"; }
  }
  else if (Math.hypot(toque.x - CERRAR.x, toque.y - CERRAR.y) <= CERRAR.r) { E.aviso = ""; return U.irA(runtimeScene, "Juego"); }
  else if (U.tocoJefe(toque)) { E.aviso = ""; return U.irA(runtimeScene, "Juego"); } // tocarlo de nuevo vuelve a la pelea
  else if (U.tocoMazmorras(toque)) { estado.mensaje = ""; estado.mazScroll = 0; return U.irA(runtimeScene, "Mazmorras"); }
  else if (U.tocoPueblo(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "Pueblo"); }
  else if (dentro(NAV(1))) { estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (dentro(NAV(2))) { estado.mensaje = ""; return U.irA(runtimeScene, "Clase"); }
  else if (dentro(NAV(3))) { estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); }
} else if (E.fase === "pelea" && toque && dentro(HUIR)) {
  E.fase = "entrada"; E.aviso = "Huiste: no se gastó el intento"; E.timerAviso = 0; // no gasta el intento ni da premios
} else if (E.fase === "premios" && toque) {
  if ((E.resT || 0) < tiempoPremios()) E.resT = 99; // tocar mientras aparecen: se muestran todos de una
  else { E.fase = "entrada"; E.res = null; }
}

// ---------- Pelea: reloj, golpes y niveles ----------
if (E.fase === "vs") { E.t += dt; if (E.t >= VS_SEG) { E.fase = "pelea"; E.t = 0; } }
else if (E.fase === "pelea") {
  E.t += dt;
  // la abeja tira un golpe por ciclo de animación; el daño entra cuando el tiro llega al jefe
  const largo = Math.max(GOLPE.length / FPS, 1 / Math.max(0.1, (j.stats && j.stats.velocidad) || 1)); // un golpe por ataque: la velocidad de ataque de la abeja (como la pelea); si es lenta, espera entre golpes
  E.ciclo += dt;
  if (E.ciclo >= SALE_TIRO && !E.tiro && !E.tiroSalio) { E.tiro = { t: 0 }; E.tiroSalio = true; }
  if (E.ciclo >= largo) { E.ciclo -= largo; E.tiroSalio = false; }
  if (E.tiro) {
    E.tiro.t += dt;
    if (E.tiro.t >= VUELA) {
      E.tiro = null;
      const gp = A.peleaExtras.golpeAbeja(largo); // solo la abeja: compañeros, habilidades y poder pegan aparte (src/pelea_extras.js)
      E.dano += gp.dano; E.sacudida = 0.18;
      E.numeros.push({ texto: (gp.critico ? "Crítico " : "") + f(gp.dano), t: 0, x: 430 + Math.random() * 150, y: 420 + Math.random() * 90, crit: gp.critico });
      if (E.numeros.length > 14) E.numeros.shift();
    }
  }
  if (E.t >= SEGUNDOS) { // se acabó el tiempo: gasta el intento y da los premios
    E.res = j.jefeInfTerminar(E.dano) || { dano: E.dano, mejor: X.mejorDano, nivel: j.jefeInfNivel(E.dano).nivel, premios: j.jefeInfPremios(1), sinIntento: true };
    E.fase = "premios"; U.guardar();
  }
}
E.sacudida = Math.max(0, (E.sacudida || 0) - dt);
if (E.fase === "premios") E.resT = (E.resT || 0) + dt; else E.resT = 0;
(E.numeros || []).forEach(function (n) { n.t += dt; });
if (E.numeros) E.numeros = E.numeros.filter(function (n) { return n.t < 0.9; });
E.timerAviso = (E.timerAviso || 0) + dt;
if (E.timerAviso > 3) E.aviso = "";

const peleando = E.fase === "vs" || E.fase === "pelea";

// ---------- Todo lo que se prende y se apaga según la fase ----------
A.peleaExtras.ocultar(runtimeScene); // habilidades y compañeros: paso() muestra lo que va
const iconos = todos("SprJIPremio"), cants = todos("TxtJICant");
const iconosRes = todos("SprJIResPremio"), cantsRes = todos("TxtJIResCant");
[iconos, cants, iconosRes, cantsRes, todos("TxtJIDano"), todos("SprJITiro")].forEach(function (l) { l.forEach(function (o) { U.mostrar(o, false); }); });
["TxtJITitulo", "TxtJIRecNivel", "TxtJIRecord", "TxtJIRecompensas", "TxtJISegun", "TxtJIBoton", "TxtJIIntentos", "TxtJINota", "TxtJIAviso",
  "TxtJIPeleaTitulo", "TxtJIReloj", "TxtJINivel", "TxtJIDanoTotal", "TxtJIMejor", "TxtJIPremiosAhora", "TxtJIHuir", "TxtJIHuirNota",
  "TxtJIResTitulo", "TxtJIResTexto", "TxtJIResSub", "TxtJIResCerrar", "TxtJIPanel", "TxtJIPanelDif", "TxtNotTitulo", "TxtNotTexto", "TxtNotBoton",
  "SprFondoMadera", "SprJIFondo", "SprJICuadro", "SprCinta", "SprJIResCinta", "SprJIJefe", "SprJIAbeja", "SprJIVs", "SprJIBoton", "SprJIBotonAzul", "SprJIBotonGris", "SprJIBotonRojo", "SprJIRelojJefe", "SprJIRelojBarra", "SprJIRelojRelleno", "SprJIPanelIcono", "SprCerrar", "SprJIInfo", "SprNotBoton"]
  .forEach(function (n) { todos(n).forEach(function (o) { U.mostrar(o, false); }); });

// Fila de premios: ícono (si hay dibujo) sobre una casilla de color, y la cantidad abajo a la derecha
const filaPremios = function (pr, x0, y0, paso, tam, sprites, textos, p) {
  PREMIOS.forEach(function (d, i) {
    const x = x0 + i * paso, cuanto = pr[d[0]] || 0;
    U.casilleroPremio(p, d[0], x + 3, y0 + 3, tam - 6); // color de la rareza del premio
    const s = sprites[i];
    if (s && animar(s, d[0])) ubicar(s, x + tam * 0.12, y0 + tam * 0.08, tam * 0.76 / (TAM_ICONO[d[0]] || 128));
    else { circulo(p, x + tam / 2, y0 + tam * 0.42, tam * 0.26, "150;80;20"); circulo(p, x + tam / 2, y0 + tam * 0.42, tam * 0.21, "255;180;60"); circulo(p, x + tam * 0.43, y0 + tam * 0.36, tam * 0.07, "255;235;170"); } // ámbar (provisorio)
    const t = textos[i];
    if (t) { U.mostrar(t, true); U.texto(t, f(cuanto)); const a = t.getAABB(); t.setX(Math.round(x + tam - 6 - (a.max[0] - a.min[0]))); t.setY(Math.round(y0 + tam - 6 - (a.max[1] - a.min[1]))); }
  });
};
const TAM_ICONO = { oro: 174, diamantes: 183, colmenas: 440, ticketsCompanero: 224, ticketsHabilidad: 224, ambar: 256, companeros: 128, habilidades: 128 };

// =====================================================================
// ENTRADA (y la ventana de premios encima)
// =====================================================================
if (!peleando) {
  const fondo = obj("SprFondoMadera");
  if (fondo) ubicar(fondo, 0, 0, 1); else R(0, 0, 720, 1280, "70;45;25");
  // ventana de madera y papel
  R(VENT.x1, VENT.y1, VENT.x2, VENT.y2, "95;60;30"); R(VENT.x1 + 8, VENT.y1 + 8, VENT.x2 - 8, VENT.y2 - 8, "235;225;195");
  const cinta = obj("SprCinta");
  if (cinta) ubicar(cinta, CINTA.x, CINTA.y, CINTA.esc); else { R(80, 60, 640, 150, "120;30;25"); R(86, 66, 634, 144, "200;55;40"); }
  const tt = obj("TxtJITitulo"); U.mostrar(tt, true); U.centrarEn(tt, "Desafío del " + NOMBRE, 360, CINTA.y + 52);
  // (i)
  const si = obj("SprJIInfo");
  if (si) ubicar(si, INFO_BTN.x1, INFO_BTN.y1, (INFO_BTN.x2 - INFO_BTN.x1) / 96);
  else { circulo(pintor, (INFO_BTN.x1 + INFO_BTN.x2) / 2, (INFO_BTN.y1 + INFO_BTN.y2) / 2, 28, "120;80;30"); circulo(pintor, (INFO_BTN.x1 + INFO_BTN.x2) / 2, (INFO_BTN.y1 + INFO_BTN.y2) / 2, 24, "240;220;170"); }
  // el jefe en su cueva de lava
  const C = CUADRO_JEFE;
  R(C.x1, C.y1, C.x2, C.y2, "120;85;35");
  const cuadro = obj("SprJICuadro"); // el adentro de la arena (dibujo de Agustin), como el cuadro de las Bestias de Lava de LoM
  if (cuadro) ubicar(cuadro, C.x1 + 5, C.y1 + 5, (C.x2 - C.x1 - 10) / 1180);
  else { R(C.x1 + 5, C.y1 + 5, C.x2 - 5, C.y2 - 5, "110;35;20"); R(C.x1 + 5, C.y1 + 260, C.x2 - 5, C.y2 - 5, "70;20;10"); }
  if (!cuadro) for (let k = 0; k < 6; k++) R(C.x1 + 30 + k * 95, C.y2 - 60 + (k % 2) * 18, C.x1 + 80 + k * 95, C.y2 - 52 + (k % 2) * 18, "255;120;30", 200); // grietas de lava
  const jefe = obj("SprJIJefe");
  if (jefe) {
    if (animar(jefe, "propio")) respirar(jefe, 360, C.y2 - 18, 0.9); // su dibujo (480, gordo y ancho): bien grande, apoyado en el piso de la cueva
    else { animar(jefe, "j10"); ubicar(jefe, 160, C.y1 + 8, 1); }
  }
  // récord: nivel más alto y daño más alto
  R(RECORD.x1, RECORD.y1, RECORD.x2, RECORD.y2, "150;45;40"); R(RECORD.x1 + 4, RECORD.y1 + 4, RECORD.x2 - 4, RECORD.y2 - 4, "190;70;55");
  R(RECORD.x1 + 4, RECORD.y1 + 4, RECORD.x1 + 120, RECORD.y2 - 4, "110;30;25");
  const tn = obj("TxtJIRecNivel"); U.mostrar(tn, true); U.centrarEn(tn, "Nv.\n" + (X.mejorNivel || 0), RECORD.x1 + 62, (RECORD.y1 + RECORD.y2) / 2);
  const tr = obj("TxtJIRecord"); U.mostrar(tr, true);
  U.texto(tr, X.mejorDano > 0 ? "Tu récord\nDaño más alto: " + f(X.mejorDano) : "Todavía no lo peleaste\n¡Tocá Desafío!");
  if (tr) { tr.setX(RECORD.x1 + 140); tr.setY(RECORD.y1 + 14); }
  // premios (los de tu nivel más alto, o los del nivel 1)
  const nivelPremios = Math.max(1, X.mejorNivel || 0);
  const trc = obj("TxtJIRecompensas"); U.mostrar(trc, true); U.centrarEn(trc, "Recompensas de combate", 360, 744);
  const ts = obj("TxtJISegun"); U.mostrar(ts, true); U.centrarEn(ts, "(según el nivel del jefe: Nv. " + nivelPremios + ")", 360, 780);
  filaPremios(j.jefeInfPremios(nivelPremios), 68, FILA_PREMIOS + 8, 74, 66, iconos, cants, pintor);
  // botones Superar y Desafío (con los intentos que quedan)
  const botones = todos("TxtJIBoton"), gris = todos("SprJIBotonGris");
  const boton = function (b, spr, activo, color, texto, k) {
    if (!activo && gris[k]) spr = gris[k], activo = true; // sin intentos: el mismo botón dibujado, en gris (boton_gris.png)
    if (spr && activo) ubicar(spr, b.x1, b.y1, (b.x2 - b.x1) / 320);
    else { R(b.x1, b.y1, b.x2, b.y2, activo ? "40;60;30" : "60;60;60"); R(b.x1 + 4, b.y1 + 4, b.x2 - 4, b.y2 - 4, activo ? color : "140;140;140"); }
    const t = botones[k]; U.mostrar(t, true); U.centrarEn(t, texto, (b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2);
  };
  boton(BTN_SUPERAR, obj("SprJIBotonAzul"), X.intentos > 0 && X.mejorDano > 0, "90;150;230", "Superar", 0);
  boton(BTN_DESAFIO, obj("SprJIBoton"), X.intentos > 0, "110;180;60", "Desafío", 1);
  circulo(pintor, BTN_DESAFIO.x2 - 8, BTN_DESAFIO.y1 + 6, 22, "120;20;20"); circulo(pintor, BTN_DESAFIO.x2 - 8, BTN_DESAFIO.y1 + 6, 19, X.intentos > 0 ? "230;50;40" : "120;120;120");
  const ti = obj("TxtJIIntentos"); U.mostrar(ti, true); U.centrarEn(ti, String(X.intentos), BTN_DESAFIO.x2 - 8, BTN_DESAFIO.y1 + 6);
  const tno = obj("TxtJINota"); U.mostrar(tno, true);
  U.centrarEn(tno, "Superar da los premios de tu daño más alto sin pelear.\nIntentos de hoy: " + X.intentos + "/" + (P.jefeInfIntentos || 2) + " (se reponen a la medianoche)", 360, 1062);
  // X para cerrar (vuelve a la pelea)
  if (!U.cerrarX(runtimeScene, CERRAR.x, CERRAR.y, CERRAR.r * 2 + 4)) { circulo(pintor, CERRAR.x, CERRAR.y, CERRAR.r, "90;20;15"); circulo(pintor, CERRAR.x, CERRAR.y, CERRAR.r - 5, "215;60;45");
  for (let k = -14; k <= 14; k += 2) { R(CERRAR.x + k - 3, CERRAR.y + k - 3, CERRAR.x + k + 3, CERRAR.y + k + 3, "255;255;255"); R(CERRAR.x + k - 3, CERRAR.y - k - 3, CERRAR.x + k + 3, CERRAR.y - k + 3, "255;255;255"); } }
  // aviso (se borra solo a los 3 segundos)
  const av = obj("TxtJIAviso");
  if (av && E.aviso) { U.mostrar(av, true); U.centrarEn(av, E.aviso, 360, 575); const c = U.caja(av, 12); R(c.x1, c.y1, c.x2, c.y2, "0;0;0", 190); }

  // ---------- Pestañas de abajo (el jefe infinito marcado) ----------
  const pestanas = [[obj("BtnNavJuego"), "Pelea", "255;209;26"], [obj("BtnCompaneros"), "Compañeros", "255;170;220"],
    [obj("BtnHabilidades"), "Clase", "170;200;255"], [obj("BtnTienda"), "Tienda", "255;230;150"]];
  const sprites = [null, obj("SprNavCompaneros"), obj("SprNavHabilidades"), obj("SprNavTienda")];
  U.botonMazmorras(runtimeScene, pintor, false);
  U.botonPueblo(runtimeScene, pintor, false);
  U.botonJefe(runtimeScene, pintor, true);
  pestanas.forEach(function (p, i) {
    const c = NAV(i);
    if (i === 0) { U.mostrar(p[0], false); return; } // sin botón de pelea
    U.mostrar(p[0], true);
    if (sprites[i]) { U.mostrar(sprites[i], true); U.texto(p[0], ""); ubicar(sprites[i], (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    R(c.x1, c.y1, c.x2, c.y2, "90;70;50");
    R(c.x1 + 6, c.y1 + 6, c.x2 - 6, c.y2 - 6, p[2], 170);
    U.centrarEn(p[0], p[1], (c.x1 + c.x2) / 2, c.y1 + 33);
    if (p[0]) U.ponerColor(p[0], "0;0;0");
  });

  // ---------- Ventana "Notificación" de la (i) ----------
  if (E.info && E.fase === "entrada") {
    const N = NOTI, B = N.aceptar, tt2 = obj("TxtNotTitulo"), tx = obj("TxtNotTexto"), tb = obj("TxtNotBoton"), sb = obj("SprNotBoton");
    [tt2, tx, tb].forEach(function (o) { U.mostrar(o, true); });
    RA(0, 0, 720, 1280, "0;0;0", 140);
    RA(N.x1, N.y1, N.x2, N.y2, "95;60;30"); RA(N.x1 + 8, N.y1 + 8, N.x2 - 8, N.y2 - 8, "235;225;195");
    RA(N.x1 + 110, N.y1 - 34, N.x2 - 110, N.y1 + 40, "70;40;20"); RA(N.x1 + 116, N.y1 - 28, N.x2 - 116, N.y1 + 34, "110;70;40");
    U.centrarEn(tt2, "Notificación", 360, N.y1 + 3);
    U.texto(tx, "¡El " + NOMBRE + " no se muere nunca!\nPegale todo lo que puedas en " + SEGUNDOS + " segundos:\ncada vez que se le vacía la barra,\nsube de nivel y tiene más vida.\n\nLos premios dependen del nivel\nal que llegues.\n\nTenés " + (P.jefeInfIntentos || 2) + " intentos por día.\nSuperar: los premios de tu daño\nmás alto, sin pelear.\nHuir: no gasta el intento, pero no da premios.");
    if (tx) { tx.setX(N.x1 + 36); tx.setY(N.y1 + 64); }
    if (sb) ubicar(sb, B.x1, B.y1, (B.x2 - B.x1) / 320);
    else { RA(B.x1, B.y1, B.x2, B.y2, "60;110;30"); RA(B.x1 + 4, B.y1 + 4, B.x2 - 4, B.y2 - 4, "110;180;60"); }
    U.centrarEn(tb, "Aceptar", (B.x1 + B.x2) / 2, (B.y1 + B.y2) / 2);
  }

  // ---------- "Enhorabuena por conseguir" (como LoM: sin ventana, cinta roja, tu daño y los premios uno después del otro) ----------
  if (E.fase === "premios" && E.res) {
    const r = E.res, T = E.resT || 0;
    RA(0, 0, 720, 1280, "0;0;0", 225);
    U.ocultarCerrarX(runtimeScene); // la X de la entrada queda tapada
    const rc = obj("SprJIResCinta");
    if (rc) ubicar(rc, 70, 230, 0.5); else { RA(80, 238, 640, 328, "120;30;25"); RA(86, 244, 634, 322, "200;55;40"); }
    const rt = obj("TxtJIResTitulo"); U.mostrar(rt, true); U.centrarEn(rt, "Enhorabuena por conseguir", 360, 282);
    const rx = obj("TxtJIResTexto"); U.mostrar(rx, true);
    U.texto(rx, (r.superar ? "•  Superar con tu daño más alto\n" : "") + "•  Daño del desafío:   " + f(r.dano) + "\n•  Daño más alto:   " + f(r.mejor) + "\n•  Nivel del jefe:   Nv. " + r.nivel +
      (r.sinIntento ? "\n(sin intentos: no hay premios)" : ""));
    if (rx) { rx.setX(120); rx.setY(350); }
    const nCas = premiosVer(r).length, filas = nCas <= 6 ? Math.ceil(nCas / 3) : Math.ceil(nCas / 5);
    const yCerrar = nCas <= 6 ? 960 : Math.min(1250, 530 + filas * 112 + 30);
    const rs = obj("TxtJIResSub"); U.mostrar(rs, !r.sinIntento); U.centrarEn(rs, "Enhorabuena por conseguir", 360, nCas <= 6 ? 560 : 498);
    if (!r.sinIntento) {
      // casilleros con el color de la rareza de cada premio que van apareciendo de a uno, con un saltito y un destello
      const lista = premiosVer(r), pocos = lista.length <= 6, tam = pocos ? 130 : 100, sep = pocos ? 24 : 12, cols = pocos ? 3 : 5, y0 = pocos ? 600 : 530;
      const rr = function (x1, y1, x2, y2, rad, c, op) { arriba.setFillColor(c); arriba.setFillOpacity(op === undefined ? 255 : op); if (arriba.drawRoundedRectangle) arriba.drawRoundedRectangle(x1, y1, x2, y2, rad); else arriba.drawRectangle(x1, y1, x2, y2); };
      const paso = lista.length > 12 ? REVELA.paso * 0.6 : REVELA.paso;
      lista.forEach(function (d, i) {
        const t0 = REVELA.inicio + i * paso; if (T < t0) return;
        const fila = Math.floor(i / cols), enFila = Math.min(cols, lista.length - fila * cols);
        const cx = 360 + ((i % cols) - (enFila - 1) / 2) * (tam + sep), cy = y0 + tam / 2 + fila * (tam + sep);
        const u = Math.min(1, (T - t0) / REVELA.pop), k = u < 1 ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 1, tt = Math.max(4, tam * k);
        const x = cx - tt / 2, y = cy - tt / 2;
        U.casilleroPremio(arriba, d.item ? d.item.rareza : d.premio, x, y, tt); // color de la rareza
        const s = iconosRes[i];
        if (d.item) { if (s && animar(s, (d.item.tipo === "companeros" ? "c" : "h") + String(d.item.k + 1).padStart(2, "0"))) ubicar(s, x + tt * 0.06, y + tt * 0.06, tt * 0.88 / 224); }
        else if (s && animar(s, d.premio)) ubicar(s, x + tt * 0.12, y + tt * 0.1, tt * 0.76 / (TAM_ICONO[d.premio] || 128));
        else { const ax = x + tt / 2, ay = y + tt * 0.45; circulo(arriba, ax, ay, tt * 0.26, "150;80;20"); circulo(arriba, ax, ay, tt * 0.21, "255;180;60"); circulo(arriba, ax - tt * 0.07, ay - tt * 0.06, tt * 0.07, "255;235;170"); } // ámbar (sin dibujo todavía)
        const tx = cantsRes[i];
        if (tx && u >= 1) { U.mostrar(tx, true); U.texto(tx, d.item ? (d.item.nuevo ? "¡Nuevo!" : "") : f(d.cant)); const a = tx.getAABB(); tx.setX(Math.round(x + tt - 8 - (a.max[0] - a.min[0]))); tx.setY(Math.round(y + tt - 6 - (a.max[1] - a.min[1]))); }
        const fl = (T - t0) / REVELA.destello; // destello al aparecer
        if (fl < 1) rr(x - 14, y - 14, x + tt + 14, y + tt + 14, tt * 0.14, "255;255;255", Math.round(190 * (1 - fl)));
      });
    }
    const rcz = obj("TxtJIResCerrar"); U.mostrar(rcz, T >= tiempoPremios()); U.centrarEn(rcz, "Tocá en cualquier lado para cerrar", 360, yCerrar);
  }
} else {
  // =====================================================================
  // PELEA
  // =====================================================================
  // nada de la barra de abajo durante la pelea (se sale con Huir)
  ["SprNavTienda", "SprNavHabilidades", "SprNavCompaneros", "SprNavMazmorras", "SprNavPueblo", "SprNavJefe", "BtnNavJuego", "BtnCompaneros", "BtnHabilidades", "BtnTienda"]
    .forEach(function (n) { U.mostrar(obj(n), false); });
  // fondo de la cueva (fondo_jefe_infinito.jpg o, mientras no esté, el fondo de la zona 10)
  const fondo = obj("SprJIFondo");
  if (fondo) ubicar(fondo, -456, 0, 820 / 702); else { R(0, 0, 720, 820, "90;30;20"); R(0, 600, 720, 820, "60;20;10"); }
  // cartel del título, reloj y barra del nivel
  R(150, 18, 570, 62, "60;35;20", 220);
  const tp = obj("TxtJIPeleaTitulo"); U.mostrar(tp, true); U.centrarEn(tp, "Desafío del " + NOMBRE, 360, 40);
  const resta = E.fase === "vs" ? SEGUNDOS : Math.max(0, SEGUNDOS - E.t);
  const trj = obj("TxtJIReloj"); U.mostrar(trj, true);
  const rlj = obj("SprJIRelojJefe"), rba = obj("SprJIRelojBarra"), rre = obj("SprJIRelojRelleno");
  if (rlj && rba && rre) { // los mismos dibujos del reloj del jefe de la pantalla Juego (reloj de arena + barra de madera), como en la Caza del Oso
    const s = 0.9, x0 = 224, y0 = 70; // la barra mide 358x55 en el dibujo
    ubicar(rlj, x0 - 56 * s, y0 - 20 * s, s / 2); ubicar(rba, x0, y0, s);
    const paso = Math.ceil(20 * resta / SEGUNDOS), an = (resta < 10 ? "r" : "c") + String(Math.max(1, paso)).padStart(2, "0");
    ubicar(rre, x0 + 13 * s, y0 + 11 * s, s); U.mostrar(rre, paso > 0);
    if (rre.__anim !== an) { rre.__anim = an; rre.setAnimationName(an); }
    U.centrarEn(trj, "00:" + String(Math.ceil(resta)).padStart(2, "0"), x0 + 180 * s, y0 + 26 * s);
  } else {
    R(200, 76, 540, 106, "30;30;50"); R(204, 80, 204 + 332 * resta / SEGUNDOS, 102, "80;190;255");
    circulo(pintor, 200, 91, 20, "40;40;60"); circulo(pintor, 200, 91, 16, "240;240;250"); R(199, 79, 201, 92, "40;40;60"); R(199, 90, 210, 92, "40;40;60");
    U.centrarEn(trj, "00:" + String(Math.ceil(resta)).padStart(2, "0"), 370, 91);
  }
  const nv = j.jefeInfNivel(E.dano);
  if (nv.nivel !== E.nivelVisto) { E.nivelVisto = nv.nivel; E.vista = 0; } // subió de nivel: barra nueva
  E.vista = E.vista + (nv.barra - E.vista) * Math.min(1, dt * 6);       // la parte amarilla baja más despacio
  // vida "infinita" como las Bestias de Lava de LoM: cada nivel es una barra de otro color; abajo ya asoma la del nivel siguiente
  const CAPAS = ["90;220;90", "255;210;60", "255;140;40", "235;70;60", "190;90;235", "70;170;255"];
  const capa = function (n) { return CAPAS[(n - 1) % CAPAS.length]; };
  R(120, 120, 692, 156, "40;20;15");
  R(124, 124, 688, 152, capa(nv.nivel + 1));
  R(124, 124, 124 + 564 * (1 - Math.min(E.vista, nv.barra)), 152, "255;255;255", 170); // lo que acaba de perder, en blanco, baja más despacio
  R(124, 124, 124 + 564 * (1 - nv.barra), 152, capa(nv.nivel));
  R(124, 124, 688, 131, "255;255;255", 50);
  circulo(pintor, 92, 138, 44, "120;80;20"); circulo(pintor, 92, 138, 39, "255;200;70");
  const tnv = obj("TxtJINivel"); U.mostrar(tnv, true); U.centrarEn(tnv, "Nv." + nv.nivel, 92, 138);
  // el jefe (parpadea y se sacude al recibir)
  const jefe = obj("SprJIJefe");
  if (jefe) {
    const sac = E.sacudida > 0 ? Math.sin(E.sacudida * 90) * 6 : 0;
    // no se mueve (pedido de Agustin: tan gordo que no puede caminar); solo se sacude al recibir
    if (animar(jefe, "propio")) respirar(jefe, 250 + 245 + sac, PISO + 16, 1.02); // su dibujo de 480 → ~490 px, respirando
    else { animar(jefe, "j10"); ubicar(jefe, 330 + sac, PISO - 380, 0.95); }
    if (jefe.setOpacity) jefe.setOpacity(E.sacudida > 0.09 ? 170 : 255);
  }
  // la abeja: cuadros del golpe de su skin si existen; si no, la skin quieta con un saltito
  const abeja = obj("SprJIAbeja");
  if (abeja) {
    const skin = j.skinAbeja();
    const cuadro = GOLPE[Math.min(GOLPE.length - 1, Math.floor((E.fase === "pelea" ? E.ciclo : 0) * FPS))];
    let ok = !!U.cuadrosSkin(runtimeScene, skin) && animar(abeja, "v"), alto = 224; // solo la skin en uso queda cargada
    if (ok) U.ponerCuadro(runtimeScene, abeja, skin, "golpe", cuadro);
    if (!ok) {
      alto = 320;
      const probar = [skin].concat(j.skinsAlternativas ? j.skinsAlternativas() : []).concat(["base"]);
      for (let k = 0; k < probar.length && !ok; k++) ok = animar(abeja, probar[k]);
    }
    const esc = 250 / alto, salto = ok && alto === 320 && E.fase === "pelea" ? Math.abs(Math.sin(E.ciclo * Math.PI / (GOLPE.length / FPS))) * 10 : 0;
    ubicar(abeja, 50, PISO - 250 - salto, esc);
  }
  // habilidades, poder y compañeros (src/pelea_extras.js): la fila abajo de la pelea, con el mismo AUTO de la pelea
  if (E.fase === "pelea" || E.fase === "vs") {
    A.peleaExtras.paso(runtimeScene, E, { dt: dt, toque: toque, dentro: dentro, filaY: 728, carga: E.fase === "pelea", pintor: pintor, tapa: obj("DibujoPX") || arriba,
      activo: E.fase === "pelea", blanco: { x: 470, y: PISO - 220, piso: PISO }, abeja: { x: 50, piso: PISO },
      pegar: function (gp) {
        E.dano += gp.dano; E.sacudida = 0.18;
        E.numeros.push({ texto: (gp.critico ? "Crítico " : "") + f(gp.dano), t: 0, x: 430 + Math.random() * 150, y: 420 + Math.random() * 90, crit: gp.critico,
          color: gp.tipo === "companero" ? "160;225;255" : "255;170;60" });
        if (E.numeros.length > 14) E.numeros.shift();
      } });
  } else A.peleaExtras.paso(runtimeScene, E, { dt: 0, filaY: 728, ver: false, abeja: { x: 50, piso: PISO }, blanco: { x: 0, y: 0, piso: PISO }, pegar: function () {} });
  // el tiro (una versión chiquita del arma, como la pelea)
  const tiro = todos("SprJITiro")[0];
  if (tiro && E.tiro) {
    const fam = j.familiaArma();
    const anim = TIRO_CLASE[fam] ? "efecto_" + TIRO_CLASE[fam] : fam.indexOf("espadachin") === 0 ? "efecto_espada" : "efecto_aguijon";
    if (animar(tiro, anim) || animar(tiro, "efecto_aguijon")) {
      const p = E.tiro.t / VUELA;
      ubicar(tiro, 250 + p * 220, 540 - Math.sin(p * Math.PI) * 30, 0.32);
      if (tiro.setAngle) tiro.setAngle(anim === "efecto_espada" ? 90 : 0);
    }
  } else if (E.tiro) circulo(pintor, 290 + E.tiro.t / VUELA * 220, 580, 10, "255;210;60");
  // números de daño que suben
  const nums = todos("TxtJIDano");
  (E.numeros || []).forEach(function (n, i) {
    const t = nums[i]; if (!t) return;
    U.mostrar(t, true); U.ponerColor(t, n.crit ? "255;220;60" : n.color || "255;255;255");
    U.centrarEn(t, n.texto, n.x, n.y - n.t * 70);
  });
  // VS al empezar
  if (E.fase === "vs") {
    RA(0, 0, 720, 820, "0;0;0", 110);
    const vs = obj("SprJIVs"), esc = 0.9 - 0.4 * Math.min(1, E.t / 0.3);
    if (vs) ubicar(vs, 360 - 300 * esc, 400 - 285 * esc, esc);
  }
  // panel de abajo como LoM: cartel con el mensaje y "Desafío Actual", tu fila de daño (roja) y Huir
  R(0, 820, 720, 1280, "95;60;30"); R(8, 830, 712, 1272, "235;225;195");
  const rp = function (x1, y1, x2, y2, rad, c, op) { pintor.setFillColor(c); pintor.setFillOpacity(op === undefined ? 255 : op); if (pintor.drawRoundedRectangle) pintor.drawRoundedRectangle(x1, y1, x2, y2, rad); else pintor.drawRectangle(x1, y1, x2, y2); };
  const C = { x1: 40, y1: 850, x2: 680, y2: 1000 };
  rp(C.x1, C.y1, C.x2, C.y2, 14, "190;170;140"); rp(C.x1 + 3, C.y1 + 3, C.x2 - 3, C.y2 - 3, 12, "248;242;228");
  const tpn = obj("TxtJIPanel"); U.mostrar(tpn, true); U.centrarEn(tpn, "¡El " + NOMBRE + " no se puede mover!\n¡Pegale duro y reclamá tus recompensas!", 360, C.y1 + 48);
  for (let k = 0; k < 24; k++) { const w = 150 - k * 5; R(360 - w - 40, C.y1 + 100, 360 + w + 40, C.y1 + 134, "60;40;25", 8); }
  const tpd = obj("TxtJIPanelDif"); U.mostrar(tpd, true); U.centrarEn(tpd, "Desafío Actual", 376, C.y1 + 117);
  const ic = obj("SprJIPanelIcono");
  if (ic && tpd) { const a = tpd.getAABB(), lado = 34; ubicar(ic, a.min[0] - lado - 8, C.y1 + 117 - lado / 2, lado / 256); if (ic.setAngle) ic.setAngle((estado.tiempo || E.t * 1000) * 0.12 % 360); }
  // tabla: tu récord y tu fila (roja) con el nivel del jefe y el daño que vas haciendo
  R(40, 1018, 680, 1058, "80;55;40"); R(40, 1062, 680, 1116, "190;70;60"); R(44, 1066, 676, 1112, "205;85;70");
  circulo(pintor, 86, 1089, 22, "150;50;40");
  const tm = obj("TxtJIMejor"); U.mostrar(tm, true); U.ponerColor(tm, "240;225;200"); U.centrarEn(tm, "Daño más alto: " + f(Math.max(X.mejorDano || 0, 0)), 360, 1038);
  const tpa = obj("TxtJIPremiosAhora"); U.mostrar(tpa, true); U.ponerColor(tpa, "255;255;255"); U.centrarEn(tpa, "Nv." + nv.nivel, 86, 1089);
  const td = obj("TxtJIDanoTotal"); U.mostrar(td, true); U.ponerColor(td, "255;255;255"); U.centrarEn(td, "Tu daño:  " + f(E.dano), 390, 1089);
  const br = obj("SprJIBotonRojo"); // el botón rojo dibujado (el mismo de la Caza del Oso)
  if (br) ubicar(br, HUIR.x1 - 12, HUIR.y1 - 14, (HUIR.x2 - HUIR.x1 + 24) / 320);
  else { R(HUIR.x1, HUIR.y1, HUIR.x2, HUIR.y2, "100;20;15"); R(HUIR.x1 + 4, HUIR.y1 + 4, HUIR.x2 - 4, HUIR.y2 - 4, "210;55;45"); R(HUIR.x1 + 4, HUIR.y1 + 4, HUIR.x2 - 4, HUIR.y1 + 26, "230;90;75"); }
  const th = obj("TxtJIHuir"); U.mostrar(th, true); U.centrarEn(th, "Huir", (HUIR.x1 + HUIR.x2) / 2, (HUIR.y1 + HUIR.y2) / 2);
  const thn = obj("TxtJIHuirNota"); U.mostrar(thn, true); U.centrarEn(thn, "Si huís no se gasta el intento, pero tampoco recibís premios", 360, 1246);
}
