// =====================================================================
// PANTALLA "TesoroTermitas": la mazmorra "Tesoro de las Termitas" de la Cámara de Mazmorras
// (como "Ruinas Llameantes" de Legend of Mushroom, del video que mandó Agustin el 17-dic).
//   (la ventana "Seleccionar Dificultad" está en la Cámara de Mazmorras, src/mazmorras.js: de ahí se llega acá)
//   VS:         el cartel VS un ratito
//   pelea:      5 jefes seguidos (contador 1/5 … 5/5) con UN solo reloj de 1:20 para los 5: 4 veces el Soldado Termita
//               y al final el Rey Termita (pedido de Agustin). Cada jefe entra caminando, le pega a la abeja y tiene más
//               vida y más fuerza que el anterior. Mientras falte el dibujo de un jefe, sale un jefe de zona.
//               Abajo: el mensaje, "Desafío Actual" y el botón Huir (no gasta la llave, pero no da premios)
//   final:      ganar → vuelve a la Cámara con "Enhorabuena por conseguir" (diamantes y tickets; gasta 1 llave)
//               reloj en 0 o abeja sin vida → "Derrota" (no gasta la llave)
// La lógica (vida y daño de cada jefe, premios, llaves) está en src/core.js (j.termVida, j.termGolpe, j.termGanar...).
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
const NOMBRE = "Tesoro de las Termitas";
const SEGUNDOS = MAZ.termSegundos, JEFES = MAZ.termJefes, VS_SEG = 1.2;

// ---------- Estado de esta pantalla ----------
if (!estado.tesoro) estado.tesoro = { fase: "empezar", dif: j.termMaxElegible() };
const E = estado.tesoro;
const volver = function () { // a la Cámara de Mazmorras, con la ventana de dificultad abierta
  estado.tesoro = null; estado.mazDif = { id: "termitas", dif: j.termMaxElegible() };
  return U.irA(runtimeScene, "Mazmorras");
};

// ---------- Zonas ----------
const HUIR = { x1: 265, y1: 1100, x2: 455, y2: 1162 };              // botón Huir (dibujo boton_rojo.png)
const ICONO_LADO = 256;                                               // lado del dibujo del iconito que gira (efecto_sol.png)
const PANEL = { y: 820, caja: { x1: 40, y1: 870, x2: 680, y2: 1050 } }; // panel de abajo (como LoM) y su recuadro con el mensaje
const PREMIO = { cintaY: 230, cinta: 0.56, cerrarY: 960, textoY: 470 };
const PISO = 712, JEFE_X = 380, JEFE_ESC = 0.8, ENTRA = 1.2, ENTRA_DIST = 300; // el jefe: dibujo de 400, cuadros de 520 (1,3x)
const REY_ESC = 1.0, REY_X = 320;                                     // el Rey Termita (jefe final) es más alto que los soldados (pedido de Agustin)
const CUADROS_JEFE = { soldado: "jsol", rey: "jrey" };               // nombre de sus cuadros (animacion/bichos/jsol_caminar_0.png...)
const FONDO = "dentro", FONDO_PROV = "f01";                         // adentro del termitero (fondo_termitero.jpg); mientras falte, el campo con termiteros
const AVANCE = 160;                                                  // px que avanza el fondo mientras la abeja camina hacia cada jefe (5 x 160 entra en el dibujo)
const ABEJA_X = 40;
const FONDO_ESC = 820 / 702;                                         // fondos de pelea fondo_mapa_NN.jpg (702 de alto)
const TIRO_CLASE = { mago: "esfera", mago_luz: "sol", mago_oscuridad: "luna", arquero: "flecha", arquero_luz: "flecha_dorada", arquero_oscuridad: "virote" };
const GOLPE = [1, 2, 3, 4, 4, 5, 6, 7], FPS = 12, SALE_TIRO = 3 / 12, VUELA = 0.22; // cuadros del golpe de la abeja (como la pelea)
const JEFE_FPS = 14, PEGA_CUADRO = 4, CAMINA_FPS = 20, CAMINA_FPS_ABEJA = 18; // al caminar, pasos más rápidos (pedido de Agustin: "se arrastran")                                 // cuadros por segundo del jefe; en qué cuadro del golpe entra el daño
const VUELAN = { j09: 1 };                                            // los que vuelan aletean siempre

// ---------- Toques ----------
const nuevoJefe = function (k) {
  const v = j.termVida(E.dif, k);
  Object.assign(E, { jefe: k, vida: v, vidaMax: v, lento: 1, espera: 0, entra: 0, golpeJefe: -1, timerJefe: 0, muere: 0 });
};
const empezar = function () {
  const hp = Math.max(1, j.stats.hp);
  Object.assign(E, { extras: null, fase: "vs", t: 0, ciclo: 0, tiro: null, tiroSalio: false, numeros: [], sacudida: 0, sacudidaAbeja: 0,
    abeja: hp, abejaMax: hp, res: null, aviso: "" });
  nuevoJefe(0);
};
if (E.fase === "empezar") empezar();
if ((E.fase === "pelea" || E.fase === "vs") && toque && dentro(HUIR)) return volver(); // no gasta la llave
if (E.fase === "derrota" && toque) return volver();

// ---------- Pelea: reloj, golpes de la abeja y de los jefes ----------
const numero = function (texto, x, y, color) {
  E.numeros.push({ texto: texto, t: 0, x: x, y: y, color: color });
  if (E.numeros.length > 14) E.numeros.shift();
};
const zonaJefe = function () { return "j" + String(j.termJefeZona(E.dif, E.jefe)).padStart(2, "0"); };
if (E.fase === "vs") { E.t += dt; if (E.t >= VS_SEG) { E.fase = "pelea"; E.t = 0; } }
else if (E.fase === "pelea") {
  E.t += dt;
  const peleaJefe = E.entra >= ENTRA && E.muere <= 0; // el jefe ya llegó y está vivo
  if (E.entra < ENTRA) E.entra += dt;
  // la abeja tira un golpe por ciclo de animación; el daño entra cuando el tiro llega al jefe
  const largo = Math.max(GOLPE.length / FPS, 1 / Math.max(0.1, (j.stats && j.stats.velocidad) || 1)); // un golpe por ataque: la velocidad de ataque de la abeja (como la pelea); si es lenta, espera entre golpes
  E.ciclo += dt;
  if (peleaJefe && E.ciclo >= SALE_TIRO && !E.tiro && !E.tiroSalio) { E.tiro = { t: 0 }; E.tiroSalio = true; }
  if (E.ciclo >= largo) { E.ciclo -= largo; E.tiroSalio = false; }
  if (E.tiro) {
    E.tiro.t += dt;
    if (E.tiro.t >= VUELA) {
      E.tiro = null;
      if (E.muere <= 0) {
        const gp = A.peleaExtras.golpeAbeja(largo, runtimeScene); // solo la abeja: compañeros, habilidades y poder pegan aparte (src/pelea_extras.js)
        E.vida = Math.max(0, E.vida - gp.dano); E.sacudida = 0.18; E.espera = 0.3;
        numero(String(Math.round(gp.dano)), JEFE_X + 130 + (Math.random() - 0.5) * 140, PISO - 380 + Math.random() * 40, gp.critico ? "255;58;48" : "255;255;255");
      }
    }
  }
  // el jefe pega cada termCadaGolpe segundos: anima el golpe y el daño entra en el cuadro PEGA_CUADRO
  if (peleaJefe) {
    E.timerJefe += dt;
    if (E.golpeJefe < 0 && E.timerJefe >= MAZ.termCadaGolpe) { E.timerJefe = 0; E.golpeJefe = 0; E.pego = false; }
    if (E.golpeJefe >= 0) {
      E.golpeJefe += dt;
      if (!E.pego && E.golpeJefe * JEFE_FPS >= PEGA_CUADRO) {
        E.pego = true;
        const d = j.termGolpe(E.dif, E.jefe);
        E.abeja = Math.max(0, E.abeja - d); E.sacudidaAbeja = 0.18;
        numero(String(Math.round(d)), ABEJA_X + 120 + (Math.random() - 0.5) * 60, PISO - 300, "255;255;255");
      }
      if (E.golpeJefe * JEFE_FPS >= 8) E.golpeJefe = -1;
    }
  }
  // el jefe cae: se desvanece y entra el siguiente (o se ganó)
  if (E.vida <= 0 && E.muere <= 0) { E.muere = 0.01; E.tiro = null; }
  if (E.muere > 0) {
    E.muere += dt;
    if (E.muere >= 0.6) {
      if (E.jefe + 1 >= JEFES) { // ¡los 5! gasta la llave y da los premios
        const r = j.termGanar(E.dif); U.guardar();
        // el cartel de premio aparece de vuelta en la Cámara de Mazmorras (como la Caza del Oso)
        const pr = r && r.premios;
        estado.mazPremio = { premios: pr ? [{ que: "diamante", cant: pr.diamantes }, { que: "ticket_habilidades", cant: pr.ticketsHabilidad }, { que: "ticket_companeros", cant: pr.ticketsCompanero }] : [], t: 0 };
        return volver();
      }
      nuevoJefe(E.jefe + 1);
    }
  }
  if (E.abeja <= 0) { E.fase = "derrota"; E.res = { dificultad: E.dif, porque: "vida" }; }        // la abeja cayó: no gasta la llave
  else if (E.t >= SEGUNDOS) { E.fase = "derrota"; E.res = { dificultad: E.dif, porque: "tiempo" }; } // se acabó el reloj
}
if (E.fase === "pelea" || E.fase === "vs") {
  // barra de vida: la franja dorada espera un ratito y después baja (como la de los jefes)
  const frac = E.vidaMax ? E.vida / E.vidaMax : 1;
  if (E.espera > 0) E.espera -= dt; else E.lento = Math.max(frac, (E.lento === undefined ? 1 : E.lento) - Math.max(0.6, ((E.lento || 1) - frac) * 4) * dt);
}
E.sacudida = Math.max(0, (E.sacudida || 0) - dt);
E.sacudidaAbeja = Math.max(0, (E.sacudidaAbeja || 0) - dt);
(E.numeros || []).forEach(function (n) { n.t += dt; });
if (E.numeros) E.numeros = E.numeros.filter(function (n) { return n.t < 0.9; });

// ---------- Todo lo que se prende y se apaga según la fase ----------
A.peleaExtras.ocultar(runtimeScene); // habilidades y compañeros: paso() muestra lo que va
[todos("TxtTTDano"), todos("SprTTFondo")].forEach(function (l) { l.forEach(function (o) { U.mostrar(o, false); }); });
["TxtTTTitulo", "TxtTTContador", "TxtTTReloj", "TxtTTPanel", "TxtTTPanelDif", "TxtTTHuir", "TxtTTHuirNota", "TxtTTResTitulo", "TxtTTResTexto", "TxtTTResCerrar",
  "SprTTResCinta", "SprTTPanel", "SprTTPanelIcono", "SprTTBotonRojo", "SprTTJefe", "SprTTAbeja", "SprTTTiro", "SprTTVs", "SprTTCalavera",
  "SprTTRelojJefe", "SprTTRelojBarra", "SprTTRelojRelleno"]
  .forEach(function (n) { todos(n).forEach(function (o) { U.mostrar(o, false); }); });

// =====================================================================
// PELEA (y, al perder, el cartel de Derrota encima)
// =====================================================================
{
  const quien = j.termJefe(E.dif, E.jefe), esRey = quien === "rey";
  // fondo: el campo con termiteros
  const fo = todos("SprTTFondo")[0];
  // mientras entra cada jefe la abeja camina y el fondo se corre a la izquierda (como LoM)
  const avance = (E.jefe + Math.min(1, E.fase === "vs" ? 0 : E.entra / ENTRA)) * AVANCE;
  if (fo && (animar(fo, FONDO) || animar(fo, FONDO_PROV))) ubicar(fo, -Math.min(avance, 1378 * FONDO_ESC - 720), 0, FONDO_ESC);
  else { R(0, 0, 720, 820, "150;100;60"); R(0, 600, 720, 820, "100;65;40"); }
  // cartel del título, contador de jefes (calavera + "1/5") y reloj
  R(110, 18, 610, 62, "60;35;20", 220);
  const tp = obj("TxtTTTitulo"); U.mostrar(tp, true); U.centrarEn(tp, NOMBRE + " " + E.dif, 360, 40);
  const tc = obj("TxtTTContador"), cal = obj("SprTTCalavera");
  U.mostrar(tc, true); U.centrarEn(tc, (Math.min(JEFES, E.jefe + 1)) + " / " + JEFES, 378, 84);
  if (cal && tc) { const a = tc.getAABB(); ubicar(cal, a.min[0] - 36, 84 - 15, 30 / 236); }
  const resta = E.fase === "vs" ? SEGUNDOS : Math.max(0, SEGUNDOS - (E.t || 0));
  const reloj = function (s) { s = Math.ceil(s); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
  const trj = obj("TxtTTReloj"); U.mostrar(trj, true);
  const rlj = obj("SprTTRelojJefe"), rba = obj("SprTTRelojBarra"), rre = obj("SprTTRelojRelleno");
  if (rlj && rba && rre) { // los mismos dibujos del reloj del jefe de la pantalla Juego (reloj de arena + barra de madera)
    const s = 0.9, x0 = 224, y0 = 108; // la barra mide 358x55 en el dibujo
    ubicar(rlj, x0 - 56 * s, y0 - 20 * s, s / 2); ubicar(rba, x0, y0, s);
    const paso = Math.ceil(20 * resta / SEGUNDOS), an = (resta < 15 ? "r" : "c") + String(Math.max(1, paso)).padStart(2, "0");
    ubicar(rre, x0 + 13 * s, y0 + 11 * s, s); U.mostrar(rre, paso > 0);
    if (rre.__anim !== an) { rre.__anim = an; rre.setAnimationName(an); }
    U.centrarEn(trj, reloj(resta), x0 + 180 * s, y0 + 26 * s);
  } else {
    R(200, 102, 540, 132, "30;30;50"); R(204, 106, 204 + 332 * resta / SEGUNDOS, 128, "80;190;255");
    U.centrarEn(trj, reloj(resta), 370, 117);
  }
  // el jefe: entra caminando desde la derecha, pega cada tanto, parpadea al recibir y se desvanece al caer
  const jefe = obj("SprTTJefe");
  if (jefe) {
    // sus cuadros si ya existen; si no, su dibujo quieto; si tampoco, un jefe de zona (provisorio)
    const tieneDibujo = animar(jefe, quien), nj = tieneDibujo ? CUADROS_JEFE[quien] : zonaJefe();
    const cu = U.cuadrosBichos(runtimeScene, [nj])[nj];
    const ESC = esRey ? REY_ESC : JEFE_ESC, X0 = esRey ? REY_X : JEFE_X;
    const camina = E.entra < ENTRA, x = X0 + (camina ? (1 - E.entra / ENTRA) * ENTRA_DIST : 0);
    let lado = 400;
    if (cu) {
      let tipo = "golpe", n = 0;
      if (E.golpeJefe >= 0 && cu.golpe) n = Math.min(cu.golpe - 1, Math.floor(E.golpeJefe * JEFE_FPS));
      else if (cu.caminar && (camina || VUELAN[nj])) { tipo = "caminar"; n = Math.floor((E.t || 0) * CAMINA_FPS) % cu.caminar; }
      U.ponerDibujo(runtimeScene, jefe, U.nombreCuadroBicho(nj, tipo, n), "v520"); jefe.__anim = "v520"; lado = 520;
    } else if (!tieneDibujo) animar(jefe, nj);
    const sac = E.sacudida > 0 ? Math.sin(E.sacudida * 90) * 6 : 0;
    ubicar(jefe, x + sac - (lado - 400) * ESC / 2, PISO - lado * ESC, ESC);
    if (jefe.setOpacity) jefe.setOpacity(E.muere > 0 ? Math.max(0, Math.round(255 * (1 - E.muere / 0.6))) : E.sacudida > 0.09 ? 150 : 255);
    // su barra de vida, arriba de la cabeza (como la del oso)
    if (E.muere <= 0) {
      const frac = E.vidaMax ? E.vida / E.vidaMax : 1, cx = x + 200 * ESC, y = PISO - 400 * ESC - 36, an = 180, al = 18;
      R(cx - an / 2 - 3, y - 3, cx + an / 2 + 3, y + al + 3, "45;26;14"); R(cx - an / 2, y, cx + an / 2, y + al, "22;14;12");
      R(cx - an / 2, y, cx - an / 2 + an * Math.max(frac, E.lento || 0), y + al, "255;196;45");
      R(cx - an / 2, y, cx - an / 2 + an * frac, y + al, "222;48;48"); R(cx - an / 2, y, cx - an / 2 + an * frac, y + al / 2, "255;135;120", 120);
    }
  }
  // la abeja: cuadros del golpe de su skin si existen; si no, la skin quieta con un saltito. Parpadea cuando le pegan.
  const abeja = obj("SprTTAbeja");
  if (abeja) {
    const skin = j.skinAbeja();
    const camina = E.fase === "pelea" && E.entra < ENTRA && E.muere <= 0, nCam = ((gdjs.abeja.CUADROS_SKINS || {})[skin] || {}).caminar || 0;
    const cuadro = GOLPE[Math.min(GOLPE.length - 1, Math.floor((E.fase === "pelea" ? E.ciclo : 0) * FPS))];
    let ok = !!U.cuadrosSkin(runtimeScene, skin) && animar(abeja, "v"), alto = 224; // solo la skin en uso queda cargada
    if (ok) { // camina hacia el jefe que llega; después le pega
      if (camina && nCam) U.ponerCuadro(runtimeScene, abeja, skin, "caminar", Math.floor((E.t || 0) * CAMINA_FPS_ABEJA) % nCam);
      else U.ponerCuadro(runtimeScene, abeja, skin, "golpe", cuadro);
    }
    if (!ok) {
      alto = 320;
      const probar = [skin].concat(j.skinsAlternativas ? j.skinsAlternativas() : []).concat(["base"]);
      for (let k = 0; k < probar.length && !ok; k++) ok = animar(abeja, probar[k]);
    }
    const esc = 230 / alto, salto = ok && alto === 320 && E.fase === "pelea" ? Math.abs(Math.sin(E.ciclo * Math.PI / (GOLPE.length / FPS))) * 10 : 0;
    ubicar(abeja, ABEJA_X, PISO - 230 - salto, esc);
    if (abeja.setOpacity) abeja.setOpacity(255); // sin parpadeo al recibir (Agustin 18-dic: sin efecto de daño en la abeja)
    // su barra de vida verde, arriba de la cabeza
    const frac = E.abejaMax ? E.abeja / E.abejaMax : 1, cx = ABEJA_X + 115, y = PISO - 262, an = 120, al = 12;
    R(cx - an / 2 - 2, y - 2, cx + an / 2 + 2, y + al + 2, "30;30;30"); R(cx - an / 2, y, cx + an / 2, y + al, "60;40;40");
    R(cx - an / 2, y, cx - an / 2 + an * frac, y + al, "90;210;80"); R(cx - an / 2, y, cx - an / 2 + an * frac, y + al / 2, "170;250;150", 120);
  }
  // habilidades, poder y compañeros (src/pelea_extras.js): la fila abajo de la pelea, con el mismo AUTO de la pelea
  if (E.fase === "pelea" || E.fase === "vs") {
    const qE = esRey ? REY_ESC : JEFE_ESC, qX = (esRey ? REY_X : JEFE_X) + 200 * qE;
    A.peleaExtras.paso(runtimeScene, E, { dt: dt, toque: toque, dentro: dentro, filaY: 728, carga: E.fase === "pelea", pintor: pintor, tapa: obj("DibujoPX") || arriba,
      activo: E.fase === "pelea" && E.entra >= ENTRA && E.muere <= 0 && E.vida > 0,
      blanco: { x: qX, y: PISO - 200 * qE, piso: PISO }, abeja: { x: ABEJA_X, piso: PISO },
      pegar: function (gp) {
        E.vida = Math.max(0, E.vida - gp.dano); E.sacudida = 0.18;
        const col = gp.critico ? "255;58;48" : "255;255;255"; // solo blanco y rojo (Agustin 19-dic)
        numero(String(Math.round(gp.dano)), qX + (Math.random() - 0.5) * 160, PISO - 400 * qE - 20 + Math.random() * 60, col);
      } });
  } else A.peleaExtras.paso(runtimeScene, E, { dt: 0, filaY: 728, ver: false, abeja: { x: ABEJA_X, piso: PISO }, blanco: { x: 0, y: 0, piso: PISO }, pegar: function () {} });
  // el tiro (una versión chiquita del arma, como la pelea)
  const tiro = obj("SprTTTiro");
  if (tiro && E.tiro) {
    const fam = j.familiaArma();
    const anim = TIRO_CLASE[fam] ? "efecto_" + TIRO_CLASE[fam] : fam.indexOf("espadachin") === 0 ? "efecto_espada" : "efecto_aguijon";
    if (animar(tiro, anim) || animar(tiro, "efecto_aguijon")) {
      const p = E.tiro.t / VUELA;
      ubicar(tiro, 230 + p * 200, 560 - Math.sin(p * Math.PI) * 30, 0.32);
      if (tiro.setAngle) tiro.setAngle(anim === "efecto_espada" ? 90 : 0);
    }
  } else if (E.tiro) circulo(pintor, 270 + E.tiro.t / VUELA * 200, 600, 10, "255;210;60");
  // números de daño que suben (blancos/amarillos al jefe, rojos a la abeja)
  const nums = todos("TxtTTDano");
  (E.numeros || []).forEach(function (n, i) {
    const t = nums[i]; if (!t) return;
    U.mostrar(t, true); U.ponerColor(t, n.color || "255;255;255");
    U.centrarEn(t, n.texto, n.x, n.y - n.t * 70);
  });
  // VS al empezar
  if (E.fase === "vs") {
    RA(0, 0, 720, 820, "0;0;0", 110);
    const vs = obj("SprTTVs"), esc = 0.9 - 0.4 * Math.min(1, E.t / 0.3);
    if (vs) ubicar(vs, 360 - 300 * esc, 400 - 285 * esc, esc);
  }
  // panel de abajo, como el de LoM (igual que la Caza del Oso): recuadro con el mensaje, "Desafío Actual" y Huir con su aviso
  const enRes = E.fase === "derrota" && E.res;
  const panel = obj("SprTTPanel"), dp = obj("DibujoPanel") || pintor;
  const rr = function (x1, y1, x2, y2, r, c, op) {
    if (!dp) return; dp.setFillColor(c); dp.setFillOpacity(op === undefined ? 255 : op);
    if (dp.drawRoundedRectangle) dp.drawRoundedRectangle(x1, y1, x2, y2, r); else dp.drawRectangle(x1, y1, x2, y2);
  };
  if (panel) ubicar(panel, 0, PANEL.y, 720 / 1440); // dibujo de 1440x920
  else { R(0, 820, 720, 1280, "190;160;120"); R(0, 824, 720, 1280, "246;234;210"); }
  const C = PANEL.caja;
  rr(C.x1 - 2, C.y1 - 2, C.x2 + 2, C.y2 + 2, 14, "205;185;150");
  rr(C.x1, C.y1, C.x2, C.y2, 12, "240;229;205");
  if (!enRes) {
    const tpa = obj("TxtTTPanel"); U.mostrar(tpa, true);
    U.centrarEn(tpa, "¡Nos atacan! Las termitas mandaron a sus jefes\na cuidar el tesoro. ¡Pegales duro y llevate el premio!", 360, C.y1 + 52);
    const td = obj("TxtTTPanelDif"); U.mostrar(td, true); U.centrarEn(td, "Desafío Actual", 376, C.y1 + 134);
    const ic = obj("SprTTPanelIcono");
    if (ic && td) { const a = td.getAABB(), lado = 36, esc = lado / ICONO_LADO; ubicar(ic, a.min[0] - lado - 8, C.y1 + 129 - lado / 2, esc); if (ic.setAngle) ic.setAngle((estado.tiempo || 0) * 120 % 360); }
    for (let k = 0; k < 24; k++) { const w = 150 - k * 5; U.rect(dp, 360 - w - 40, C.y1 + 110, 360 + w + 40, C.y1 + 146, "60;40;25", 8); }
  }
  const br = obj("SprTTBotonRojo");
  if (br) ubicar(br, HUIR.x1 - 12, HUIR.y1 - 14, (HUIR.x2 - HUIR.x1 + 24) / 320);
  else { R(HUIR.x1, HUIR.y1, HUIR.x2, HUIR.y2, "100;20;15"); R(HUIR.x1 + 4, HUIR.y1 + 4, HUIR.x2 - 4, HUIR.y2 - 4, "210;55;45"); }
  const th = obj("TxtTTHuir"); U.mostrar(th, !enRes); U.centrarEn(th, "Huir", (HUIR.x1 + HUIR.x2) / 2, (HUIR.y1 + HUIR.y2) / 2);
  const thn = obj("TxtTTHuirNota"); U.mostrar(thn, !enRes); U.centrarEn(thn, "No se gasta la llave, pero tampoco recibís\nlos premios del Tesoro de las Termitas.", 360, 1222);
}
// ---------- "Derrota": todo oscuro, la cinta y el porqué ----------
if (E.fase === "derrota" && E.res) {
  RA(0, 0, 720, 1280, "0;0;0", 215);
  const P = PREMIO, rc = obj("SprTTResCinta");
  if (rc) ubicar(rc, 360 - 1160 * P.cinta / 2, P.cintaY, P.cinta);
  else { RA(80, P.cintaY + 8, 640, P.cintaY + 98, "40;50;110"); RA(86, P.cintaY + 14, 634, P.cintaY + 92, "70;90;170"); }
  const rt = obj("TxtTTResTitulo"); U.mostrar(rt, true); U.centrarEn(rt, "Derrota", 360, P.cintaY + 52);
  const rx = obj("TxtTTResTexto"); U.mostrar(rx, true);
  U.centrarEn(rx, (E.res.porque === "vida" ? "Los jefes te vencieron." : "Se acabó el tiempo.") + " No se gastó la llave.\n\nPara hacerte más fuerte:\nabrí la colmena para conseguir mejor equipo\ny conseguí habilidades y compañeros en la Tienda.", 360, P.textoY);
  const rcz = obj("TxtTTResCerrar"); U.mostrar(rcz, true); U.centrarEn(rcz, "Tocá en cualquier lado para cerrar", 360, P.cerrarY);
}
