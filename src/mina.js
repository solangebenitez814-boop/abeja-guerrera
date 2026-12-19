// =====================================================================
// PANTALLA "Mina": la Mina de las Termitas, con el modo de juego de Agustin (17-dic). Se entra desde el Pueblo.
//   arriba:  la vida de la abeja en la mina, los picos que quedan hoy y el ámbar (el mineral)
//   medio:   2 cuevas tapadas: elegís una y adentro sale, al azar (hoja Mina):
//              Soldado Termita  → pelea: oro; quita un cuarto de la vida
//              Mena de ámbar    → se pica: ámbar; gasta 1 pico
//              Rey Termita      → (pocas chances) pelea: más ámbar, más oro y un compañero; quita la mitad de la vida
//              Oso Mielero      → (jackpot) se lo persigue: más oro, más ámbar, colmenas, un compañero y una habilidad
//            Antes de pelear con el soldado o el rey se elige Pelear o Huir (pedido de Agustin); huir no cuesta nada.
//            El oso no pregunta: sale un cartel de ¡JACKPOT! y se lo persigue directo (pedido de Agustin).
//            Las peleas usan habilidades, poder y compañeros (src/pelea_extras.js) y la abeja pega a su velocidad de ataque.
//            Al terminar sale el cartel de premios (casilleros con el color de su rareza) y se abren 2 cuevas nuevas.
//   profundidad (pedido de Agustin): ganar o picar baja 1 capa, huir sube 1 a 5, el oso baja 2 a 5 de golpe; más abajo, más
//            premios (+1 % por capa) y compañeros y habilidades de mejor rareza (cada 5 capas, hasta un tope).
//   abajo:   la lista de lo que puede salir. El día se termina sin picos o sin vida; todo vuelve al otro día.
// La lógica (sorteo, premios, vida y picos) está en src/core.js (j.mina, j.minaElegir, j.minaCobrar...).
// Arte reusado: fondo_termitero.jpg (adentro de la mina), Soldado y Rey Termita, Oso Mielero, flecha_mejora (flechas
// verdes del dibujo de Agustin), cinta_titulo, la X. Dibujos de Agustin (17-dic): la cueva (mina_cueva.png; al elegirla
// se abre con los cuadros de su video, animacion/bichos/cueva_abre_N.png), la mena (mina_mena.png), el pico y el ámbar.
// Si falta alguno, se dibuja con formas como antes.
// Medidas en píxeles de la pantalla de 720 x 1280.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, f = j.formato;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };
let toque = U.toque(runtimeScene); // (la dinamita arrastrada lo usa y lo anula)
const dentro = function (c) { return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2; };

U.avanzar(runtimeScene); // la pelea de siempre sigue corriendo
const dt = Math.min(0.1, runtimeScene.getTimeManager().getElapsedTime() / 1000);

const pintor = obj("Dibujo"), arriba = obj("DibujoArriba");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };
const RA = function (x1, y1, x2, y2, c, op) { U.rect(arriba, x1, y1, x2, y2, c, op); };
const circulo = function (p, x, y, r, c, op) { if (p && p.drawCircle) { p.setFillColor(c); p.setFillOpacity(op === undefined ? 255 : op); p.drawCircle(x, y, r); } };
const elipse = function (p, x, y, an, al, c, op) { // centro, ancho y alto
  if (!p) return; p.setFillColor(c); p.setFillOpacity(op === undefined ? 255 : op);
  if (p.drawEllipse) p.drawEllipse(x, y, an, al); else p.drawRectangle(x - an / 2, y - al / 2, x + an / 2, y + al / 2);
};
const rr = function (p, x1, y1, x2, y2, rad, c, op) {
  if (!p) return; p.setFillColor(c); p.setFillOpacity(op === undefined ? 255 : op);
  if (p.drawRoundedRectangle) p.drawRoundedRectangle(x1, y1, x2, y2, rad); else p.drawRectangle(x1, y1, x2, y2);
};
const ubicar = function (spr, x, y, esc) { if (!spr) return; U.mostrar(spr, true); spr.setScale(esc); spr.setX(x); spr.setY(y); };
const animar = function (spr, nombre) { // cambia la animación si existe; devuelve si existe
  if (!spr) return false;
  if (spr.__anim === nombre) return true;
  spr.setAnimationName(nombre);
  if (spr.getAnimationName() !== nombre) return false;
  spr.__anim = nombre; return true;
};
const m = j.mina();

// ---------- Zonas y medidas ----------
const CUEVAS = [{ cx: 182, cy: 400 }, { cx: 538, cy: 400 }].map(function (c) { return Object.assign(c, { x1: c.cx - 160, y1: c.cy - 140, x2: c.cx + 160, y2: c.cy + 150 }); });
const CUEVA = { an: 230, al: 190 };                                   // tamaño de la boca de la cueva
const CERRAR = { cx: 668, cy: 52, lado: 84 };                         // la X (vuelve al Pueblo)
const SALIR = { x1: CERRAR.cx - 46, y1: CERRAR.cy - 46, x2: CERRAR.cx + 46, y2: CERRAR.cy + 46 };
const PISO = 712, ABEJA_X = 40, RIVAL_X = 380, ESC_RIVAL = { soldado: 0.8, rey: 1.0, oso: 0.75, mena: 0.8 };
const CUADROS = { soldado: "jsol", rey: "jrey", oso: "joso" };       // cuadros de Gemini (animacion/bichos/...)
const FONDO_ESC = 820 / 702;                                         // fondo_termitero.jpg (1638x702)
const TIRO_CLASE = { mago: "esfera", mago_luz: "sol", mago_oscuridad: "luna", arquero: "flecha", arquero_luz: "flecha_dorada", arquero_oscuridad: "virote" };
const GOLPE = [1, 2, 3, 4, 4, 5, 6, 7], FPS = 12, SALE_TIRO = 3 / 12, VUELA = 0.22; // cuadros del golpe de la abeja (como la pelea)
const RIVAL_FPS = 14, PEGA_CUADRO = 4, CADA_GOLPE = 1.4, GOLPES_RIVAL = 1; // el rival pega 1 vez (lo que quita la hoja)
const GOLPES_ABEJA = 2, PRIMER_GOLPE_RIVAL = 0.5;
const PICO_T = [0, 0.08, 0.16, 0.3, 0.42, 0.62, 0.8];                  // cuándo arranca cada cuadro del pico (el 5.º = pega) y cuándo termina
const DINAMITA = { cx: 335, cy: 770, lado: 84 };                       // la dinamita (lugar que marcó Agustin): se arrastra hasta la mena
const EXPLOSION_FPS = 12, EXPLOSION_PICO = 3, EXPLOSION_ESC = 1.25;      // cuadros de su explosión (el 4.º es el más grande: ahí se rompe)
const MENA = { x1: 380, y1: 430, x2: 710, y2: 730 }, GOLPES_MENA = 2;  // la mena se rompe con 2 toques tuyos (pedido de Agustin)                    // pedido de Agustin: las peleas duran 2 golpes de la abeja
const CUEVA_FPS = 20, CUEVA_ESC = 0.88;                              // la cueva que se abre: cuadros por segundo y tamaño (dibujo de 461 x 353)
const CUEVA_ABRE = ((A.CUADROS_BICHOS || {}).cueva || {}).abre || 0;  // cuántos cuadros tiene la animación (0 = sin dibujo)
const ENTRA = 0.8, APARECE = CUEVA_ABRE ? CUEVA_ABRE / CUEVA_FPS : 0.7, JACKPOT_SEG = 2.2; // segundos que tarda en entrar el rival / en abrirse la cueva / el cartel ¡JACKPOT! del oso
const LISTA = { y: 860, alto: 86 };                                   // lista de abajo (qué puede salir)
const BOTONES = { pelear: { x1: 70, y1: 1060, x2: 330, y2: 1150 }, huir: { x1: 390, y1: 1060, x2: 650, y2: 1150 } }; // Pelear o Huir
const CHANCES = function (p) { return p >= 0.25 ? "Común" : p >= 0.05 ? "Raro" : "¡Muy raro!"; };

// ---------- Estado de esta pantalla ----------
if (!estado.minaE) estado.minaE = { fase: "elegir", t: 0 };
const E = estado.minaE;
if (E.fase !== "premio" && m.elegida < 0) E.fase = "elegir";            // (cambió el día o se volvió a entrar)
if (E.fase === "elegir" && m.elegida >= 0) E.fase = "aparece";          // se salió en medio de una pelea: vuelve a empezar
const opcion = function () { return m.elegida >= 0 ? j.minaOpcion(m.cuevas[m.elegida]) : null; };
const empezarAccion = function () {
  const o = opcion(), mena = o.codigo === "mena";
  // la mena se pica solo con la abeja; con los rivales la vida alcanza para 2 golpes de la abeja (el 2.º siempre lo termina)
  const largo = Math.max(GOLPE.length / FPS, 1 / Math.max(0.1, (j.stats && j.stats.velocidad) || 1));
  const v = mena ? Math.max(1, Math.round(j.stats.dps * (1 + (j.stats.danoJefe || 0)) * o.segundos)) : Math.max(1, Math.round(j.stats.dps * (1 + (j.stats.danoJefe || 0)) * largo * GOLPES_ABEJA));
  Object.assign(E, { fase: "accion", t: 0, extras: null, ciclo: 0, tiro: null, tiroSalio: false, numeros: [], sacudida: 0, sacudidaAbeja: 0,
    vida: v, vidaMax: v, entra: 0, golpeRival: -1, timerRival: CADA_GOLPE - PRIMER_GOLPE_RIVAL, golpes: 0, golpesAbeja: 0, perdida: 0, muere: 0, picoT: null, toques: 0, golpeando: false, dinamita: null, conDinamita: false });
};
const avisar = function (s) { E.aviso = s; E.timerAviso = 0; };

// ---------- Toques ----------
// ---------- Dinamita: se aprieta, se arrastra y se suelta sobre la mena (la rompe de un golpe, sin gastar picos) ----------
{
  const entrada = runtimeScene.getGame().getInputManager(), o = opcion();
  const menaVisible = o && o.codigo === "mena" && (E.fase === "decidir" || (E.fase === "accion" && !E.golpeando && E.muere <= 0 && !E.dinamita));
  const apretado = entrada.isMouseButtonPressed && entrada.isMouseButtonPressed(0);
  const xy = runtimeScene.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
  const enIcono = Math.abs(xy[0] - DINAMITA.cx) < DINAMITA.lado * 0.7 && Math.abs(xy[1] - DINAMITA.cy) < DINAMITA.lado * 0.7;
  if (apretado && !E.arrastra && menaVisible && m.dinamitas > 0 && enIcono && !E.yaApretado) E.arrastra = { x: xy[0], y: xy[1] };
  E.yaApretado = !!apretado;
  if (E.arrastra) {
    E.arrastra.x = xy[0]; E.arrastra.y = xy[1];
    if (toque || !apretado) { // la soltó
      const suelta = toque || { x: xy[0], y: xy[1] };
      if (menaVisible && suelta.x >= MENA.x1 && suelta.x <= MENA.x2 && suelta.y >= MENA.y1 && suelta.y <= MENA.y2) {
        if (E.fase === "decidir") empezarAccion();
        E.entra = ENTRA; E.dinamita = { t: 0, x: suelta.x, y: suelta.y }; E.conDinamita = true; E.fase = "accion"; E.t = 0;
      }
      E.arrastra = null; toque = null; // ese toque ya se usó
    }
  }
}
if (toque && dentro(SALIR) && E.fase !== "premio") { E.aviso = ""; return U.irA(runtimeScene, "Pueblo"); }
if (E.fase === "elegir" && toque) {
  const i = CUEVAS.findIndex(function (c) { return dentro(c); });
  if (i >= 0) {
    const r = j.minaElegir(i);
    if (typeof r === "string") { if (r) avisar(r); }
    else { E.fase = "aparece"; E.t = 0; U.guardar(); }
  }
} else if (E.fase === "decidir" && toque) {
  if (dentro(BOTONES.pelear)) { E.fase = "accion"; E.entra = ENTRA; E.t = 0; E.ciclo = 0; }
  else if (dentro(BOTONES.huir)) {
    const h = j.minaHuir(); U.guardar(); E.fase = "elegir"; E.t = 0;
    avisar(h && h.subio ? "Huiste: subiste " + h.subio + " capa" + (h.subio > 1 ? "s" : "") + " (capa " + h.capa + ")" : "Huiste: ya estabas en la capa 1");
  }
} else if (E.fase === "premio" && toque && (E.t || 0) > 0.6) { E.fase = "elegir"; E.res = null; E.t = 0; }

// ---------- Avance ----------
const numero = function (texto, x, y, color) {
  E.numeros.push({ texto: texto, t: 0, x: x, y: y, color: color });
  if (E.numeros.length > 14) E.numeros.shift();
};
E.t = (E.t || 0) + dt;
if (E.fase === "aparece" && E.t >= APARECE) { // antes de pelear: Pelear o Huir; el oso es ¡JACKPOT! y va directo
  empezarAccion(); const c = opcion().codigo;
  if (c === "oso") { E.fase = "jackpot"; E.t = 0; U.sonido(runtimeScene, "jackpot"); } else E.fase = "decidir"; // la mena también pregunta: Picar o Huir (pedido de Agustin)
}
if ((E.fase === "decidir" || E.fase === "jackpot") && E.entra < ENTRA) E.entra += dt;
if (E.fase === "jackpot" && E.t >= JACKPOT_SEG) { E.fase = "accion"; E.t = 0; E.ciclo = 0; }
if (E.fase === "accion") {
  const o = opcion(), pelea = o.codigo !== "mena";
  const listo = E.entra >= ENTRA && E.muere <= 0;
  if (E.entra < ENTRA) E.entra += dt;
  // la abeja tira un golpe por ataque (a su velocidad de ataque real); el daño entra cuando el tiro llega
  const largo = Math.max(GOLPE.length / FPS, 1 / Math.max(0.1, (j.stats && j.stats.velocidad) || 1));
  if (!pelea) {
    // la mena: la abeja pica solo cuando tocás la mena (cada toque, 1 golpe; con 2 se rompe)
    if (E.dinamita) { // la explosión: en el cuadro más grande la mena se rompe
      // espera (hasta 1,5 s) a que estén cargados los cuadros de la explosión, así siempre se ve
      const listaX = U.cuadrosBichos(runtimeScene, ["explosion", "pico", "cueva"]).explosion;
      E.dinamita.espera = (E.dinamita.espera || 0) + dt;
      if (listaX || !(A.CUADROS_BICHOS || {}).explosion || E.dinamita.espera > 1.5) { if (!E.dinamita.sono) { E.dinamita.sono = true; U.sonido(runtimeScene, "dinamita"); } E.dinamita.t += dt; } // suena cuando arranca la explosión
      if (E.dinamita.t * EXPLOSION_FPS >= EXPLOSION_PICO && E.muere <= 0 && E.vida > 0) { E.vida = 0; E.sacudida = 0.3; U.sonido(runtimeScene, "ambar_roto"); }
    }
    if (listo && !E.dinamita && toque && dentro(MENA) && !E.golpeando && (E.toques || 0) < GOLPES_MENA) { E.toques = (E.toques || 0) + 1; E.golpeando = true; E.ciclo = 0; E.tiroSalio = false; E.picoT = 0; }
    if (typeof E.picoT === "number") E.picoT += dt;
    if (E.golpeando) {
      E.ciclo += dt;
      if (E.ciclo >= SALE_TIRO && !E.tiro && !E.tiroSalio) { E.tiro = { t: 0 }; E.tiroSalio = true; }
      if (E.ciclo >= GOLPE.length / FPS) { E.ciclo = 0; E.golpeando = false; }
    }
  } else {
    E.ciclo += dt;
    if (listo && E.ciclo >= SALE_TIRO && !E.tiro && !E.tiroSalio) { E.tiro = { t: 0 }; E.tiroSalio = true; }
    if (E.ciclo >= largo) { E.ciclo -= largo; E.tiroSalio = false; }
  }
  if (E.tiro) {
    E.tiro.t += dt;
    if (E.tiro.t >= VUELA) {
      E.tiro = null;
      if (E.muere <= 0) {
        const gp = A.peleaExtras.golpeAbeja(largo, runtimeScene); // solo la abeja: compañeros, habilidades y poder pegan aparte
        E.vida = Math.max(0, E.vida - gp.dano); E.sacudida = 0.18;
        E.golpesAbeja = (E.golpesAbeja || 0) + 1;
        if (pelea && E.golpesAbeja >= GOLPES_ABEJA) E.vida = 0; // 2 golpes y listo
        if (!pelea) E.vida = E.golpesAbeja >= GOLPES_MENA ? 0 : E.vidaMax * (1 - E.golpesAbeja / GOLPES_MENA); // la mena: cada golpe, la mitad
        if (!pelea) U.sonido(runtimeScene, E.vida <= 0 ? "ambar_roto" : "ambar_golpe"); // sonidos de Agustin (18-dic)
        numero((gp.critico ? "Crítico " : "") + f(gp.dano), RIVAL_X + 150 + (Math.random() - 0.5) * 140, PISO - 360 + Math.random() * 40, gp.critico ? "255;220;60" : "255;255;255");
      }
    }
  }
  // el soldado y el rey pegan (cada golpe quita un tercio de lo que dice la hoja); el oso solo escapa; la mena no pega
  if (pelea && listo && (o.vida || 0) > 0) {
    E.timerRival += dt;
    if (E.golpeRival < 0 && E.golpes < GOLPES_RIVAL && E.timerRival >= CADA_GOLPE) { E.timerRival = 0; E.golpeRival = 0; E.pego = false; }
    if (E.golpeRival >= 0) {
      E.golpeRival += dt;
      if (!E.pego && E.golpeRival * RIVAL_FPS >= PEGA_CUADRO) {
        E.pego = true; E.golpes++;
        const q = o.vida / GOLPES_RIVAL; E.perdida = Math.min(o.vida, E.perdida + q); E.sacudidaAbeja = 0.18;
        numero("-" + Math.round(q * 100) + " %", ABEJA_X + 120 + (Math.random() - 0.5) * 60, PISO - 300, "255;90;80");
      }
      if (E.golpeRival * RIVAL_FPS >= 8) E.golpeRival = -1;
    }
  }
  if (E.vida <= 0 && E.muere <= 0) { E.muere = 0.01; E.tiro = null; }
  if (E.muere > 0) {
    E.muere += dt;
    if (E.muere >= 0.6) { // ganó (o rompió la mena): premios, vida, pico y 2 cuevas nuevas
      E.res = j.minaCobrar(E.conDinamita); U.guardar();
      E.fase = "premio"; E.t = 0;
    }
  }
}
E.sacudida = Math.max(0, (E.sacudida || 0) - dt);
E.sacudidaAbeja = Math.max(0, (E.sacudidaAbeja || 0) - dt);
(E.numeros || []).forEach(function (n) { n.t += dt; });
if (E.numeros) E.numeros = E.numeros.filter(function (n) { return n.t < 0.9; });

// ---------- Todo lo que se prende y se apaga ----------
A.peleaExtras.ocultar(runtimeScene); // habilidades y compañeros: paso() muestra lo que va
["SprMinaAbeja", "SprMinaRival", "SprMinaTiro", "SprMinaCueva", "SprMinaMena", "SprMinaPicoGolpe", "SprMinaDinamita", "SprMinaExplosion", "TxtMinaDinamitas", "SprMinaFlecha", "SprMinaCinta", "SprMinaPremio", "SprMinaLista",
  "TxtMinaCueva", "TxtMinaMsg", "TxtMinaDano", "TxtMinaResTitulo", "TxtMinaResTexto", "TxtMinaResCant", "TxtMinaResCerrar", "TxtMinaAviso", "SprMinaBoton", "TxtMinaBoton", "TxtMinaDecidir", "TxtMinaJackpot", "SprMinaJackpotRayos", "SprMinaJackpotCartel", "SprMinaJackpotPremio"]
  .forEach(function (n) { todos(n).forEach(function (o) { U.mostrar(o, false); }); });

// =====================================================================
// Fondo: adentro del termitero (dibujo de Agustin); abajo, la madera
// =====================================================================
const mad = obj("SprFondoMadera"); if (mad) ubicar(mad, 0, 0, 1); else R(0, 0, 720, 1280, "120;80;45");
const fo = obj("SprMinaFondo");
if (fo) ubicar(fo, -(1638 * FONDO_ESC - 720) / 2, 0, FONDO_ESC); else { R(0, 0, 720, 820, "95;60;40"); R(0, 600, 720, 820, "70;45;30"); }

// ---------- Cartel de arriba: título, vida, picos y ámbar ----------
{
  rr(pintor, 150, 14, 570, 64, 14, "60;35;20", 225);
  U.centrarEn(obj("TxtMinaTitulo"), "Mina de las Termitas", 360, 39);
  const vidaVer = Math.max(0, m.vida - (E.fase === "accion" ? E.perdida || 0 : 0));
  const y = 82;
  rr(pintor, 14, y, 706, y + 66, 12, "40;24;14", 210);
  // recarga (pedido de Agustin): 25 % de vida cada 2 h y 1 pico cada 30 min, con el reloj del celular; lleno, no corre
  const hms = function (seg) { seg = Math.ceil(seg); const h = Math.floor(seg / 3600), mi = Math.floor(seg / 60) % 60, se = seg % 60; return (h ? h + ":" + String(mi).padStart(2, "0") : mi) + ":" + String(se).padStart(2, "0"); };
  const fv = j.minaFaltaVida(), fp = j.minaFaltaPico(), P = A.BALANCE.parametros;
  U.centrarEn(obj("TxtMinaVidaT"), fv > 0 ? "+" + Math.round((P.minaVidaRecarga || 0.25) * 100) + " % en " + hms(fv) : "Vida llena", 171, y + 53);
  // vida (corazón + barra)
  const spVida = obj("SprMinaVida"); // la abejita de Agustin; sin dibujo, el corazón
  if (spVida && animar(spVida, "vida")) ubicar(spVida, 23, y - 1, 60 / 256);
  else { circulo(pintor, 40, y + 22, 11, "220;50;60"); circulo(pintor, 56, y + 22, 11, "220;50;60"); R(34, y + 24, 62, y + 32, "220;50;60");
    for (let k = 0; k < 12; k++) R(36 + k, y + 30 + k, 60 - k, y + 31 + k, "220;50;60"); }
  const bx = 76, bw = 190;
  R(bx - 3, y + 13, bx + bw + 3, y + 41, "20;12;8"); R(bx, y + 16, bx + bw, y + 38, "70;40;35");
  R(bx, y + 16, bx + bw * vidaVer, y + 38, vidaVer > 0.3 ? "90;200;80" : "230;80;60"); R(bx, y + 16, bx + bw * vidaVer, y + 26, "255;255;255", 60);
  U.centrarEn(obj("TxtMinaVida"), Math.round(vidaVer * 100) + " %", bx + bw / 2, y + 27);
  // picos (una piqueta dibujada)
  const px = 282, spPico = obj("SprMinaPico");
  if (spPico && animar(spPico, "pico")) ubicar(spPico, px - 4, y + 2, 48 / 256);
  else R(px + 14, y + 12, px + 20, y + 44, "140;85;40"); if (!(spPico && spPico.__anim === "pico")) { R(px, y + 8, px + 36, y + 16, "170;170;190"); R(px, y + 8, px + 6, y + 22, "170;170;190"); R(px + 30, y + 8, px + 36, y + 22, "170;170;190"); }
  U.centrarEn(obj("TxtMinaPicos"), f(m.picos) + "/" + f(j.minaPicosDia()), px + 82, y + 27);
  U.centrarEn(obj("TxtMinaPicosT"), fp > 0 ? "+1 en " + hms(fp) : "Picos llenos", px + 60, y + 53);
  // dinamitas (pedido de Agustin: también arriba, siempre)
  const dx = 412, spDA = obj("SprMinaDinamitaArriba");
  if (spDA && animar(spDA, "dinamita")) ubicar(spDA, dx + 16, y + 1, 60 / 400);
  const fdA = j.minaFaltaDinamita(), hA = Math.ceil(fdA);
  U.centrarEn(obj("TxtMinaDinamitasArriba"), "x" + m.dinamitas, dx + 76, y + 27);
  U.centrarEn(obj("TxtMinaDinamitaT"), m.dinamitas === 0 && fdA > 0 ? "+1 en " + Math.floor(hA / 3600) + ":" + String(Math.floor(hA / 60) % 60).padStart(2, "0") : "", dx + 52, y + 53);
  // ámbar
  const ax = 540, spAmbar = obj("SprMinaAmbar");
  if (spAmbar && animar(spAmbar, "ambar")) ubicar(spAmbar, ax, y + 3, 46 / 256);
  else {
    circulo(pintor, ax + 18, y + 26, 18, "150;80;10"); circulo(pintor, ax + 18, y + 26, 14, "255;170;40"); circulo(pintor, ax + 13, y + 21, 5, "255;230;150");
    if (!pintor || !pintor.drawCircle) R(ax + 4, y + 12, ax + 32, y + 40, "255;170;40");
  }
  U.centrarEn(obj("TxtMinaAmbar"), f(m.ambar), ax + 92, y + 27);
  // profundidad: la capa en la que estás y cuánto más dan los premios
  rr(pintor, 14, 156, 176, 216, 12, "40;24;14", 210);
  U.centrarEn(obj("TxtMinaCapa"), "Capa " + m.capa + "\npremios +" + Math.round((j.minaMult() - 1) * 100) + " %", 95, 186);
}

// =====================================================================
// Las 2 cuevas (elegir) o la pelea / la mena (acción)
// =====================================================================
const terminada = j.minaTerminada();
if (E.fase === "elegir" || E.fase === "aparece" || E.fase === "premio") {
  const cuevaAbierta = E.fase === "aparece" ? m.elegida : -1;
  const op0 = opcion(), cuCueva = U.cuadrosBichos(runtimeScene, ["cueva"].concat(op0 && CUADROS[op0.codigo] ? [CUADROS[op0.codigo]] : op0 && op0.codigo === "mena" ? ["pico", "explosion"] : [])).cueva; // ya carga al rival (o el pico)
  const sprCuevas = todos("SprMinaCueva");
  CUEVAS.forEach(function (c, i) {
    const sc = sprCuevas[i];
    const abre = cuevaAbierta === i && cuCueva && cuCueva.abre;
    if (sc && (abre ? sc.__anim === "v" || animar(sc, "quieta") : animar(sc, "quieta"))) {
      // el dibujo de Agustin; la elegida se abre con los cuadros de su video (polvo, miel, destello)
      const an = 461 * CUEVA_ESC, al = 353 * CUEVA_ESC;
      if (abre) { U.ponerDibujo(runtimeScene, sc, U.nombreCuadroBicho("cueva", "abre", Math.min(cuCueva.abre - 1, Math.floor(E.t * CUEVA_FPS))), "v"); sc.__anim = "v"; }
      ubicar(sc, c.cx - an / 2, c.cy + 150 - al, CUEVA_ESC);
      if (sc.setOpacity) sc.setOpacity(terminada ? 110 : 255);
    }
    const conDibujo = !!(sc && (sc.__anim === "quieta" || sc.__anim === "v"));
    const sacude = cuevaAbierta === i && !conDibujo ? Math.sin(E.t * 60) * 4 : 0, cx = c.cx + sacude, cy = c.cy;
    if (!conDibujo) {
    // la cueva con formas (si falta el dibujo): roca alrededor, boca oscura y un brillo adentro
    elipse(pintor, cx, cy + 10, CUEVA.an + 56, CUEVA.al + 56, "90;58;36");
    elipse(pintor, cx, cy, CUEVA.an + 34, CUEVA.al + 28, "125;84;52");
    [[-104, -60, 40], [96, -70, 36], [-122, 36, 32], [120, 44, 30], [0, -104, 38]].forEach(function (p) { circulo(pintor, cx + p[0], cy + p[1], p[2], "140;96;60"); circulo(pintor, cx + p[0] - 8, cy + p[1] - 10, p[2] * 0.4, "170;125;85"); });
    elipse(pintor, cx, cy + 6, CUEVA.an, CUEVA.al, "38;22;16");
    elipse(pintor, cx, cy + 18, CUEVA.an - 40, CUEVA.al - 44, "16;9;8");
    R(cx - CUEVA.an / 2 + 10, cy + CUEVA.al / 2 - 16, cx + CUEVA.an / 2 - 10, cy + CUEVA.al / 2 + 26, "110;74;46"); // piso de la entrada
    if (cuevaAbierta === i) elipse(pintor, cx, cy + 18, (CUEVA.an - 40) * Math.min(1, E.t / APARECE), (CUEVA.al - 44) * Math.min(1, E.t / APARECE), "255;220;120", 150);
    }
    // el signo de pregunta (todas tapadas hasta elegir) y las flechas verdes del dibujo de Agustin
    const tq = todos("TxtMinaCueva")[i];
    if (!terminada && E.fase === "elegir") {
      U.mostrar(tq, true); U.centrarEn(tq, "?", cx, cy + 14 + Math.sin((estado.tiempo || 0) * 3 + i) * 6);
      const fl = todos("SprMinaFlecha")[i], sube = Math.sin((estado.tiempo || 0) * 5) * 8;
      if (fl) { ubicar(fl, (i === 0 ? 292 : 428) - 48 + (i === 0 ? sube : -sube) * 0.6, 556 - sube, 1); if (fl.setAngle) fl.setAngle(i === 0 ? -40 : 40); } // apuntan a cada cueva, como el dibujo
    }
    if (!conDibujo && (terminada || E.fase !== "elegir")) elipse(pintor, cx, cy + 6, CUEVA.an, CUEVA.al, "0;0;0", terminada ? 150 : 0);
  });
  const msg = obj("TxtMinaMsg"); U.mostrar(msg, E.fase !== "premio");
  if (terminada) {
    const sinVida = m.vida <= 1e-9, falta = sinVida ? j.minaFaltaVida() : j.minaFaltaPico(), P = A.BALANCE.parametros;
    const dos = function (n) { return String(Math.floor(n)).padStart(2, "0"); }, s = Math.ceil(falta);
    U.centrarEn(msg, (sinVida ? "Sin vida" : "Sin picos") + ": esperá un ratito.\n" + (sinVida ? "Vuelve " + Math.round((P.minaVidaRecarga || 0.25) * 100) + " % de vida" : "Vuelve 1 pico") + " en " + dos(s / 3600) + ":" + dos(s / 60 % 60) + ":" + dos(s % 60), 448, 198);
  } else U.centrarEn(msg, E.fase === "aparece" ? "¡Adentro!" : "Elegí una cueva", 400, 185);
  if (E.fase !== "premio") { if (terminada) rr(pintor, 190, 160, 706, 236, 16, "0;0;0", 170); else rr(pintor, 230, 160, 570, 210, 12, "0;0;0", 120); }
  // la abeja espera entre las cuevas
  ponerAbeja(false);
} else {
  // ---------- Acción: pelea (soldado, rey, oso) o picar la mena ----------
  const o = opcion(), codigo = o.codigo;
  rr(pintor, 190, 160, 706, 210, 12, "0;0;0", 120);
  const msg = obj("TxtMinaMsg"); U.mostrar(msg, true);
  U.centrarEn(msg, codigo === "mena" ? (E.dinamita ? "¡BOOM! La dinamita rompe la mena" : E.fase === "accion" ? "¡Tocá la mena para picarla! (" + Math.min(GOLPES_MENA, E.toques || 0) + "/" + GOLPES_MENA + ")" : "¡Una mena de ámbar! A picar") : codigo === "oso" ? "¡El Oso Mielero! Que no se escape" : "¡" + o.nombre + "!", 448, 185);
  const esc = ESC_RIVAL[codigo] || 0.8, camina = E.entra < ENTRA, x = RIVAL_X + (camina && codigo !== "mena" ? (1 - E.entra / ENTRA) * 260 : 0);
  const sac = E.sacudida > 0 ? Math.sin(E.sacudida * 90) * 6 : 0;
  const spMena = obj("SprMinaMena");
  const etapaMena = E.muere > 0 ? "rota" : (E.golpesAbeja || 0) >= 1 ? "rajada" : "mena"; // dibujos de Agustin: entera, rajada y rota (si faltan, la entera)
  if (codigo === "mena" && spMena && (animar(spMena, etapaMena) || animar(spMena, etapaMena === "rota" ? "rajada" : "mena") || animar(spMena, "mena"))) {
    // la mena: el dibujo de Agustin (roca con cristales de ámbar); tiembla con cada golpe y se desvanece al romperse
    const cx = x + 160 + sac, frac = E.vidaMax ? E.vida / E.vidaMax : 1, op = E.muere > 0 ? Math.max(0, Math.round(255 * (1 - E.muere / 0.6))) : 255;
    const esM = 0.58; // dibujos de 600 x 520 (entera, rajada y rota alineadas por el piso de tierra)
    ubicar(spMena, cx - 300 * esM, PISO + 6 - 520 * esM, esM);
    if (spMena.setOpacity) spMena.setOpacity(spMena.__anim === "rota" ? Math.max(0, Math.round(255 * (1 - Math.max(0, E.muere - 0.3) / 0.3))) : E.sacudida > 0.09 ? Math.min(op, 170) : op);
    // el pico (dibujo de Agustin) pega en la mena con cada toque: se levanta y baja justo cuando entra el golpe
    // siempre con la explosión en la lista: si no, se suelta y no llega a verse
    const pg = obj("SprMinaPicoGolpe"), cuPico = U.cuadrosBichos(runtimeScene, ["pico", "explosion", "cueva"]).pico; const finPico = PICO_T[PICO_T.length - 1];
    if (pg && cuPico && cuPico.golpe && typeof E.picoT === "number" && E.picoT < finPico + 0.2) {
      // la grilla de Agustin: se levanta, baja, pega (estallido justo cuando entra el golpe) y rebota
      const t = E.picoT; let n = 0; while (n < PICO_T.length - 2 && t >= PICO_T[n + 1]) n++;
      U.ponerDibujo(runtimeScene, pg, U.nombreCuadroBicho("pico", "golpe", Math.min(cuPico.golpe - 1, n)), "v"); pg.__anim = "v";
      if (pg.setAngle) pg.setAngle(0); if (pg.flipX) pg.flipX(false);
      const e = 0.62; ubicar(pg, cx - 30 - 202 * e, PISO - 226 - 360 * e, e); // el estallido (202, 360 del cuadro) cae arriba de la roca
      if (pg.setOpacity) pg.setOpacity(t > finPico ? Math.max(0, Math.round(255 * (1 - (t - finPico) / 0.2))) : 255);
    } else if (pg && E.golpeando && animar(pg, "pico")) {
      const ti = SALE_TIRO + VUELA, t = E.ciclo;
      const ang = t < ti * 0.6 ? -10 - 40 * (t / (ti * 0.6)) : t < ti ? -50 + 85 * ((t - ti * 0.6) / (ti * 0.4)) : 35; // espejado: mango a la izquierda, la punta baja sobre la roca
      const e = 0.62, w = 250 * e, h = 256 * e;
      if (pg.flipX) pg.flipX(true);
      ubicar(pg, cx - 60 - w / 2, PISO - 270 - h / 2, e);
      if (pg.setAngle) pg.setAngle(ang);
      if (pg.setOpacity) pg.setOpacity(t > ti + 0.15 ? Math.max(0, Math.round(255 * (1 - (t - ti - 0.15) / 0.2))) : 255);
    }
    // aviso: tocá la mena (una manito que late encima mientras falten golpes)
    if (E.fase === "accion" && E.entra >= ENTRA && !E.golpeando && (E.toques || 0) < GOLPES_MENA && E.muere <= 0) {
      const late = 1 + Math.sin((estado.tiempo || 0) * 8) * 0.12;
      circulo(arriba, cx, PISO - 130, 46 * late, "255;240;180", 70); circulo(arriba, cx, PISO - 130, 30 * late, "255;255;255", 60);
    }
    barraVida(cx, PISO - 270, frac);
  } else if (codigo === "mena") {
    // la mena con formas (si falta el dibujo): una roca con vetas de ámbar que se va rajando
    const cx = x + 160 + sac, piso = PISO, frac = E.vidaMax ? E.vida / E.vidaMax : 1, op = E.muere > 0 ? Math.max(0, Math.round(255 * (1 - E.muere / 0.6))) : 255;
    elipse(pintor, cx, piso - 8, 300, 40, "0;0;0", Math.round(op * 0.35));
    elipse(pintor, cx, piso - 110, 280, 220, "95;80;70", op); elipse(pintor, cx - 10, piso - 125, 240, 180, "130;112;98", op); elipse(pintor, cx - 30, piso - 160, 120, 70, "165;148;132", op);
    [[-60, -110, 26], [40, -150, 32], [70, -80, 20], [-10, -60, 18], [-80, -170, 16]].forEach(function (p) { circulo(pintor, cx + p[0], piso + p[1], p[2], "180;95;10", op); circulo(pintor, cx + p[0], piso + p[1], p[2] * 0.78, "255;170;40", op); circulo(pintor, cx + p[0] - p[2] * 0.3, piso + p[1] - p[2] * 0.3, p[2] * 0.3, "255;235;160", op); });
    const grietas = Math.floor((1 - frac) * 5);
    for (let k = 0; k < grietas; k++) { const gx = cx - 80 + k * 40; R(gx, piso - 200 + k * 12, gx + 6, piso - 120 + k * 6, "40;30;25", op); R(gx, piso - 150 + k * 6, gx + 26, piso - 144 + k * 6, "40;30;25", op); }
    barraVida(cx, piso - 250, frac);
  } else {
    const spr = obj("SprMinaRival");
    if (spr) {
      const nb = CUADROS[codigo], cu = U.cuadrosBichos(runtimeScene, [nb, "cueva"])[nb]; // (la cueva queda cargada para la próxima)
      let lado = 400;
      if (cu) {
        let tipo = "caminar", n = Math.floor(E.t * 20) % (cu.caminar || 1);
        if (codigo !== "oso" && E.golpeRival >= 0 && cu.golpe) { tipo = "golpe"; n = Math.min(cu.golpe - 1, Math.floor(E.golpeRival * RIVAL_FPS)); }
        else if (codigo !== "oso" && !camina && cu.golpe) { tipo = "golpe"; n = 0; } // quieto: primer cuadro del golpe
        U.ponerDibujo(runtimeScene, spr, U.nombreCuadroBicho(nb, tipo, n), "v520"); spr.__anim = "v520"; lado = 520;
      } else animar(spr, codigo);
      const salto = codigo === "oso" ? Math.abs(Math.sin(E.t * 7)) * 10 : 0;
      ubicar(spr, x + sac - (lado - 400) * esc / 2, PISO - lado * esc - salto, esc);
      if (spr.setOpacity) spr.setOpacity(E.muere > 0 ? Math.max(0, Math.round(255 * (1 - E.muere / 0.6))) : E.sacudida > 0.09 ? 150 : 255);
    } else elipse(pintor, x + 200 * esc, PISO - 200 * esc, 300 * esc, 380 * esc, "120;60;30");
    if (E.muere <= 0) barraVida(x + 200 * esc, PISO - 400 * esc - 36, E.vidaMax ? E.vida / E.vidaMax : 1);
  }
  ponerAbeja(true);
  // habilidades, poder y compañeros (src/pelea_extras.js) en las peleas; picando la mena solo pega la abeja
  if (codigo !== "mena" && E.fase === "accion") {
    const bx = x + 200 * esc;
    A.peleaExtras.paso(runtimeScene, E, { dt: dt, toque: toque, dentro: dentro, filaY: 728, pintor: pintor, tapa: obj("DibujoPX") || arriba,
      activo: E.fase === "accion" && E.entra >= ENTRA && E.muere <= 0 && E.vida > 0,
      blanco: { x: bx, y: PISO - 200 * esc, piso: PISO }, abeja: { x: ABEJA_X, piso: PISO },
      pegar: function (gp) {
        E.vida = Math.max(0, E.vida - gp.dano); E.sacudida = 0.18;
        const col = gp.critico ? "255;220;60" : gp.tipo === "companero" ? "160;225;255" : "255;170;60";
        numero((gp.critico ? "Crítico " : "") + f(gp.dano), bx + (Math.random() - 0.5) * 160, PISO - 400 * esc - 20 + Math.random() * 60, col);
      } });
  }
  // el tiro (una versión chiquita del arma, como la pelea)
  const tiro = obj("SprMinaTiro");
  if (codigo === "mena") { /* en la mena pega el pico, sin tiro */ }
  else if (tiro && E.tiro) {
    const fam = j.familiaArma();
    const anim = TIRO_CLASE[fam] ? "efecto_" + TIRO_CLASE[fam] : fam.indexOf("espadachin") === 0 ? "efecto_espada" : "efecto_aguijon";
    if (animar(tiro, anim) || animar(tiro, "efecto_aguijon")) {
      const p = E.tiro.t / VUELA;
      ubicar(tiro, 230 + p * 220, 560 - Math.sin(p * Math.PI) * 30, 0.32);
      if (tiro.setAngle) tiro.setAngle(anim === "efecto_espada" ? 90 : 0);
    }
  } else if (E.tiro) circulo(pintor, 270 + E.tiro.t / VUELA * 220, 600, 10, "255;210;60");
  // números que suben (blancos/amarillos al rival, rojos a la abeja)
  const nums = todos("TxtMinaDano");
  (E.numeros || []).forEach(function (n, i) {
    const t = nums[i]; if (!t) return;
    U.mostrar(t, true); U.ponerColor(t, n.color || "255;255;255");
    U.centrarEn(t, n.texto, n.x, n.y - n.t * 70);
  });
}
if (E.fase !== "accion" || opcion().codigo === "mena") A.peleaExtras.paso(runtimeScene, E, { dt: 0, filaY: 728, ver: false, abeja: { x: ABEJA_X, piso: PISO }, blanco: { x: 0, y: 0, piso: PISO }, pegar: function () {} });

// ---------- Pelear o Huir (antes de cada pelea), encima de la lista de abajo ----------
if (E.fase === "decidir") {
  const o = opcion(), costo = o.vida ? "Te quita " + (o.vida === 0.25 ? "un cuarto" : o.vida === 0.5 ? "la mitad" : Math.round(o.vida * 100) + " %") + " de la vida" : "No te quita vida";
  const partes = []; if (o.oro) partes.push("oro"); if (o.ambar) partes.push("ámbar"); if (o.colmenas) partes.push("colmenas"); if (o.companeros) partes.push("compañero"); if (o.habilidades) partes.push("habilidad");
  RA(0, 820, 720, 1280, "20;12;8", 235);
  const td = obj("TxtMinaDecidir"); U.mostrar(td, true);
  U.centrarEn(td, o.codigo === "mena" ? "¡Una mena de ámbar!\nSi la picás da " + partes.join(", ") + " y gastás " + (o.picos || 1) + " pico" + ((o.picos || 1) > 1 ? "s" : "") + ".\nSe rompe con " + GOLPES_MENA + " toques" + (m.dinamitas > 0 ? "\no arrastrando la dinamita (sin gastar picos)" : "") + ".\nSi huís no gastás pico,\npero subís de 1 a 5 capas."
    : "¡Apareció el " + o.nombre + "!\nSi peleás, siempre ganás: da " + partes.join(", ") + ".\n" + costo + ". Si huís no perdés vida,\npero subís de 1 a 5 capas.", 360, 940);
  const bs = todos("SprMinaBoton"), ts = todos("TxtMinaBoton");
  [["pelear", o.codigo === "mena" ? "Picar" : "Pelear", "verde"], ["huir", "Huir", "rojo"]].forEach(function (d, i) {
    const b = BOTONES[d[0]], s = bs[i];
    if (s && animar(s, d[2])) ubicar(s, b.x1 - 10, b.y1 - 14, (b.x2 - b.x1 + 20) / 320);
    else { RA(b.x1, b.y1, b.x2, b.y2, d[2] === "verde" ? "40;120;40" : "120;30;25"); RA(b.x1 + 4, b.y1 + 4, b.x2 - 4, b.y2 - 4, d[2] === "verde" ? "90;190;70" : "210;60;45"); }
    U.mostrar(ts[i], true); U.centrarEn(ts[i], d[1], (b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2);
  });
}

// ---------- ¡JACKPOT! (salió el Oso Mielero): destello, rayos que giran, cartel que late y premios que saltan ----------
// Arte de Agustin (17-dic), en partes para moverlas: mina_jackpot_rayos.png, mina_jackpot_cartel.png y 6 premios (mina_jackpot_<moneda|moneda_canto|ambar_a|ambar_b|colmena|estrella>.png)
if (E.fase === "jackpot") {
  const t = E.t, entra = Math.min(1, t / 0.25), late = 1 + Math.sin(t * 14) * 0.04 * entra;
  if (t < 0.35) RA(0, 0, 720, 1280, "255;240;180", Math.round(220 * (1 - t / 0.35)));       // destello
  RA(0, 0, 720, 1280, "0;0;0", 110);
  const cx = 360, cy = 430;
  const ray = obj("SprMinaJackpotRayos"), cartel = obj("SprMinaJackpotCartel");
  if (ray && animar(ray, "rayos")) { // los rayos crecen y giran detrás del cartel
    const e = (0.3 + 1.3 * Math.min(1, t / 0.35)) * (1 + Math.sin(t * 5) * 0.03), lado = 512 * e;
    ubicar(ray, cx - lado / 2, cy - lado / 2, e); if (ray.setAngle) ray.setAngle(t * 35); if (ray.setOpacity) ray.setOpacity(Math.round(235 * entra));
  } else {
    for (let k = 0; k < 16; k++) { // rayos con código (si falta el dibujo)
      const a = k * Math.PI / 8 + t * 1.2, w = 18;
      for (let r = 60; r < 420; r += 22) { const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; RA(x - w / 2, y - w / 2, x + w / 2, y + w / 2, k % 2 ? "255;210;60" : "255;160;40", Math.round(120 * entra * (1 - r / 460))); }
    }
    circulo(arriba, cx, cy, 150 * entra, "255;200;60", 90); circulo(arriba, cx, cy, 100 * entra, "255;240;170", 110);
  }
  // premios que saltan desde el centro (las monedas giran: de frente y de canto)
  const PJ = ["moneda", "ambar_a", "colmena", "moneda", "estrella", "ambar_b", "moneda", "ambar_a", "colmena", "moneda", "estrella", "ambar_b"];
  todos("SprMinaJackpotPremio").forEach(function (sp, k) {
    const t0 = 0.12 + k * 0.1, tt0 = t - t0; if (tt0 < 0 || k >= PJ.length) return; const tt = tt0 % 1.15; // fuente: cada uno vuelve a saltar
    let n = PJ[k]; const gira = n === "moneda" && Math.floor(tt / 0.09 + k) % 2 === 1; if (gira) n = "moneda_canto";
    if (!animar(sp, "jp_" + n)) return;
    const a = -Math.PI / 2 + (k % 2 ? 1 : -1) * (0.35 + (k * 37 % 6) * 0.11), v = 560 + (k * 53 % 5) * 50;
    const x = cx + Math.cos(a) * v * tt, y = cy + 40 + Math.sin(a) * v * tt + 1000 * tt * tt;
    const esc = 0.42 + (k % 3) * 0.06; ubicar(sp, x - 80 * esc, y - 80 * esc, esc);
    if (sp.setAngle) sp.setAngle(n.indexOf("moneda") === 0 ? 0 : (k % 2 ? 1 : -1) * tt * 220);
  });
  // el cartel: entra de golpe con rebote y late
  const tj = obj("TxtMinaJackpot");
  if (cartel && animar(cartel, "cartel")) {
    const u = Math.min(1, t / 0.3), k = u < 1 ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 1;
    const e = 0.72 * Math.max(0.05, k) * late;
    ubicar(cartel, cx - 450 * e, cy - 20 - 198 * e, e);
  } else {
    U.mostrar(tj, true);
    if (tj && tj.setCharacterSize) tj.setCharacterSize(Math.round(96 * (0.4 + 0.6 * entra) * late));
    U.centrarEn(tj, "¡JACKPOT!", cx, cy - 20);
  }
  const td = obj("TxtMinaDecidir"); U.mostrar(td, t > 0.4); U.centrarEn(td, "¡Salió el Oso Mielero!\nAtrapalo antes de que se escape", cx, cy + (cartel && cartel.__anim === "cartel" ? 190 : 90));
}

// barra de vida del rival (como la de los jefes de las mazmorras)
function barraVida(cx, y, frac) {
  const an = 180, al = 18;
  R(cx - an / 2 - 3, y - 3, cx + an / 2 + 3, y + al + 3, "45;26;14"); R(cx - an / 2, y, cx + an / 2, y + al, "22;14;12");
  R(cx - an / 2, y, cx - an / 2 + an * frac, y + al, "222;48;48"); R(cx - an / 2, y, cx - an / 2 + an * frac, y + al / 2, "255;135;120", 120);
}
// la abeja: en la pelea pega (cuadros del golpe de su skin) y camina mientras entra el rival; eligiendo, se queda quieta
function ponerAbeja(peleando) {
  const abeja = obj("SprMinaAbeja");
  if (!abeja) return;
  const skin = j.skinAbeja(), C = (gdjs.abeja.CUADROS_SKINS || {})[skin] || {};
  const x = peleando ? ABEJA_X : 360 - 85, piso = peleando ? PISO : 800, alto0 = peleando ? 230 : 170;
  let ok = !!U.cuadrosSkin(runtimeScene, skin) && animar(abeja, "v"), alto = 224;
  if (ok) {
    if (!peleando) { if (C.quieto) U.ponerCuadro(runtimeScene, abeja, skin, "quieto", Math.floor((estado.tiempo || 0) * 12) % C.quieto); else U.ponerCuadro(runtimeScene, abeja, skin, "golpe", 0); }
    else if (E.entra < ENTRA && C.caminar) U.ponerCuadro(runtimeScene, abeja, skin, "caminar", Math.floor(E.t * 18) % C.caminar);
    else U.ponerCuadro(runtimeScene, abeja, skin, "golpe", GOLPE[Math.min(GOLPE.length - 1, Math.floor(E.ciclo * FPS))]);
  }
  if (!ok) {
    alto = 320;
    const probar = [skin].concat(j.skinsAlternativas ? j.skinsAlternativas() : []).concat(["base"]);
    for (let k = 0; k < probar.length && !ok; k++) ok = animar(abeja, probar[k]);
  }
  ubicar(abeja, x, piso - alto0, alto0 / alto);
  if (abeja.setOpacity) abeja.setOpacity(255); // sin parpadeo al recibir (Agustin 18-dic: sin efecto de daño en la abeja)
}

// =====================================================================
// Abajo: qué puede salir en las cuevas (con su dibujo, premios y lo que cuesta)
// =====================================================================
{
  rr(pintor, 16, LISTA.y - 34, 704, LISTA.y + 4 * LISTA.alto + 14, 16, "60;38;22", 200);
  U.centrarEn(obj("TxtMinaListaTitulo"), "Qué puede haber en las cuevas (más abajo, más premios)", 360, LISTA.y - 12);
  const sprs = todos("SprMinaLista"), noms = todos("TxtMinaLista"), info = todos("TxtMinaListaInfo");
  (A.BALANCE.mina || []).forEach(function (o, i) {
    const y = LISTA.y + 8 + i * LISTA.alto;
    rr(pintor, 28, y, 692, y + LISTA.alto - 8, 12, i % 2 ? "245;232;205" : "236;220;188");
    U.casilleroPremio(pintor, o.codigo === "oso" ? 6 : o.codigo === "rey" ? 4 : o.codigo === "soldado" ? 1 : 2, 38, y + 6, 66);
    const s = sprs[i];
    if (s && o.codigo === "mena" && animar(s, "mena")) ubicar(s, 40 - 35 * 0.12, y + 14 - 97 * 0.12, 0.12); // la mena: lienzo de 600 x 520 con la roca en (35, 97)
    else if (!(s && animar(s, o.codigo))) { // sin dibujo: una piedrita con ámbar
      circulo(pintor, 71, y + 42, 26, "110;95;85"); circulo(pintor, 64, y + 36, 10, "255;170;40"); circulo(pintor, 82, y + 50, 7, "255;170;40");
      if (!pintor || !pintor.drawCircle) R(50, y + 20, 92, y + 62, "110;95;85");
    } else ubicar(s, 40, y + 7, 62 / 400);
    const partes = [];
    if (o.oro) partes.push("oro"); if (o.ambar) partes.push("ámbar"); if (o.colmenas) partes.push("colmenas");
    if (o.companeros) partes.push("compañero" + (o.companeros > 1 ? "s" : "")); if (o.habilidades) partes.push("habilidad" + (o.habilidades > 1 ? "es" : ""));
    const rz = j.minaRarezas(o), rar = o.companeros || o.habilidades ? " (" + A.BALANCE.rarezasGacha[rz.min].nombre + (rz.max > rz.min ? " a " + A.BALANCE.rarezasGacha[rz.max].nombre : "") + ")" : ""; // según la capa
    const costo = o.vida ? "quita " + (o.vida === 0.25 ? "un cuarto" : o.vida === 0.5 ? "la mitad" : Math.round(o.vida * 100) + " %") + " de la vida" : o.picos ? "gasta " + o.picos + " pico" + (o.picos > 1 ? "s" : "") : "no quita nada";
    const tn = noms[i]; U.texto(tn, o.nombre + "   ·   " + CHANCES(o.prob)); if (tn) { tn.setX(122); tn.setY(y + 4); }
    const ti = info[i]; U.texto(ti, "Da " + partes.join(", ") + "\n" + (rar ? rar.slice(2, -1) + "  ·  " : "") + costo.charAt(0).toUpperCase() + costo.slice(1)); if (ti) { ti.setX(122); ti.setY(y + 32); }
  });
}
// ---------- Dinamita: el ícono (con cuántas hay), la que se arrastra y la explosión ----------
if (E.fase !== "premio" && opcion() && opcion().codigo === "mena" && E.fase !== "aparece") { // abajo, solo cuando salió una mena (pedido de Agustin)
  const o = opcion(), menaVisible = o && o.codigo === "mena" && (E.fase === "decidir" || (E.fase === "accion" && !E.golpeando && E.muere <= 0 && !E.dinamita));
  const sd = obj("SprMinaDinamita"), td = obj("TxtMinaDinamitas"), esc = DINAMITA.lado / 400;
  const late = menaVisible && m.dinamitas > 0 && !E.arrastra ? 1 + Math.sin((estado.tiempo || 0) * 6) * 0.06 : 1;
  rr(pintor, DINAMITA.cx - 50, DINAMITA.cy - 46, DINAMITA.cx + 50, DINAMITA.cy + 46, 16, "40;24;14", menaVisible ? 200 : 140);
  if (sd && animar(sd, "dinamita")) {
    const e2 = esc * late, x = E.arrastra ? E.arrastra.x : DINAMITA.cx, y = E.arrastra ? E.arrastra.y : DINAMITA.cy;
    ubicar(sd, x - 200 * e2, y - 147 * e2, e2);
    if (sd.setOpacity) sd.setOpacity(m.dinamitas > 0 ? (menaVisible || E.arrastra ? 255 : 150) : 90);
  }
  const fd = j.minaFaltaDinamita(), h = Math.ceil(fd);
  U.mostrar(td, true);
  const quedan = m.dinamitas - (E.dinamita && E.fase === "accion" ? 1 : 0);
  U.centrarEn(td, quedan > 0 ? "x" + quedan : fd > 0 ? Math.floor(h / 3600) + ":" + String(Math.floor(h / 60) % 60).padStart(2, "0") : "x0", DINAMITA.cx + 30, DINAMITA.cy + 34);
  if (menaVisible && m.dinamitas > 0 && !E.arrastra && E.fase === "accion" && !E.toques) { /* el cartel de arriba ya dice que se puede picar */ }
  // la explosión (grilla de Agustin) encima de la mena
  const sx = obj("SprMinaExplosion"), cuX = U.cuadrosBichos(runtimeScene, ["explosion", "pico", "cueva"]).explosion;
  if (E.dinamita && sx) {
    const n = Math.floor(E.dinamita.t * EXPLOSION_FPS), total = cuX && cuX.golpe ? cuX.golpe : 0;
    if (total && n < total) {
      U.ponerDibujo(runtimeScene, sx, U.nombreCuadroBicho("explosion", "golpe", n), "v"); sx.__anim = "v";
      const cx = RIVAL_X + 160; ubicar(sx, cx - 150 * EXPLOSION_ESC, PISO - 130 - 150 * EXPLOSION_ESC, EXPLOSION_ESC);
    }
  }
}
// ---------- la X: vuelve al Pueblo ----------
if (E.fase !== "premio" && !U.cerrarX(runtimeScene, CERRAR.cx, CERRAR.cy, CERRAR.lado)) { circulo(pintor, CERRAR.cx, CERRAR.cy, 40, "220;60;50"); R(CERRAR.cx - 30, CERRAR.cy - 6, CERRAR.cx + 30, CERRAR.cy + 6, "255;255;255"); }
if (E.fase === "premio") U.ocultarCerrarX(runtimeScene);

// ---------- Aviso (se borra solo a los 2,5 segundos) ----------
{
  E.timerAviso = (E.timerAviso || 0) + dt;
  if (E.timerAviso > 2.5) E.aviso = "";
  const av = obj("TxtMinaAviso");
  if (av && E.aviso) { U.mostrar(av, true); U.centrarEn(av, E.aviso, 360, 760); const c = U.caja(av, 10); RA(c.x1, c.y1, c.x2, c.y2, "0;0;0", 170); }
}

// =====================================================================
// "Enhorabuena por conseguir": los premios de la cueva (casilleros con el color de su rareza)
// =====================================================================
if (E.fase === "premio" && E.res) {
  const r = E.res, T = E.t;
  RA(0, 0, 720, 1280, "0;0;0", 215);
  const rc = obj("SprMinaCinta");
  if (rc) ubicar(rc, 360 - 1160 * 0.56 / 2, 230, 0.56); else { RA(80, 238, 640, 328, "120;30;25"); RA(86, 244, 634, 322, "200;55;40"); }
  const rt = obj("TxtMinaResTitulo"); U.mostrar(rt, true); U.centrarEn(rt, "Enhorabuena por conseguir", 360, 282);
  const o = j.minaOpcion(r.codigo), otra = j.minaOpcion(r.otra);
  const lista = [];
  [["oro", r.oro], ["ambar", r.ambar], ["colmenas", r.colmenas], ["dinamita", r.dinamitaGanada || 0]].forEach(function (d) { if (d[1] > 0) lista.push({ premio: d[0], cant: d[1] }); });
  (r.items || []).forEach(function (it) { lista.push({ item: it }); });
  const tam = 130, sep = 24, y0 = 520, iconos = todos("SprMinaPremio"), cants = todos("TxtMinaResCant");
  const TAM_ICONO = { oro: 174, diamantes: 183, colmenas: 440, ambar: 256, dinamita: 400 };
  lista.forEach(function (d, i) {
    const t0 = 0.2 + i * 0.25; if (T < t0) return;
    const fila = Math.floor(i / 3), enFila = Math.min(3, lista.length - fila * 3);
    const u = Math.min(1, (T - t0) / 0.24), k = u < 1 ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 1, tt = Math.max(4, tam * k);
    const cx = 360 + ((i % 3) - (enFila - 1) / 2) * (tam + sep), cy = y0 + tam / 2 + fila * (tam + sep), x = cx - tt / 2, y = cy - tt / 2;
    U.casilleroPremio(arriba, d.item ? d.item.rareza : d.premio, x, y, tt);
    const s = iconos[i];
    if (d.item) { if (s && animar(s, (d.item.tipo === "companeros" ? "c" : "h") + String(d.item.k + 1).padStart(2, "0"))) ubicar(s, x + tt * 0.06, y + tt * 0.06, tt * 0.88 / 224); }
    else if (s && animar(s, d.premio)) ubicar(s, x + tt * 0.12, y + tt * 0.1, tt * 0.76 / (TAM_ICONO[d.premio] || 128));
    else { const ax = x + tt / 2, ay = y + tt * 0.45; circulo(arriba, ax, ay, tt * 0.26, "150;80;20"); circulo(arriba, ax, ay, tt * 0.21, "255;180;60"); circulo(arriba, ax - tt * 0.07, ay - tt * 0.06, tt * 0.07, "255;235;170"); } // ámbar (sin dibujo todavía)
    const tx = cants[i];
    if (tx && u >= 1) { U.mostrar(tx, true); U.texto(tx, d.item ? (d.item.nuevo ? "¡Nuevo!" : "") : f(d.cant)); const a = tx.getAABB(); tx.setX(Math.round(x + tt - 8 - (a.max[0] - a.min[0]))); tx.setY(Math.round(y + tt - 6 - (a.max[1] - a.min[1]))); }
  });
  const costo = o.vida ? "Perdiste " + (o.vida === 0.25 ? "un cuarto" : o.vida === 0.5 ? "la mitad" : Math.round(o.vida * 100) + " %") + " de la vida." : r.dinamita ? "Usaste 1 dinamita: no gastaste picos." : o.picos ? "Gastaste " + o.picos + " pico" + (o.picos > 1 ? "s" : "") + "." : "¡No perdiste nada!";
  const rx = obj("TxtMinaResTexto"); U.mostrar(rx, true);
  U.centrarEn(rx, (r.codigo === "oso" ? "¡Jackpot! Atrapaste al Oso Mielero." : r.codigo === "mena" ? (r.dinamita ? "¡La dinamita rompió la mena!" : "Picaste la mena de ámbar.") : "Venciste al " + o.nombre + ".") + "\n" + costo + "\n" +
    (r.bajo > 1 ? "¡El oso te hizo bajar " + r.bajo + " capas de golpe!\nAhora estás en la capa " + m.capa + "." : "Bajaste a la capa " + m.capa + ".") +
    "\nEn la otra cueva había: " + (otra ? otra.nombre : "?"), 360, 410);
  const fila = Math.ceil(lista.length / 3);
  const rcz = obj("TxtMinaResCerrar"); U.mostrar(rcz, T > 0.6); U.centrarEn(rcz, j.minaTerminada() ? "Tocá para cerrar (esperá a que se recarguen la vida o los picos)" : "Tocá para elegir otra cueva", 360, y0 + fila * (tam + sep) + 40);
}
