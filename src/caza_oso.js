// =====================================================================
// PANTALLA "CazaOso": la mazmorra "Caza del Oso Mielero" de la Cámara de Mazmorras
// (como "A la caza del ladrón de lámparas" de Legend of Mushroom, del video que mandó Agustin).
//   (la ventana "Seleccionar Dificultad" está en la Cámara de Mazmorras, src/mazmorras.js: de ahí se llega acá)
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
// cartelito redondeado oscuro con un texto blanco (dificultad)
const pildora = function (p, t, s, cx, cy) {
  if (!t) return;
  U.mostrar(t, true); U.centrarEn(t, s, cx, cy);
  const a = t.getAABB(), x1 = a.min[0] - 22, x2 = a.max[0] + 22, y1 = cy - 21, y2 = cy + 21;
  if (p && p.drawRoundedRectangle) {
    p.setFillColor("90;55;25"); p.setFillOpacity(255); p.drawRoundedRectangle(x1 - 3, y1 - 3, x2 + 3, y2 + 3, 22);
    p.setFillColor("60;38;20"); p.drawRoundedRectangle(x1, y1, x2, y2, 19);
  } else if (p) U.rect(p, x1, y1, x2, y2, "60;38;20");
};
// casillero de premio: violeta como el de la lámpara de LoM (pedido de Agustin), con la colmena y la cantidad abajo a la derecha
const casillero = function (cas, col, t, p, x, y, tam, cant) {
  const rr = function (x1, y1, x2, y2, r, c, op) {
    if (!p) return; p.setFillColor(c); p.setFillOpacity(op === undefined ? 255 : op);
    if (p.drawRoundedRectangle) p.drawRoundedRectangle(x1, y1, x2, y2, r); else p.drawRectangle(x1, y1, x2, y2);
  };
  const b = Math.max(2, tam * 0.04);
  rr(x - b - 2, y - b - 2, x + tam + b + 2, y + tam + b + 2, tam * 0.1, "70;30;100");   // borde oscuro
  rr(x - b, y - b, x + tam + b, y + tam + b, tam * 0.09, "205;150;245");                 // marco violeta claro
  rr(x, y, x + tam, y + tam, tam * 0.07, "130;70;185");                                  // fondo violeta
  rr(x, y, x + tam, y + tam * 0.55, tam * 0.07, "160;100;215", 200);                      // más claro arriba
  rr(x + tam * 0.08, y + tam * 0.06, x + tam * 0.92, y + tam * 0.2, tam * 0.06, "255;255;255", 45); // brillito
  if (cas) U.mostrar(cas, false);
  if (col) ubicar(col, x + tam * 0.12, y + tam * 0.1, tam * 0.76 / 440);
  if (t) { U.mostrar(t, true); U.texto(t, cant); const a = t.getAABB(); t.setX(Math.round(x + tam - 6 - (a.max[0] - a.min[0]))); t.setY(Math.round(y + tam - 4 - (a.max[1] - a.min[1]))); }
};
const NOMBRE = "Caza del Oso Mielero";
const SEGUNDOS = MAZ.osoSegundos, VS_SEG = 1.2;

// ---------- Estado de esta pantalla ----------
const M = j.mazmorra("oso");
if (!estado.cazaOso) estado.cazaOso = { fase: "empezar", dif: j.osoMaxElegible() };
const E = estado.cazaOso;
const volver = function () { // a la Cámara de Mazmorras, con la ventana de dificultad abierta
  estado.cazaOso = null; estado.mazDif = { id: "oso", dif: j.osoMaxElegible() };
  return U.irA(runtimeScene, "Mazmorras");
};

// ---------- Zonas ----------
const HUIR = { x1: 265, y1: 1100, x2: 455, y2: 1162 };              // botón Huir (dibujo boton_rojo.png)
const ICONO_LADO = 256; // lado del dibujo del iconito que gira (efecto_sol.png)
const PANEL = { y: 820, caja: { x1: 40, y1: 870, x2: 680, y2: 1050 } }; // panel de abajo (como LoM) y su recuadro con el mensaje
// ventana de premios como la de LoM: cinta roja (cinta_titulo.png 1160x220), destello dorado atrás (destello_premio.png 512x512, si existe),
// el casillero del premio en el medio y brillitos (brillo_miel.png) que titilan: [x, y, tamaño]
const PREMIO = { cintaY: 230, cinta: 0.56, cx: 360, cy: 470, destelloY: 300, destello: 680, casilla: 140, textoY: 400, cerrarY: 960,
  brillos: [[150, 220, 46], [580, 210, 40], [250, 420, 30], [500, 430, 34], [120, 380, 26], [610, 370, 28]] };
const PISO = 712, OSO_X = 360, OSO_ESC = 0.62;                        // el oso: cuadros de 520 px (lienzo 1,3x de 400)
const FONDO_ANCHO = 1398 * 820 / 702, VEL_FONDO = 150;                // fondo de la granja (fondo_mapa_07), se corre: el oso escapa
const TIRO_CLASE = { mago: "esfera", mago_luz: "sol", mago_oscuridad: "luna", arquero: "flecha", arquero_luz: "flecha_dorada", arquero_oscuridad: "virote" };
const GOLPE = [1, 2, 3, 4, 4, 5, 6, 7], FPS = 12, SALE_TIRO = 3 / 12, VUELA = 0.22; // cuadros del golpe (como la pelea)
const OSO_FPS = 14, OSO_TIRA = 3.3;                                    // corre a 14 cuadros/s; cada 3,3 s revolea la miel
const aviso = function (s) { E.aviso = s; E.timerAviso = 0; };

// ---------- Toques ----------
const empezar = function () {
  const vida = j.osoVida(E.dif);
  Object.assign(E, { extras: null, fase: "vs", t: 0, ciclo: 0, tiro: null, tiroSalio: false, numeros: [], vida: vida, vidaMax: vida, lento: 1, espera: 0,
    sacudida: 0, colmenitas: [], fondoX: 0, res: null, aviso: "" });
};
if (E.fase === "empezar") empezar();
if (E.fase === "pelea" && toque && dentro(HUIR)) return volver(); // no gasta la llave

if ((E.fase === "premios" || E.fase === "derrota") && toque) return volver();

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
  const largo = Math.max(GOLPE.length / FPS, 1 / Math.max(0.1, (j.stats && j.stats.velocidad) || 1)); // un golpe por ataque: la velocidad de ataque de la abeja (como la pelea); si es lenta, espera entre golpes
  E.ciclo += dt;
  if (E.ciclo >= SALE_TIRO && !E.tiro && !E.tiroSalio) { E.tiro = { t: 0 }; E.tiroSalio = true; }
  if (E.ciclo >= largo) { E.ciclo -= largo; E.tiroSalio = false; }
  if (E.tiro) {
    E.tiro.t += dt;
    if (E.tiro.t >= VUELA) {
      E.tiro = null;
      const gp = A.peleaExtras.golpeAbeja(largo); // solo la abeja: compañeros, habilidades y poder pegan aparte (src/pelea_extras.js)
      E.vida = Math.max(0, E.vida - gp.dano); E.sacudida = 0.18; E.espera = 0.3;
      E.numeros.push({ texto: (gp.critico ? "Crítico " : "") + f(gp.dano), t: 0, x: OSO_X + 120 + (Math.random() - 0.5) * 160, y: PISO - 380 + Math.random() * 40, crit: gp.critico });
      if (E.numeros.length > 14) E.numeros.shift();
      suelta(2 + Math.floor(Math.random() * 3));
    }
  }
  if (E.vida <= 0) { // ¡vencido! gasta la llave y da las colmenas
    const r = j.osoGanar(E.dif); U.guardar();
    // el cartel de premio aparece de vuelta en la Cámara de Mazmorras (como LoM, pedido de Agustin)
    estado.mazPremio = { premios: [{ que: "colmena", cant: r && r.premios ? r.premios.colmenas : 0 }], t: 0 };
    return volver();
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
A.peleaExtras.ocultar(runtimeScene); // habilidades y compañeros: paso() muestra lo que va
[todos("TxtCODano"), todos("SprCOColmena"), todos("SprCOFondo")].forEach(function (l) { l.forEach(function (o) { U.mostrar(o, false); }); });
["TxtCOPeleaTitulo", "TxtCOReloj", "TxtCOPanel", "TxtCOPanelDif", "TxtCOPanelPremio", "TxtCOPanelCant", "TxtCOHuir", "TxtCOHuirNota",
  "TxtCOResTitulo", "TxtCOResTexto", "TxtCOResDif", "TxtCOResCant", "TxtCOResCerrar",
  "SprCOResDestello", "SprCOResBrillo", "SprCOResCinta", "SprCOPremio", "SprCOCasilla", "SprCOPanelOso", "SprCOBotonRojo", "SprCOPanel", "SprCOPanelIcono", "SprCOOso", "SprCOAbeja", "SprCOTiro", "SprCOVs", "SprCOResPremio"]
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
// PELEA (y, al terminar, las ventanas de premios o derrota encima)
// =====================================================================
{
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
  const resta = E.fase === "vs" ? SEGUNDOS : Math.max(0, SEGUNDOS - (E.t || 0));
  const trj = obj("TxtCOReloj"); U.mostrar(trj, true);
  const rlj = obj("SprCORelojJefe"), rba = obj("SprCORelojBarra"), rre = obj("SprCORelojRelleno");
  if (rlj && rba && rre) { // los mismos dibujos del reloj del jefe de la pantalla Juego (reloj de arena + barra de madera), más grandes
    const s = 0.9, x0 = 224, y0 = 82; // la barra mide 358x55 en el dibujo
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
  // habilidades, poder y compañeros (src/pelea_extras.js): la fila abajo de la pelea, con el mismo AUTO de la pelea
  if (E.fase === "pelea" || E.fase === "vs") {
    A.peleaExtras.paso(runtimeScene, E, { dt: dt, toque: toque, dentro: dentro, filaY: 728, carga: E.fase === "pelea", pintor: pintor, tapa: obj("DibujoPX") || arriba,
      activo: E.fase === "pelea" && E.vida > 0, blanco: { x: OSO_X + 125, y: PISO - 150, piso: PISO }, abeja: { x: 40, piso: PISO },
      pegar: function (gp) {
        E.vida = Math.max(0, E.vida - gp.dano); E.sacudida = 0.18;
        E.numeros.push({ texto: (gp.critico ? "Crítico " : "") + f(gp.dano), t: 0, x: OSO_X + 120 + (Math.random() - 0.5) * 160, y: PISO - 380 + Math.random() * 40, crit: gp.critico,
          color: gp.tipo === "companero" ? "160;225;255" : "255;170;60" });
        if (E.numeros.length > 14) E.numeros.shift();
      } });
  } else A.peleaExtras.paso(runtimeScene, E, { dt: 0, filaY: 728, ver: false, abeja: { x: 40, piso: PISO }, blanco: { x: 0, y: 0, piso: PISO }, pegar: function () {} });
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
    U.mostrar(t, true); U.ponerColor(t, n.crit ? "255;220;60" : n.color || "255;255;255");
    U.centrarEn(t, n.texto, n.x, n.y - n.t * 70);
  });
  // VS al empezar
  if (E.fase === "vs") {
    RA(0, 0, 720, 820, "0;0;0", 110);
    const vs = obj("SprCOVs"), esc = 0.9 - 0.4 * Math.min(1, E.t / 0.3);
    if (vs) ubicar(vs, 360 - 300 * esc, 400 - 285 * esc, esc);
  }
  // panel de abajo, como el de LoM: fondo crema (panel_caza.png de Agustin; mientras, dibujado), un recuadro con el mensaje
  // y la dificultad en una franja, y abajo Huir con su aviso
  const enRes = (E.fase === "premios" || E.fase === "derrota") && E.res; // con la ventana de resultado, los textos del panel se esconden (si no, se ven por encima)
  const panel = obj("SprCOPanel"), dp = obj("DibujoPanel") || pintor;
  const rr = function (x1, y1, x2, y2, r, c, op) {
    if (!dp) return; dp.setFillColor(c); dp.setFillOpacity(op === undefined ? 255 : op);
    if (dp.drawRoundedRectangle) dp.drawRoundedRectangle(x1, y1, x2, y2, r); else dp.drawRectangle(x1, y1, x2, y2);
  };
  if (panel) ubicar(panel, 0, PANEL.y, 720 / 1440); // dibujo de 1440x920
  else { R(0, 820, 720, 1280, "190;160;120"); R(0, 824, 720, 1280, "246;234;210"); }
  const C = PANEL.caja;
  rr(C.x1 - 2, C.y1 - 2, C.x2 + 2, C.y2 + 2, 14, "205;185;150");  // recuadro: borde
  rr(C.x1, C.y1, C.x2, C.y2, 12, "240;229;205");                  // y adentro
  if (!enRes) {
    const tpa = obj("TxtCOPanel"); U.mostrar(tpa, true);
    U.centrarEn(tpa, "¡El Oso Mielero se escapa con la miel!\n¡Pegale duro antes de que se acabe el tiempo!", 360, C.y1 + 52);
    // franja oscura que se desvanece a los costados, con la dificultad (como "Desafío Actual" de LoM)
    const td = obj("TxtCOPanelDif"); U.mostrar(td, true); U.centrarEn(td, "Desafío Actual", 376, C.y1 + 134); // un poquito más abajo: queda centrado en la franja (pedido de Agustin)
    // iconito que gira al lado del texto, como en LoM (provisorio: el sol de miel de efecto_sol.png)
    const ic = obj("SprCOPanelIcono");
    if (ic && td) { const a = td.getAABB(), lado = 36, esc = lado / ICONO_LADO; ubicar(ic, a.min[0] - lado - 8, C.y1 + 129 - lado / 2, esc); if (ic.setAngle) ic.setAngle((estado.tiempo || 0) * 120 % 360); }
    for (let k = 0; k < 24; k++) { const w = 150 - k * 5; U.rect(dp, 360 - w - 40, C.y1 + 110, 360 + w + 40, C.y1 + 146, "60;40;25", 8); }
  }
  const br = obj("SprCOBotonRojo");
  if (br) ubicar(br, HUIR.x1 - 12, HUIR.y1 - 14, (HUIR.x2 - HUIR.x1 + 24) / 320);
  else { R(HUIR.x1, HUIR.y1, HUIR.x2, HUIR.y2, "100;20;15"); R(HUIR.x1 + 4, HUIR.y1 + 4, HUIR.x2 - 4, HUIR.y2 - 4, "210;55;45"); }
  const th = obj("TxtCOHuir"); U.mostrar(th, !enRes); U.centrarEn(th, "Huir", (HUIR.x1 + HUIR.x2) / 2, (HUIR.y1 + HUIR.y2) / 2);
  const thn = obj("TxtCOHuirNota"); U.mostrar(thn, !enRes); U.centrarEn(thn, "No se gasta la llave, pero tampoco recibís\nlas colmenas de la Caza del Oso.", 360, 1222);
}
{
  // ---------- "Enhorabuena por conseguir" o "Derrota" ----------
  if ((E.fase === "premios" || E.fase === "derrota") && E.res) {
    const r = E.res, gano = E.fase === "premios";
    // como la de LoM: sin ventana, todo oscuro, la cinta roja con un destello dorado atrás, el premio en el medio y el aviso abajo
    RA(0, 0, 720, 1280, "0;0;0", 215);
    E.tRes = (E.tRes || 0) + dt;
    const P = PREMIO, de = obj("SprCOResDestello"), fx = obj("DibujoFicha");
    if (gano) {
      const pulso = 1 + 0.04 * Math.sin(E.tRes * 3);
      if (de) { const esc = P.destello * pulso / 512; ubicar(de, P.cx - 256 * esc, P.destelloY - 256 * esc, esc); de.setOpacity(Math.min(255, E.tRes * 900)); }
      // brillitos que titilan alrededor de la cinta
      todos("SprCOResBrillo").forEach(function (b, i) {
        const q = P.brillos[i]; if (!q) return;
        const v = 0.5 + 0.5 * Math.sin(E.tRes * 4 + i * 1.7), esc = (q[2] / 64) * (0.6 + 0.4 * v);
        ubicar(b, q[0] - 32 * esc, q[1] - 32 * esc, esc); b.setOpacity(Math.round(120 + 135 * v));
      });
    }
    const rc = obj("SprCOResCinta");
    if (rc) ubicar(rc, 360 - 1160 * P.cinta / 2, P.cintaY, P.cinta);
    else { RA(80, P.cintaY + 8, 640, P.cintaY + 98, gano ? "120;30;25" : "40;50;110"); RA(86, P.cintaY + 14, 634, P.cintaY + 92, gano ? "200;55;40" : "70;90;170"); }
    const rt = obj("TxtCOResTitulo"); U.mostrar(rt, true); U.centrarEn(rt, gano ? "Enhorabuena por conseguir" : "Derrota", 360, P.cintaY + 52);
    const rx = obj("TxtCOResTexto"); U.mostrar(rx, true);
    const textoRes = gano ? (r.sinLlave ? "Sin llaves: no hay premios" : "") // al ganar no va ninguna frase (pedido de Agustin)
      : "Se te escapó el Oso Mielero. No se gastó la llave.\n\nPara hacerte más fuerte:\nabrí la colmena para conseguir mejor equipo\ny conseguí habilidades y compañeros en la Tienda.";
    U.centrarEn(rx, textoRes, 360, gano ? P.textoY : P.cy);
    if (gano && !r.sinLlave) { // el premio salta al aparecer
      const u = Math.min(1, E.tRes / 0.3), k = u < 1 ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 1, tam = Math.max(4, P.casilla * k);
      casillero(todos("SprCOCasilla")[1], todos("SprCOPremio")[1], obj("TxtCOResCant"), fx, P.cx - tam / 2, P.cy - tam / 2, tam, f(r.premios.colmenas));
    }
    const rcz = obj("TxtCOResCerrar"); U.mostrar(rcz, true); U.centrarEn(rcz, "Tocá en cualquier lado para cerrar", 360, P.cerrarY);
  }
}
