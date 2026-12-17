// =====================================================================
// PANTALLA "CazaOso": la mazmorra "Caza del Oso Mielero" de la Cámara de Mazmorras
// (como "A la caza del ladrón de lámparas" de Legend of Mushroom, del video que mandó Agustin).
//   dificultad: ventana "Seleccionar Dificultad" con ‹ N ›, el oso, las colmenas que da, las llaves y los botones
//               "Superar la dificultad anterior" (premios sin pelear) y "Acceso" (pelear)
//   VS:         el cartel VS un ratito
//   pelea:      30 s para vencer al oso, que corre asustado con la miel y suelta colmenitas con cada golpe.
//               Abajo: el mensaje, la dificultad y el botón Huir (no gasta la llave, pero no da premios)
//   premios:    "Enhorabuena por conseguir" (gasta 1 llave y da las colmenas) o "Derrota" (no gasta la llave)
// La lógica (vida según la dificultad, premios, llaves) está en src/core.js (j.mazmorra, j.osoVida, j.osoGanar...).
// Medidas en píxeles de la pantalla de 720 x 1280.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, f = j.formato, MAZ = j.MAZ;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };
const toque = U.toque(runtimeScene);
const dentro = function (c) { return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2; };

U.avanzar(runtimeScene); // la pelea de siempre sigue corriendo
const dt = Math.min(0.1, runtimeScene.getTimeManager().getElapsedTime() / 1000);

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
const NOMBRE = "Caza del Oso Mielero";
const SEGUNDOS = MAZ.osoSegundos, VS_SEG = 1.2;

// ---------- Estado de esta pantalla ----------
const M = j.mazmorra("oso");
if (!estado.cazaOso) estado.cazaOso = { fase: "dificultad", dif: j.osoMaxElegible() };
const E = estado.cazaOso;
E.dif = Math.max(1, Math.min(j.osoMaxElegible(), E.dif || 1));

// ---------- Zonas ----------
const VENT = { x1: 40, y1: 150, x2: 680, y2: 1130 };                 // ventana "Seleccionar Dificultad"
const CINTA = { x: 70, y: 82, esc: 0.5 };                             // cinta_titulo.png (1160x220) → 580x110
const INFO_BTN = { x1: 590, y1: 108, x2: 646, y2: 164 };
const NUM = { x: 360, y: 390, r: 92 };                                // octágono con la dificultad
const MENOS = { x1: 160, y1: 330, x2: 250, y2: 450 }, MAS = { x1: 470, y1: 330, x2: 560, y2: 450 };
const PREMIO_Y = 812, LLAVES = { x1: 250, y1: 900, x2: 470, y2: 950 };
const BTN_SUPERAR = { x1: 70, y1: 980, x2: 345, y2: 1070 }, BTN_ACCESO = { x1: 375, y1: 980, x2: 650, y2: 1070 };
const CERRAR = { x: 360, y: 1190, r: 40 };
const HUIR = { x1: 250, y1: 1110, x2: 470, y2: 1180 };
const NOTI = { x1: 50, y1: 330, x2: 670, y2: 950, aceptar: { x1: 230, y1: 840, x2: 490, y2: 930 } };
const PISO = 712, OSO_X = 360, OSO_ESC = 0.62;                        // el oso: cuadros de 520 px (lienzo 1,3x de 400)
const FONDO_ANCHO = 1398 * 820 / 702, VEL_FONDO = 150;                // fondo de la granja (fondo_mapa_07), se corre: el oso escapa
const TIRO_CLASE = { mago: "esfera", mago_luz: "sol", mago_oscuridad: "luna", arquero: "flecha", arquero_luz: "flecha_dorada", arquero_oscuridad: "virote" };
const GOLPE = [1, 2, 3, 4, 4, 5, 6, 7], FPS = 12, SALE_TIRO = 3 / 12, VUELA = 0.22; // cuadros del golpe (como la pelea)
const OSO_FPS = 14, OSO_TIRA = 3.3;                                    // corre a 14 cuadros/s; cada 3,3 s revolea la miel
const aviso = function (s) { E.aviso = s; E.timerAviso = 0; };

// ---------- Toques ----------
const empezar = function () {
  const vida = j.osoVida(E.dif);
  Object.assign(E, { fase: "vs", t: 0, ciclo: 0, tiro: null, tiroSalio: false, numeros: [], vida: vida, vidaMax: vida, lento: 1, espera: 0,
    sacudida: 0, colmenitas: [], fondoX: 0, res: null, aviso: "" });
};
if (E.fase === "dificultad" && toque) {
  if (E.info) { if (dentro(NOTI.aceptar) || !dentro(NOTI)) E.info = false; }
  else if (dentro(INFO_BTN)) E.info = true;
  else if (dentro(MENOS)) { if (E.dif > 1) E.dif--; }
  else if (dentro(MAS)) { if (E.dif < j.osoMaxElegible()) E.dif++; else aviso(E.dif >= MAZ.maxima ? "Es la dificultad máxima" : "Primero vencé la dificultad " + E.dif); }
  else if (dentro(BTN_ACCESO)) { if (M.llaves > 0) empezar(); else aviso("No te quedan llaves: se reponen cada día"); }
  else if (dentro(BTN_SUPERAR)) {
    if (M.llaves <= 0) aviso("No te quedan llaves: se reponen cada día");
    else if (!(M.mejor > 0)) aviso("Primero vencé al oso una vez con Acceso");
    else { E.res = j.osoSuperar(); E.fase = "premios"; U.guardar(); }
  }
  else if (Math.hypot(toque.x - CERRAR.x, toque.y - CERRAR.y) <= CERRAR.r) { estado.cazaOso = null; return U.irA(runtimeScene, "Mazmorras"); }
} else if (E.fase === "pelea" && toque && dentro(HUIR)) {
  E.fase = "dificultad"; aviso("Huiste: no se gastó la llave");
} else if ((E.fase === "premios" || E.fase === "derrota") && toque) {
  E.fase = "dificultad"; E.res = null; E.dif = j.osoMaxElegible();
}

// ---------- Pelea: reloj, golpes, vida del oso y colmenitas ----------
const suelta = function (n) { // colmenitas que se le caen de la bolsa y quedan al lado de sus patas
  for (let i = 0; i < n; i++) E.colmenitas.push({ x: OSO_X + 90 + (Math.random() - 0.5) * 50, y: PISO - 230 + (Math.random() - 0.5) * 30,
    vx: (Math.random() - 0.5) * 120, vy: -100 - Math.random() * 120, a: 0, va: (Math.random() - 0.5) * 700, suelo: PISO - 2 + Math.random() * 12 });
  if (E.colmenitas.length > 24) E.colmenitas.splice(0, E.colmenitas.length - 24);
};
if (E.fase === "vs") { E.t += dt; if (E.t >= VS_SEG) { E.fase = "pelea"; E.t = 0; } }
else if (E.fase === "pelea") {
  E.t += dt; E.fondoX += VEL_FONDO * dt;
  // la abeja tira un golpe por ciclo de animación; el daño entra cuando el tiro llega al oso
  const largo = GOLPE.length / FPS;
  E.ciclo += dt;
  if (E.ciclo >= SALE_TIRO && !E.tiro && !E.tiroSalio) { E.tiro = { t: 0 }; E.tiroSalio = true; }
  if (E.ciclo >= largo) { E.ciclo -= largo; E.tiroSalio = false; }
  if (E.tiro) {
    E.tiro.t += dt;
    if (E.tiro.t >= VUELA) {
      E.tiro = null;
      const gp = j.jefeInfGolpe(largo); // el daño por segundo de todo (abeja, compañeros, habilidades y poder), con críticos
      E.vida = Math.max(0, E.vida - gp.dano); E.sacudida = 0.18; E.espera = 0.3;
      E.numeros.push({ texto: (gp.critico ? "Crítico " : "") + f(gp.dano), t: 0, x: OSO_X + 120 + (Math.random() - 0.5) * 160, y: PISO - 380 + Math.random() * 40, crit: gp.critico });
      if (E.numeros.length > 8) E.numeros.shift();
      suelta(2 + Math.floor(Math.random() * 3));
    }
  }
  if (E.vida <= 0) { // ¡vencido! gasta la llave y da las colmenas
    E.res = j.osoGanar(E.dif) || { dificultad: E.dif, premios: { colmenas: 0 }, sinLlave: true };
    E.fase = "premios"; U.guardar();
  } else if (E.t >= SEGUNDOS) { E.fase = "derrota"; E.res = { dificultad: E.dif }; } // se escapó: no gasta la llave
}
if (E.fase === "pelea" || E.fase === "vs") {
  (E.colmenitas || []).forEach(function (c) {
    if (c.y < c.suelo) {
      c.vy += 1000 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt;
      if (c.y >= c.suelo) { c.y = c.suelo; if (c.vy > 220) { c.vy = -c.vy * 0.3; c.y -= 1; c.vx *= 0.4; } else { c.vy = 0; c.va = 0; c.a *= 0.3; } }
    }
    if (E.fase === "pelea") c.x -= VEL_FONDO * dt; // el piso se corre: van quedando atrás
  });
  E.colmenitas = (E.colmenitas || []).filter(function (c) { return c.x > -60; });
  // barra de vida: la franja dorada espera un ratito y después baja (como la de los jefes)
  const frac = E.vidaMax ? E.vida / E.vidaMax : 1;
  if (E.espera > 0) E.espera -= dt; else E.lento = Math.max(frac, (E.lento === undefined ? 1 : E.lento) - Math.max(0.6, ((E.lento || 1) - frac) * 4) * dt);
}
E.sacudida = Math.max(0, (E.sacudida || 0) - dt);
(E.numeros || []).forEach(function (n) { n.t += dt; });
if (E.numeros) E.numeros = E.numeros.filter(function (n) { return n.t < 0.9; });
E.timerAviso = (E.timerAviso || 0) + dt;
if (E.timerAviso > 3) E.aviso = "";

const peleando = E.fase === "vs" || E.fase === "pelea";

// ---------- Todo lo que se prende y se apaga según la fase ----------
[todos("TxtCODano"), todos("SprCOColmena"), todos("SprCOFondo"), todos("TxtCOBoton"), todos("TxtCOFlecha")].forEach(function (l) { l.forEach(function (o) { U.mostrar(o, false); }); });
["TxtCOTitulo", "TxtCOSel", "TxtCONum", "TxtCODif", "TxtCOPremio", "TxtCOLlaves", "TxtCONota", "TxtCOAviso",
  "TxtCOPeleaTitulo", "TxtCOReloj", "TxtCOPanel", "TxtCOHuir", "TxtCOHuirNota", "TxtCOResTitulo", "TxtCOResTexto", "TxtCOResCant", "TxtCOResCerrar",
  "TxtNotTitulo", "TxtNotTexto", "TxtNotBoton",
  "SprFondoMadera", "SprCinta", "SprCOResCinta", "SprCOOso", "SprCOAbeja", "SprCOTiro", "SprCOVs", "SprCOBoton", "SprCOBotonAzul", "SprCOInfo",
  "SprCOPremio", "SprCOResPremio", "SprNotBoton"]
  .forEach(function (n) { todos(n).forEach(function (o) { U.mostrar(o, false); }); });

// el oso con sus cuadros (correr / revolear la miel); si todavía no cargaron, el dibujo quieto
const ponerOso = function (spr, t, corre) {
  const cu = U.cuadrosBichos(runtimeScene, ["joso"]).joso;
  if (cu && corre) {
    const c = t % OSO_TIRA, tira = c > OSO_TIRA - 0.7;
    const tipo = tira ? "golpe" : "caminar", n = tira ? Math.min(cu.golpe - 1, Math.floor((c - (OSO_TIRA - 0.7)) * 12)) : Math.floor(t * OSO_FPS) % cu.caminar;
    U.ponerDibujo(runtimeScene, spr, U.nombreCuadroBicho("joso", tipo, n), "v520"); spr.__anim = "v520";
    return 520;
  }
  animar(spr, "quieto"); return 400;
};

// =====================================================================
// SELECCIONAR DIFICULTAD (y las ventanas de premios o derrota encima)
// =====================================================================
if (!peleando) {
  const fondo = obj("SprFondoMadera");
  if (fondo) ubicar(fondo, 0, 0, 1); else R(0, 0, 720, 1280, "70;45;25");
  R(VENT.x1, VENT.y1, VENT.x2, VENT.y2, "95;60;30"); R(VENT.x1 + 8, VENT.y1 + 8, VENT.x2 - 8, VENT.y2 - 8, "235;225;195");
  const cinta = obj("SprCinta");
  if (cinta) ubicar(cinta, CINTA.x, CINTA.y, CINTA.esc); else { R(80, 90, 640, 180, "120;30;25"); R(86, 96, 634, 174, "200;55;40"); }
  const tt = obj("TxtCOTitulo"); U.mostrar(tt, true); U.centrarEn(tt, NOMBRE, 340, CINTA.y + 52);
  const si = obj("SprCOInfo");
  if (si) ubicar(si, INFO_BTN.x1, INFO_BTN.y1, (INFO_BTN.x2 - INFO_BTN.x1) / 96);
  else { circulo(pintor, (INFO_BTN.x1 + INFO_BTN.x2) / 2, (INFO_BTN.y1 + INFO_BTN.y2) / 2, 28, "120;80;30"); circulo(pintor, (INFO_BTN.x1 + INFO_BTN.x2) / 2, (INFO_BTN.y1 + INFO_BTN.y2) / 2, 24, "240;220;170"); }
  // "Seleccionar Dificultad"
  R(VENT.x1 + 8, 222, VENT.x2 - 8, 274, "200;180;140");
  const ts = obj("TxtCOSel"); U.mostrar(ts, true); U.centrarEn(ts, "Seleccionar Dificultad", 360, 248);
  // octágono (de círculos) con el número, y las flechas para bajar o subir
  circulo(pintor, NUM.x, NUM.y, NUM.r, "230;170;60"); circulo(pintor, NUM.x, NUM.y, NUM.r - 8, "120;55;30"); circulo(pintor, NUM.x, NUM.y, NUM.r - 22, "150;75;40");
  const tn = obj("TxtCONum"); U.mostrar(tn, true); U.centrarEn(tn, String(E.dif), NUM.x, NUM.y - 14);
  const td = obj("TxtCODif"); U.mostrar(td, true); U.centrarEn(td, "Dificultad", NUM.x, NUM.y + 44);
  const flechas = todos("TxtCOFlecha");
  if (E.dif > 1 && flechas[0]) { U.mostrar(flechas[0], true); U.centrarEn(flechas[0], "‹", (MENOS.x1 + MENOS.x2) / 2, (MENOS.y1 + MENOS.y2) / 2 - 8); }
  if (E.dif < j.osoMaxElegible() && flechas[1]) { U.mostrar(flechas[1], true); U.centrarEn(flechas[1], "›", (MAS.x1 + MAS.x2) / 2, (MAS.y1 + MAS.y2) / 2 - 8); }
  // el oso, y cuánta vida tiene en esta dificultad
  const oso = obj("SprCOOso");
  if (oso) { animar(oso, "quieto"); ubicar(oso, 360 - 130, 500, 260 / 400); }
  // premio: colmenas
  R(VENT.x1 + 8, PREMIO_Y - 26, VENT.x2 - 8, PREMIO_Y + 26, "200;180;140");
  const tp = obj("TxtCOPremio"); U.mostrar(tp, true); U.centrarEn(tp, "Premio: " + f(j.osoPremio(E.dif).colmenas) + " colmenas   ·   Vida del oso: " + f(j.osoVida(E.dif)), 384, PREMIO_Y);
  const sp = obj("SprCOPremio"); if (sp && tp) { const a = tp.getAABB(); ubicar(sp, a.min[0] - 50, PREMIO_Y - 22, 44 / 440); }
  // llaves
  R(LLAVES.x1, LLAVES.y1, LLAVES.x2, LLAVES.y2, "70;60;50"); R(LLAVES.x1 + 3, LLAVES.y1 + 3, LLAVES.x2 - 3, LLAVES.y2 - 3, "110;100;85");
  circulo(pintor, LLAVES.x1 + 40, LLAVES.y1 + 20, 11, "255;205;50"); circulo(pintor, LLAVES.x1 + 40, LLAVES.y1 + 20, 5, "110;100;85");
  R(LLAVES.x1 + 36, LLAVES.y1 + 28, LLAVES.x1 + 44, LLAVES.y1 + 42, "255;205;50"); R(LLAVES.x1 + 44, LLAVES.y1 + 33, LLAVES.x1 + 50, LLAVES.y1 + 37, "255;205;50");
  const tl = obj("TxtCOLlaves"); U.mostrar(tl, true); U.centrarEn(tl, M.llaves + "/" + MAZ.llavesPorDia, (LLAVES.x1 + LLAVES.x2) / 2 + 18, (LLAVES.y1 + LLAVES.y2) / 2);
  // botones
  const botones = todos("TxtCOBoton");
  const boton = function (b, spr, activo, color, texto, k) {
    if (spr && activo) ubicar(spr, b.x1, b.y1, (b.x2 - b.x1) / 320);
    else { R(b.x1, b.y1, b.x2, b.y2, activo ? "40;60;30" : "60;60;60"); R(b.x1 + 4, b.y1 + 4, b.x2 - 4, b.y2 - 4, activo ? color : "140;140;140"); }
    const t = botones[k]; U.mostrar(t, true); U.centrarEn(t, texto, (b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2);
  };
  boton(BTN_SUPERAR, obj("SprCOBotonAzul"), M.llaves > 0 && M.mejor > 0, "90;150;230", "Superar la\ndificultad anterior", 0);
  boton(BTN_ACCESO, obj("SprCOBoton"), M.llaves > 0, "110;180;60", "Acceso", 1);
  const tno = obj("TxtCONota"); U.mostrar(tno, true);
  U.centrarEn(tno, M.mejor > 0 ? "Más alta vencida: " + M.mejor + ". Superar da sus colmenas sin pelear." : "Vencé al oso para desbloquear la dificultad siguiente", 360, 1100);
  // X para cerrar (vuelve a la Cámara de Mazmorras)
  circulo(pintor, CERRAR.x, CERRAR.y, CERRAR.r, "90;20;15"); circulo(pintor, CERRAR.x, CERRAR.y, CERRAR.r - 5, "215;60;45");
  for (let k = -14; k <= 14; k += 2) { R(CERRAR.x + k - 3, CERRAR.y + k - 3, CERRAR.x + k + 3, CERRAR.y + k + 3, "255;255;255"); R(CERRAR.x + k - 3, CERRAR.y - k - 3, CERRAR.x + k + 3, CERRAR.y - k + 3, "255;255;255"); }
  // aviso (se borra solo a los 3 segundos)
  const av = obj("TxtCOAviso");
  if (av && E.aviso) { U.mostrar(av, true); U.centrarEn(av, E.aviso, 360, 470); const c = U.caja(av, 12); R(c.x1, c.y1, c.x2, c.y2, "0;0;0", 190); }

  // ---------- Ventana "Notificación" de la (i) ----------
  if (E.info && E.fase === "dificultad") {
    const N = NOTI, B = N.aceptar, tt2 = obj("TxtNotTitulo"), tx = obj("TxtNotTexto"), tb = obj("TxtNotBoton"), sb = obj("SprNotBoton");
    [tt2, tx, tb].forEach(function (o) { U.mostrar(o, true); });
    RA(0, 0, 720, 1280, "0;0;0", 140);
    RA(N.x1, N.y1, N.x2, N.y2, "95;60;30"); RA(N.x1 + 8, N.y1 + 8, N.x2 - 8, N.y2 - 8, "235;225;195");
    RA(N.x1 + 110, N.y1 - 34, N.x2 - 110, N.y1 + 40, "70;40;20"); RA(N.x1 + 116, N.y1 - 28, N.x2 - 116, N.y1 + 34, "110;70;40");
    U.centrarEn(tt2, "Notificación", 360, N.y1 + 3);
    U.texto(tx, "¡El Oso Mielero se robó la miel!\nVencelo en " + SEGUNDOS + " segundos para recuperarla.\n\nA más dificultad, más vida tiene el oso\ny más colmenas te da.\nVencer una dificultad abre la siguiente.\n\nCada victoria gasta 1 llave (" + MAZ.llavesPorDia + " por día).\nSi perdés o huís no se gasta la llave.\n\nLa dificultad máxima es " + MAZ.maxima + ".");
    if (tx) { tx.setX(N.x1 + 36); tx.setY(N.y1 + 64); }
    if (sb) ubicar(sb, B.x1, B.y1, (B.x2 - B.x1) / 320);
    else { RA(B.x1, B.y1, B.x2, B.y2, "60;110;30"); RA(B.x1 + 4, B.y1 + 4, B.x2 - 4, B.y2 - 4, "110;180;60"); }
    U.centrarEn(tb, "Aceptar", (B.x1 + B.x2) / 2, (B.y1 + B.y2) / 2);
  }

  // ---------- "Enhorabuena por conseguir" o "Derrota" ----------
  if ((E.fase === "premios" || E.fase === "derrota") && E.res) {
    const r = E.res, gano = E.fase === "premios";
    RA(0, 0, 720, 1280, "0;0;0", 170);
    const rc = obj("SprCOResCinta");
    if (rc) ubicar(rc, 70, 250, 0.5); else { RA(80, 258, 640, 348, gano ? "120;30;25" : "40;50;110"); RA(86, 264, 634, 342, gano ? "200;55;40" : "70;90;170"); }
    const rt = obj("TxtCOResTitulo"); U.mostrar(rt, true); U.centrarEn(rt, gano ? "Enhorabuena por conseguir" : "Derrota", 360, 302);
    RA(60, 380, 660, 860, "60;35;20", 235); RA(66, 386, 654, 854, "90;55;30", 235);
    const rx = obj("TxtCOResTexto"); U.mostrar(rx, true);
    U.texto(rx, gano ? (r.superar ? "Superar (sin pelear)\n" : "¡Venciste al Oso Mielero!\n") + "Dificultad " + r.dificultad + (r.sinLlave ? "\n(sin llaves: no hay premios)" : "")
      : "Se te escapó el Oso Mielero.\nNo se gastó la llave.\n\nPara hacerte más fuerte:\n- Abrí la colmena para conseguir\n  mejor equipo\n- Conseguí habilidades y compañeros\n  en la Tienda");
    if (rx) { rx.setX(100); rx.setY(410); }
    if (gano && !r.sinLlave) {
      const x = 300, y = 600, tam = 120;
      RA(x, y, x + tam, y + tam, "120;80;30"); RA(x + 3, y + 3, x + tam - 3, y + tam - 3, "255;190;80");
      const s = obj("SprCOResPremio"); if (s) ubicar(s, x + tam * 0.12, y + tam * 0.08, tam * 0.76 / 440);
      const t = obj("TxtCOResCant"); if (t) { U.mostrar(t, true); U.texto(t, f(r.premios.colmenas)); const a = t.getAABB(); t.setX(Math.round(x + tam - 6 - (a.max[0] - a.min[0]))); t.setY(Math.round(y + tam - 6 - (a.max[1] - a.min[1]))); }
    }
    const rcz = obj("TxtCOResCerrar"); U.mostrar(rcz, true); U.centrarEn(rcz, "Tocá en cualquier lado para cerrar", 360, 910);
  }
} else {
  // =====================================================================
  // PELEA
  // =====================================================================
  // fondo de la granja corriéndose (2 copias seguidas): el oso escapa y la abeja lo persigue
  const fondos = todos("SprCOFondo"), fx = -((E.fondoX || 0) % FONDO_ANCHO);
  fondos.forEach(function (fo, i) { if (i < 2) ubicar(fo, fx + i * FONDO_ANCHO, 0, 820 / 702); });
  if (!fondos.length) { R(0, 0, 720, 820, "240;170;100"); R(0, 600, 720, 820, "150;100;60"); }
  // cartel del título y reloj
  R(110, 18, 610, 62, "60;35;20", 220);
  const tp = obj("TxtCOPeleaTitulo"); U.mostrar(tp, true); U.centrarEn(tp, NOMBRE + " " + E.dif, 360, 40);
  const resta = E.fase === "vs" ? SEGUNDOS : Math.max(0, SEGUNDOS - E.t);
  R(200, 76, 540, 106, "30;30;50"); R(204, 80, 204 + 332 * resta / SEGUNDOS, 102, "80;190;255");
  circulo(pintor, 200, 91, 20, "40;40;60"); circulo(pintor, 200, 91, 16, "240;240;250"); R(199, 79, 201, 92, "40;40;60"); R(199, 90, 210, 92, "40;40;60");
  const trj = obj("TxtCOReloj"); U.mostrar(trj, true); U.centrarEn(trj, "00:" + String(Math.ceil(resta)).padStart(2, "0"), 370, 91);
  // colmenitas en el piso
  const cols = todos("SprCOColmena");
  (E.colmenitas || []).forEach(function (c, i) {
    const s = cols[i]; if (!s) return;
    ubicar(s, c.x - 18, c.y - 36, 36 / 440); if (s.setAngle) s.setAngle(c.a);
  });
  // el oso (parpadea al recibir), corriendo
  const oso = obj("SprCOOso");
  if (oso) {
    const lado = ponerOso(oso, E.fase === "pelea" ? E.t : 0, true), esc = OSO_ESC * 400 / 400;
    const sac = E.sacudida > 0 ? Math.sin(E.sacudida * 90) * 6 : 0;
    ubicar(oso, OSO_X + sac - (lado - 400) * esc / 2, PISO - lado * esc, esc);
    if (oso.setOpacity) oso.setOpacity(E.sacudida > 0.09 ? 150 : 255);
  }
  // su barra de vida, arriba de la cabeza
  {
    const frac = E.vidaMax ? E.vida / E.vidaMax : 1, cx = OSO_X + 125, y = PISO - 300, an = 170, al = 18;
    R(cx - an / 2 - 3, y - 3, cx + an / 2 + 3, y + al + 3, "45;26;14"); R(cx - an / 2, y, cx + an / 2, y + al, "22;14;12");
    R(cx - an / 2, y, cx - an / 2 + an * Math.max(frac, E.lento || 0), y + al, "255;196;45");
    R(cx - an / 2, y, cx - an / 2 + an * frac, y + al, "222;48;48"); R(cx - an / 2, y, cx - an / 2 + an * frac, y + al / 2, "255;135;120", 120);
  }
  // la abeja: cuadros del golpe de su skin si existen; si no, la skin quieta con un saltito
  const abeja = obj("SprCOAbeja");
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
    const esc = 230 / alto, salto = ok && alto === 320 && E.fase === "pelea" ? Math.abs(Math.sin(E.ciclo * Math.PI / (GOLPE.length / FPS))) * 10 : 0;
    ubicar(abeja, 40, PISO - 230 - salto, esc);
  }
  // el tiro (una versión chiquita del arma, como la pelea)
  const tiro = obj("SprCOTiro");
  if (tiro && E.tiro) {
    const fam = j.familiaArma();
    const anim = TIRO_CLASE[fam] ? "efecto_" + TIRO_CLASE[fam] : fam.indexOf("espadachin") === 0 ? "efecto_espada" : "efecto_aguijon";
    if (animar(tiro, anim) || animar(tiro, "efecto_aguijon")) {
      const p = E.tiro.t / VUELA;
      ubicar(tiro, 230 + p * 220, 560 - Math.sin(p * Math.PI) * 30, 0.32);
      if (tiro.setAngle) tiro.setAngle(anim === "efecto_espada" ? 90 : 0);
    }
  } else if (E.tiro) circulo(pintor, 270 + E.tiro.t / VUELA * 220, 600, 10, "255;210;60");
  // números de daño que suben
  const nums = todos("TxtCODano");
  (E.numeros || []).forEach(function (n, i) {
    const t = nums[i]; if (!t) return;
    U.mostrar(t, true); U.ponerColor(t, n.crit ? "255;220;60" : "255;255;255");
    U.centrarEn(t, n.texto, n.x, n.y - n.t * 70);
  });
  // VS al empezar
  if (E.fase === "vs") {
    RA(0, 0, 720, 820, "0;0;0", 110);
    const vs = obj("SprCOVs"), esc = 0.9 - 0.4 * Math.min(1, E.t / 0.3);
    if (vs) ubicar(vs, 360 - 300 * esc, 400 - 285 * esc, esc);
  }
  // panel de abajo: el mensaje, la dificultad y Huir
  R(0, 820, 720, 1280, "95;60;30"); R(8, 830, 712, 1272, "235;225;195");
  R(40, 870, 680, 1060, "120;85;45"); R(44, 874, 676, 1056, "245;235;210");
  const tpa = obj("TxtCOPanel"); U.mostrar(tpa, true);
  U.centrarEn(tpa, "¡El Oso Mielero se escapa con la miel!\n¡Pegale antes de que se acabe el tiempo!\n\nDificultad " + E.dif + "  ·  Premio: " + f(j.osoPremio(E.dif).colmenas) + " colmenas", 360, 965);
  R(HUIR.x1, HUIR.y1, HUIR.x2, HUIR.y2, "100;20;15"); R(HUIR.x1 + 4, HUIR.y1 + 4, HUIR.x2 - 4, HUIR.y2 - 4, "210;55;45"); R(HUIR.x1 + 4, HUIR.y1 + 4, HUIR.x2 - 4, HUIR.y1 + 26, "230;90;75");
  const th = obj("TxtCOHuir"); U.mostrar(th, true); U.centrarEn(th, "Huir", (HUIR.x1 + HUIR.x2) / 2, (HUIR.y1 + HUIR.y2) / 2);
  const thn = obj("TxtCOHuirNota"); U.mostrar(thn, true); U.centrarEn(thn, "Si huís no se gasta la llave, pero tampoco recibís las colmenas", 360, 1220);
}
