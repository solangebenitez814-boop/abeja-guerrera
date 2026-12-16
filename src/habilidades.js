// =====================================================================
// PANTALLAS "Habilidades" y "Companeros" (misma distribución que Legend of Mushroom).
// El mismo código sirve para las dos: mira el nombre de la escena.
//   1. cinta roja con el título y el botón (i)
//   2. panel de las 5 habilidades en uso ("Plan 1")
//   3. posesión total: lo que suman a Vida, Ataque y Defensa todas las que tenés
//   4. grilla de 5 columnas con TODAS las habilidades (se arrastra para ver más)
//   5. botones "Equipar automático" y "Mejorar automático"
//   6. pestañas de abajo
// Tocá una habilidad para ver su ficha, equiparla, sacarla o mejorarla.
// Los rectángulos de color van detrás de los íconos (habilidad_01.png ... _38.png).
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato, RG = A.BALANCE.rarezasGacha;
const tipo = runtimeScene.getName() === "Companeros" ? "companeros" : "habilidades";
const esComp = tipo === "companeros";
const H = esComp ? A.BALANCE.companeros : A.BALANCE.habilidades; // la lista de esta pantalla
const RZ = A.BALANCE.razasCompaneros || [];
const otra = esComp ? "Habilidades" : "Companeros";
const SCROLL = "scroll_" + tipo;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };

U.avanzar(runtimeScene);

const pintor = obj("Dibujo"), arriba = obj("DibujoArriba");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };
const RA = function (x1, y1, x2, y2, c, op) { U.rect(arriba, x1, y1, x2, y2, c, op); };
const pct = function (x) { return String(Math.round(x * 1000) / 10).replace(".", ",") + "%"; };
// Pone un texto centrado en cx (y arriba en y)
const centrar = function (t, s, cx, y) {
  if (!t) return;
  U.texto(t, s);
  const a = t.getAABB();
  t.setX(cx - (a.max[0] - a.min[0]) / 2); t.setY(y);
};
const ubicar = function (spr, x, y, esc) { if (!spr) return; U.mostrar(spr, true); spr.setScale(esc); spr.setX(x); spr.setY(y); };
// Parte un texto largo en renglones de hasta n letras
const partir = function (s, n) {
  const out = []; let linea = "";
  String(s).split(" ").forEach(function (p) {
    if (linea && (linea + " " + p).length > n) { out.push(linea); linea = p; } else linea = linea ? linea + " " + p : p;
  });
  if (linea) out.push(linea);
  return out.join("\n");
};

// ---------- Zonas (pantalla de 720 x 1280) ----------
const COL = function (c) { return 84 + 138 * c; };           // centro de cada columna (5 columnas)
const LADO = 112;                                            // lado de un casillero de la grilla
const LUGAR = function (i) { const cx = COL(i); return { x1: cx - 58, y1: 206, x2: cx + 58, y2: 322, cx: cx }; };
const GRILLA = { y1: 432, y2: 1060, fila: 150 };
// Barra de abajo: Compañeros (1), Habilidades (2) y Tienda (3). La pelea es la pantalla base: no tiene botón (pedido de Macarena).
const NAV = function (i) { return i === 0 ? { x1: -999, y1: -999, x2: -998, y2: -998 } : { x1: 240 * (i - 1) + 30, y1: 1214, x2: 240 * (i - 1) + 210, y2: 1280 }; };
const BTN_AUTO = [{ x1: 56, y1: 1098, x2: 328, y2: 1207 }, { x1: 392, y1: 1098, x2: 664, y2: 1207 }];
// Ficha (dibujo ficha_habilidad.png de 983x977, a escala 0,68). FP(x, y) pasa un punto del dibujo a la pantalla.
const FICHA = { x: 26, y: 300, esc: 0.68 };
const FP = function (x, y) { return { x: FICHA.x + x * FICHA.esc, y: FICHA.y + y * FICHA.esc }; };
const FZ = function (x1, y1, x2, y2) { const a = FP(x1, y1), b = FP(x2, y2); return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; };
const DETALLE = FZ(0, 0, 983, 977);
const F_ICONO = FZ(75, 162, 223, 310), F_BARRA = FZ(398, 254, 925, 290), F_CAJA = FZ(78, 349, 918, 732);
const F_POSESION = FZ(109, 634, 881, 692), F_POSESION_OSCURO = 323;
const F_AZUL = FZ(86, 782, 433, 887), F_VERDE = FZ(555, 780, 903, 884);
const F_UNICO = FZ(317, 781, 665, 886); // botón verde solo, al medio (habilidad bloqueada)
const INFO = { x1: 640, y1: 8, x2: 704, y2: 72 };

// Orden de la grilla: primero las que tenés (de mejor a peor rareza), después las que no (de menor a mayor)
const orden = H.map(function (h, k) { return k; }).sort(function (a, b) {
  const ta = j.tiene(tipo, a), tb = j.tiene(tipo, b);
  if (ta !== tb) return ta ? -1 : 1;
  if (ta) return H[b].rareza - H[a].rareza || j.nivelDe(tipo, b) - j.nivelDe(tipo, a) || a - b;
  return H[a].rareza - H[b].rareza || a - b;
});
const filas = Math.ceil(H.length / 5);
const scrollMaximo = Math.max(0, filas * GRILLA.fila - (GRILLA.y2 - GRILLA.y1));
const casillero = function (n) { // n = posición en la grilla
  const cx = COL(n % 5), y1 = GRILLA.y1 + 8 + Math.floor(n / 5) * GRILLA.fila - (estado[SCROLL] || 0);
  return { x1: cx - LADO / 2, y1: y1, x2: cx + LADO / 2, y2: y1 + LADO, cx: cx };
};
const dentroGrilla = function (y1, y2) { return y1 >= GRILLA.y1 && y2 <= GRILLA.y2; };

// ---------- Toques y arrastre (para mover la grilla) ----------
let toque = null;
{
  const entrada = runtimeScene.getGame().getInputManager();
  const xy = runtimeScene.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
  if (entrada.isMouseButtonPressed && entrada.isMouseButtonPressed(0)) {
    if (!estado.arrastre) estado.arrastre = { y: xy[1], scroll: estado[SCROLL] || 0, movio: false, enGrilla: xy[1] >= GRILLA.y1 && xy[1] <= GRILLA.y2 };
    const d = xy[1] - estado.arrastre.y;
    if (Math.abs(d) > 12) estado.arrastre.movio = true;
    if (estado.arrastre.movio && estado.arrastre.enGrilla && estado.detalle === undefined) estado[SCROLL] = estado.arrastre.scroll - d;
  } else {
    const t = U.toque(runtimeScene);
    if (t && !(estado.arrastre && estado.arrastre.movio)) toque = t;
    estado.arrastre = null;
  }
  if (entrada.getMouseWheelDelta && entrada.getMouseWheelDelta()) estado[SCROLL] = (estado[SCROLL] || 0) - entrada.getMouseWheelDelta() / 2;
  estado[SCROLL] = Math.max(0, Math.min(scrollMaximo, estado[SCROLL] || 0));
}
const dentro = function (c) { return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2; };
const avisar = function (s) { estado.mensaje = s; estado.timerMensaje = 3; };
// Palabras de cada pantalla
const W = esComp
  ? { titulo: "Compañero", uno: "un compañero", los: "los compañeros", ficha: "Detalles del Compañero", fuertes: "Equipaste los más fuertes.", nada: "Todavía no tenés compañeros: conseguilos en la Tienda.", conseguir: "Conseguí compañeros en la Tienda.", tocar: "Tocá un compañero para ver su ficha.", faltan: "Faltan fragmentos para mejorarlo.", primero: "Primero conseguilo en la Tienda.", llenos: "Los lugares abiertos están llenos: sacá uno primero.", copias: "fragmentos" }
  : { titulo: "Habilidad", uno: "una habilidad", los: "las habilidades", ficha: "Detalles de Habilidad", fuertes: "Equipaste las más fuertes.", nada: "Todavía no tenés habilidades: conseguilas en la Tienda.", conseguir: "Conseguí habilidades en la Tienda.", tocar: "Tocá una habilidad para ver su ficha.", faltan: "Faltan copias para mejorarla.", primero: "Primero conseguila en la Tienda.", llenos: "Los 5 lugares están llenos: sacá una primero.", copias: "copias" };
const abiertos = j.lugaresAbiertos(tipo);

const btnEquipar = obj("BtnDetEquipar"), btnMejorar = obj("BtnDetMejorar");
// estado.detalle: n° de habilidad con la ficha abierta, -1 = ventana de ayuda (i), undefined = cerrada
// ---------- Ficha grande del compañero (como "Detalles del Compañero" de LoM, con nuestro arte) ----------
const CD = { x1: 20, y1: 70, x2: 700, y2: 1240 };
const CD_X = { x1: 650, y1: 66, x2: 704, y2: 118 };
const CD_IZQ = { x1: 36, y1: 290, x2: 130, y2: 440 }, CD_DER = { x1: 590, y1: 290, x2: 684, y2: 440 };
const CD_AZUL = { x1: 70, y1: 1134, x2: 330, y2: 1230 }, CD_VERDE = { x1: 390, y1: 1134, x2: 650, y2: 1230 }, CD_UNICO = { x1: 230, y1: 1134, x2: 490, y2: 1230 };
const esFichaComp = function () { return esComp && estado.detalle !== undefined && estado.detalle >= 0; };
if (toque && esFichaComp()) {
  const k = estado.detalle, tiene = j.tiene(tipo, k);
  const mover = function (d) { const n = orden.indexOf(k); estado.detalle = orden[(n + d + orden.length) % orden.length]; };
  if (dentro(CD_X) || !dentro(CD)) estado.detalle = undefined;
  else if (dentro(CD_IZQ)) mover(-1);
  else if (dentro(CD_DER)) mover(1);
  else if (!tiene) { if (dentro(CD_UNICO)) { estado.detalle = undefined; estado.tienda = tipo; estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); } }
  else if (dentro(CD_AZUL)) {
    const lugar = g.equipados[tipo].indexOf(k);
    if (lugar >= 0) { j.quitarGacha(tipo, lugar); avisar("Sacaste " + H[k].nombre + "."); }
    else if (j.equiparGacha(tipo, k)) avisar("Equipaste " + H[k].nombre + ".");
    else avisar(j.lugaresAbiertos(tipo) === 0 ? "El primer lugar se abre al vencer la etapa " + j.etapaParaLugar(tipo, 0) + "." : W.llenos);
  } else if (dentro(CD_VERDE)) {
    if (j.puedeSintetizar(k)) { const d = j.sintetizar(k); avisar("Síntesis: +1 fragmento de " + H[d].nombre + "."); }
    else if (j.subir(tipo, k)) avisar("¡" + H[k].nombre + " subió a Lv." + j.nivelDe(tipo, k) + "!");
    else avisar(j.alMaximo(tipo, k) ? "Nivel máximo: juntá " + A.BALANCE.parametros.sintesisFragmentos + " fragmentos y uno de más rareza para la síntesis." : W.faltan);
  }
  toque = null;
}
if (toque && estado.detalle !== undefined) {
  const k = estado.detalle;
  const irTienda = function () { estado.detalle = undefined; estado.tienda = tipo; estado.verResultados = false; return true; };
  if (!dentro(DETALLE)) estado.detalle = undefined;
  else if (k >= 0 && !j.tiene(tipo, k)) { if (dentro(F_UNICO) && irTienda()) return U.irA(runtimeScene, "Tienda"); }
  else if (dentro(F_AZUL)) {
    if (k < 0) estado.detalle = undefined;
    else if (!j.tiene(tipo, k)) { if (irTienda()) return U.irA(runtimeScene, "Tienda"); }
    else {
      const lugar = g.equipados[tipo].indexOf(k);
      if (lugar >= 0) { j.quitarGacha(tipo, lugar); avisar("Sacaste " + H[k].nombre + "."); estado.detalle = undefined; }
      else if (j.equiparGacha(tipo, k)) { avisar("Equipaste " + H[k].nombre + "."); estado.detalle = undefined; }
      else avisar(W.llenos);
    }
  } else if (dentro(F_VERDE)) {
    if (k < 0) { if (irTienda()) return U.irA(runtimeScene, "Tienda"); }
    else if (!j.tiene(tipo, k)) avisar(W.primero);
    else if (esComp && j.puedeSintetizar(k)) { const d = j.sintetizar(k); avisar("Síntesis: +1 fragmento de " + H[d].nombre + "."); }
    else if (j.subir(tipo, k)) avisar("¡" + H[k].nombre + " subió a Lv." + j.nivelDe(tipo, k) + "!");
    else avisar(j.alMaximo(tipo, k) ? (esComp ? "Nivel máximo: juntá " + A.BALANCE.parametros.sintesisFragmentos + " fragmentos y un compañero de más rareza para la síntesis." : "Ya está en su nivel máximo.") : W.faltan);
  }
  toque = null;
}
if (toque) {
  if (dentro(INFO)) estado.detalle = -1;
  else if (U.tocoJefe(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "JefeInfinito"); } // jefe infinito (esquina de abajo a la derecha)
  else if (U.tocoMazmorras(toque)) { estado.mensaje = ""; estado.mazScroll = 0; return U.irA(runtimeScene, "Mazmorras"); }
  else if (U.tocoPueblo(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "Pueblo"); }
  else if (dentro(NAV(1))) { estado.mensaje = ""; return U.irA(runtimeScene, esComp ? "Juego" : "Companeros"); } // en Compañeros, tocarlo de nuevo vuelve a la pelea
  else if (dentro(NAV(2))) { estado.mensaje = ""; return U.irA(runtimeScene, "Clase"); } // Clase (a Habilidades se entra desde ahí)
  else if (dentro(NAV(3))) { estado.tienda = tipo; estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); }
  else if (dentro(BTN_AUTO[0])) {
    j.equiparMejores(tipo);
    avisar(j.equipados(tipo).length ? W.fuertes : W.nada);
  } else if (dentro(BTN_AUTO[1])) {
    const subidas = j.subirTodo(tipo);
    avisar(subidas ? "¡Mejoraste " + subidas + (subidas > 1 ? " veces!" : " vez!") : "No hay " + W.copias + " suficientes para mejorar.");
  } else if (dentro({ x1: 36, y1: 138, x2: 300, y2: 190 })) avisar("Por ahora hay un solo plan.");
  else {
    for (let i = 0; i < j.lugares(tipo); i++) {
      if (!dentro(LUGAR(i))) continue;
      const k = g.equipados[tipo][i];
      if (i >= abiertos) avisar("Este lugar se abre al vencer la etapa " + j.etapaParaLugar(tipo, i) + ".");
      else if (k >= 0) estado.detalle = k; else avisar("Tocá " + W.uno + " de abajo para equipar.");
    }
    if (toque.y >= GRILLA.y1 && toque.y <= GRILLA.y2) {
      orden.forEach(function (k, n) { if (dentro(casillero(n))) estado.detalle = k; });
    }
  }
}
if (estado.timerMensaje > 0) { estado.timerMensaje -= runtimeScene.getTimeManager().getElapsedTime() / 1000; if (estado.timerMensaje <= 0) estado.mensaje = ""; }

// =====================================================================
// 1. Fondo de madera y cinta con el título
// =====================================================================
if (!obj("SprFondoMadera")) R(0, 0, 720, 1280, "170;120;70");
const cinta = obj("SprCinta");
if (cinta) ubicar(cinta, 41, 0, 0.55); else R(60, 14, 660, 100, "200;50;50");
centrar(obj("TxtTitulo"), W.titulo, 360, 30);
const info = obj("SprInfo");
if (info) ubicar(info, INFO.x1, INFO.y1, 0.66); else R(INFO.x1, INFO.y1, INFO.x2, INFO.y2, "255;200;40");
U.mostrar(obj("BtnInfo"), !info);

// Dibujo de un casillero de habilidad: fondo del color de la rareza, nombre corto y nivel
// Con ícono: solo el dibujo (ya trae el color de la rareza). Sin ícono: cuadrado del color de la rareza.
const dibujarHabilidad = function (k, c, txtNombre, txtNivel, icono) {
  const tiene = j.tiene(tipo, k);
  if (icono) {
    const anim = (esComp ? "c" : "h") + (k < 9 ? "0" : "") + (k + 1);
    if (icono.__anim !== anim) { icono.__anim = anim; icono.setAnimationName(anim); }
    ubicar(icono, c.x1 - 4, c.y1 - 4, (LADO + 8) / 224);
    U.ponerColor(icono, tiene ? "255;255;255" : "110;110;110"); // las que no tenés, más oscuras
    U.mostrar(txtNombre, false);
  } else {
    R(c.x1 - 4, c.y1 - 4, c.x2 + 4, c.y2 + 4, "70;45;25");
    R(c.x1, c.y1, c.x2, c.y2, U.COLORES_GACHA[H[k].rareza]);
    if (!tiene) R(c.x1, c.y1, c.x2, c.y2, "0;0;0", 120);
    U.mostrar(txtNombre, true);
    centrar(txtNombre, H[k].corto, c.cx, c.y1 + 36);
  }
  U.mostrar(txtNivel, tiene);
  if (tiene) { U.texto(txtNivel, "Lv." + j.nivelDe(tipo, k)); txtNivel.setX(c.x1 + 8); txtNivel.setY(c.y2 - 30); }
};

// =====================================================================
// 2. Panel de las habilidades en uso
// =====================================================================
R(16, 120, 704, 368, "110;70;35");
R(24, 128, 696, 360, "250;236;205");
R(36, 138, 300, 190, "120;80;45");
U.texto(obj("TxtPlan"), "Plan 1  ▾");
U.texto(obj("TxtEnUso"), "En uso");
{
  const nombres = todos("TxtLugarNombre"), niveles = todos("TxtLugarNivel");
  const mases = todos("SprLugarMas"), iconos = todos("SprLugarIcono");
  for (let i = 0; i < 5; i++) {
    const c = LUGAR(i), k = i < abiertos ? g.equipados[tipo][i] : -1;
    if (i >= abiertos) { // lugar cerrado: se abre con la fase
      R(c.x1 - 4, c.y1 - 4, c.x2 + 4, c.y2 + 4, "90;70;50");
      R(c.x1, c.y1, c.x2, c.y2, "60;45;35");
      U.mostrar(mases[i], false); U.mostrar(iconos[i], false); U.mostrar(niveles[i], false); U.mostrar(nombres[i], true);
      centrar(nombres[i], "Etapa\n" + j.etapaParaLugar(tipo, i), c.cx, c.y1 + 30);
    } else if (k >= 0) {
      dibujarHabilidad(k, c, nombres[i], niveles[i], iconos[i]);
      U.mostrar(mases[i], false);
    } else {
      R(c.x1 - 4, c.y1 - 4, c.x2 + 4, c.y2 + 4, "150;150;150");
      R(c.x1, c.y1, c.x2, c.y2, "110;110;110");
      U.mostrar(nombres[i], !mases[i]); U.mostrar(niveles[i], false); U.mostrar(iconos[i], false);
      if (mases[i]) ubicar(mases[i], c.cx - 29, c.y1 + 29, 0.6); else centrar(nombres[i], "+", c.cx, c.y1 + 36);
    }
  }
}

// =====================================================================
// 3. Posesión total
// =====================================================================
R(16, 376, 704, 424, "90;55;25");
U.texto(obj("TxtPosesionTitulo"), "Posesión total:");
U.texto(obj("TxtPosesion"), "Vida, Ataque, Defensa +" + pct(j.posesionTotal()));

// =====================================================================
// 4. Grilla con todas las habilidades
// =====================================================================
R(16, GRILLA.y1 - 4, 704, GRILLA.y2 + 4, "120;80;45", 90);
{
  const nombres = todos("TxtHabNombre"), niveles = todos("TxtHabNivel"), copias = todos("TxtHabCopias");
  const candados = todos("SprHabCandado"), mases = todos("SprHabMas"), flechas = todos("SprHabFlecha"), iconos = todos("SprHabIcono");
  orden.forEach(function (k, n) {
    const c = casillero(n), barra = { y1: c.y2 + 8, y2: c.y2 + 30 };
    const visible = dentroGrilla(c.y1 - 4, barra.y2);
    const tiene = j.tiene(tipo, k), equipada = g.equipados[tipo].indexOf(k) >= 0;
    [nombres[n], niveles[n], copias[n], candados[n], mases[n], flechas[n], iconos[n]].forEach(function (o) { U.mostrar(o, false); });
    if (!visible) {
      // Fila cortada arriba o abajo: solo el pedacito de color que entra
      const y1 = Math.max(GRILLA.y1, c.y1), y2 = Math.min(GRILLA.y2, c.y2);
      if (y2 > y1 && !iconos[n]) R(c.x1, y1, c.x2, y2, U.COLORES_GACHA[H[k].rareza], 120);
      return;
    }
    dibujarHabilidad(k, c, nombres[n], niveles[n], iconos[n]);
    if (equipada && !iconos[n]) { R(c.x1 - 4, c.y1 - 4, c.x2 + 4, c.y1, "255;220;60"); R(c.x1 - 4, c.y2, c.x2 + 4, c.y2 + 4, "255;220;60"); }
    // Barra de copias: x / las que pide para subir (0/1 = no la tenés)
    const m = j.mia(tipo, k), pide = j.copiasPara(tipo, k), tengo = tiene ? m.copias : 0, puede = j.puedeSubir(tipo, k);
    R(c.x1 - 2, barra.y1, c.x2 + 2, barra.y2, "50;35;25");
    if (tengo > 0) R(c.x1, barra.y1 + 2, c.x1 + (LADO * Math.min(1, tengo / pide)), barra.y2 - 2, puede ? "90;210;70" : "120;200;255");
    centrar(copias[n], j.alMaximo(tipo, k) ? "MÁX" : tengo + "/" + pide, c.cx, barra.y1 - 1);
    U.mostrar(copias[n], true);
    // Marcas: candado (no la tenés), "+" (se puede equipar), flecha verde (se puede mejorar)
    if (!tiene) { if (candados[n]) ubicar(candados[n], c.x2 - 30, c.y1 - 10, 0.4); else R(c.x2 - 26, c.y1 - 6, c.x2 + 4, c.y1 + 22, "230;190;60"); }
    else if (!equipada) { if (mases[n]) ubicar(mases[n], c.x2 - 32, c.y1 - 12, 0.42); else R(c.x2 - 22, c.y1 - 6, c.x2 + 4, c.y1 + 20, "255;255;255"); }
    if (puede) { if (flechas[n]) ubicar(flechas[n], c.x2 - 30, c.y2 - 36, 0.42); else R(c.x2 - 20, c.y2 - 28, c.x2 + 4, c.y2, "90;210;70"); }
  });
  for (let n = orden.length; n < nombres.length; n++) U.mostrar(nombres[n], false);
}
centrar(obj("TxtMensaje"), estado.mensaje || (j.porPoder(tipo).length ? W.tocar : W.conseguir), 360, 1066);

// =====================================================================
// 5. Botones automáticos
// =====================================================================
[["SprBotonAzul", "BtnEquiparAuto", "Equipar\nautomático", "60;110;200"], ["SprBotonVerde", "BtnMejorarAuto", "Mejorar\nautomático", "90;170;60"]].forEach(function (b, i) {
  const c = BTN_AUTO[i], spr = obj(b[0]);
  if (spr) ubicar(spr, c.x1, c.y1, 0.85); else R(c.x1 + 8, c.y1 + 16, c.x2 - 8, c.y2 - 16, b[3]);
  centrar(obj(b[1]), b[2], (c.x1 + c.x2) / 2, c.y1 + 24);
});

// =====================================================================
// 6. Pestañas de abajo (Habilidades marcada)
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
    if (i === 1 && esComp) R(c.x1 + 40, c.y1 + 2, c.x2 - 40, c.y2 - 2, "255;230;150", 140); // la abierta, resaltada
    if (i === 3 && sprNavTienda) { U.texto(p[0], ""); ubicar(sprNavTienda, (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    if (i === 2 && sprNavHab) { U.texto(p[0], ""); ubicar(sprNavHab, (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    if (i === 1 && sprNavComp) { U.texto(p[0], ""); ubicar(sprNavComp, (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    R(c.x1, c.y1, c.x2, c.y2, "90;70;50");
    R(c.x1 + 6, c.y1 + 6, c.x2 - 6, c.y2 - 6, p[2], i === 1 && esComp ? 255 : 170);
    centrar(p[0], p[1], (c.x1 + c.x2) / 2, c.y1 + 20);
    U.ponerColor(p[0], "0;0;0");
  });
}

// =====================================================================
// Ventana encima de todo: ficha de una habilidad (como la de Legend of Mushroom) o ayuda (i)
// =====================================================================
{
  const abierta = estado.detalle !== undefined && !esFichaComp(), k = estado.detalle; // la ficha del compañero va aparte (abajo)
  const sprFicha = obj("SprFicha"), detIcono = obj("SprDetIcono"), sprBotonFicha = obj("SprBotonFicha");
  U.mostrar(sprBotonFicha, false);
  const bloqueada = abierta && k >= 0 && !j.tiene(tipo, k);
  const t = {};
  ["Titulo", "Rareza", "Nombre", "Nivel", "Copias", "alle", "Enfriamiento", "PosesionTitulo", "Posesion", "Aviso"].forEach(function (n) { t[n] = obj(n === "alle" ? "TxtDetalle" : "TxtDet" + n); });
  t.Descripcion = t.alle;
  Object.keys(t).forEach(function (n) { U.mostrar(t[n], abierta); });
  U.mostrar(btnEquipar, abierta); U.mostrar(btnMejorar, abierta);
  U.mostrar(sprFicha, false); U.mostrar(detIcono, false); U.mostrar(obj("TxtDetCorto"), false);
  const poner = function (o, s, x, y) { if (!o) return; U.texto(o, s); o.setX(x); o.setY(y); };
  const derecha = function (o, s, x2, y) { if (!o) return; U.texto(o, s); const a = o.getAABB(); o.setX(x2 - (a.max[0] - a.min[0])); o.setY(y); };
  if (abierta) {
    RA(0, 0, 720, 1280, "0;0;0", 170);
    if (sprFicha) {
      const anim = bloqueada ? "bloqueada" : "ficha"; // la bloqueada no trae los dos botones dibujados
      if (sprFicha.__anim !== anim) { sprFicha.__anim = anim; sprFicha.setAnimationName(anim); }
      ubicar(sprFicha, FICHA.x, FICHA.y, FICHA.esc);
    }
    else { // sin el dibujo: rectángulos con la misma distribución
      const d = DETALLE;
      RA(d.x1, d.y1 + 40, d.x2, d.y2, "110;70;35"); RA(d.x1 + 8, d.y1 + 48, d.x2 - 8, d.y2 - 8, "235;225;200");
      RA(FZ(149, 0, 868, 122).x1, d.y1, FZ(149, 0, 868, 122).x2, FZ(149, 0, 868, 122).y2, "80;50;30");
      RA(F_ICONO.x1, F_ICONO.y1, F_ICONO.x2, F_ICONO.y2, "200;190;180"); RA(F_CAJA.x1, F_CAJA.y1, F_CAJA.x2, F_CAJA.y2, "245;238;210");
      RA(F_POSESION.x1, F_POSESION.y1, F_POSESION.x2, F_POSESION.y2, "245;210;170");
      if (bloqueada) RA(F_UNICO.x1, F_UNICO.y1, F_UNICO.x2, F_UNICO.y2, "90;170;60");
      else { RA(F_AZUL.x1, F_AZUL.y1, F_AZUL.x2, F_AZUL.y2, "60;110;200"); RA(F_VERDE.x1, F_VERDE.y1, F_VERDE.x2, F_VERDE.y2, "90;170;60"); }
    }
    if (!sprFicha) RA(F_BARRA.x1, F_BARRA.y1, F_BARRA.x2, F_BARRA.y2, "90;200;120");
    const caja = FP(110, 375);
    if (k < 0) {
      centrar(t.Titulo, "Cómo funcionan", FP(491, 0).x, FP(0, 34).y);
      if (esComp) poner(t.Descripcion, [
        "5 lugares: se abren al avanzar de etapa.",
        "Cada raza da un efecto de despliegue. Dos de la misma raza no se suman: vale el de mayor rareza.",
        "El 1er fragmento lo desbloquea y los demás lo mejoran.",
        "Al nivel máximo, 3 fragmentos iguales se vuelven 1 de un compañero de más rareza (Exótico no).",
      ].map(function (x) { return partir(x, 44); }).join("\n"), caja.x, caja.y);
      else poner(t.Descripcion, partir("La primera copia desbloquea la habilidad y las repetidas la suben de nivel.", 40) + "\n" +
        partir("Posesión: cada habilidad que tenés suma Vida, Ataque y Defensa, aunque no esté equipada. Cuanto más nivel, más suma.", 40) + "\n" +
        partir("Equipá hasta 5: con AUTO se usan solas.", 40), caja.x, caja.y);
      poner(t.PosesionTitulo, "Tienda", FP(125, 0).x, F_POSESION.cy - 12);
      poner(t.Posesion, "Se consiguen en la Tienda de " + (esComp ? "compañeros" : "habilidades"), FP(F_POSESION_OSCURO + 18, 0).x, F_POSESION.cy - 11);
      ["Rareza", "Nombre", "Nivel", "Copias", "Enfriamiento"].forEach(function (n) { U.mostrar(t[n], false); });
      centrar(btnEquipar, "Entendido", F_AZUL.cx, F_AZUL.cy - 16);
      centrar(btnMejorar, "Ir a la Tienda", F_VERDE.cx, F_VERDE.cy - 16);
    } else {
      const h = H[k], tiene = j.tiene(tipo, k), n = j.nivelDe(tipo, k), equipada = g.equipados[tipo].indexOf(k) >= 0;
      const P = A.BALANCE.parametros, nv = Math.max(1, n);
      centrar(t.Titulo, W.ficha, FP(491, 0).x, FP(0, 34).y);
      derecha(t.Rareza, RG[h.rareza].nombre, FP(925, 0).x, FP(0, 165).y);
      U.ponerColor(t.Rareza, U.COLORES_GACHA[h.rareza]); // del color de su rareza (con borde negro para que se lea)
      if (detIcono) {
        const anim = (esComp ? "c" : "h") + (k < 9 ? "0" : "") + (k + 1);
        if (detIcono.__anim !== anim) { detIcono.__anim = anim; detIcono.setAnimationName(anim); }
        ubicar(detIcono, F_ICONO.x1, F_ICONO.y1, (F_ICONO.x2 - F_ICONO.x1) / 224);
        U.ponerColor(detIcono, "255;255;255"); // en la ficha siempre a todo color, aunque esté bloqueada
      } else {
        RA(F_ICONO.x1 + 6, F_ICONO.y1 + 6, F_ICONO.x2 - 6, F_ICONO.y2 - 6, U.COLORES_GACHA[h.rareza]);
        const tc = obj("TxtDetCorto"); // sin dibujo todavía: el nombre corto adentro del cuadrado
        if (tc) { U.mostrar(tc, true); centrar(tc, h.corto, F_ICONO.cx, F_ICONO.cy - 12); }
      }
      poner(t.Nombre, (esComp ? "" : "⚡ ") + h.nombre, FP(250, 0).x, FP(0, 178).y);
      if (t.Nivel && t.Nivel.setCharacterSize) t.Nivel.setCharacterSize(tiene ? 24 : 19);
      poner(t.Nivel, tiene ? "Lv." + n : "Bloqueado", tiene ? FP(250, 0).x : F_ICONO.x2 + 6, FP(0, tiene ? 252 : 256).y);
      // Barra de copias: se llena con las copias juntadas
      const tengo = tiene ? j.mia(tipo, k).copias : 0, pide = j.copiasPara(tipo, k), alMax = j.alMaximo(tipo, k);
      const lleno = alMax ? 1 : Math.min(1, tengo / pide);
      if (lleno < 1) U.rect(obj("DibujoFicha") || arriba, F_BARRA.x1 + 4 + (F_BARRA.x2 - F_BARRA.x1 - 8) * lleno, F_BARRA.y1 + 3, F_BARRA.x2 - 4, F_BARRA.y2 - 3, "85;75;65", 235);
      centrar(t.Copias, alMax ? "MÁX" : tengo + "/" + pide, F_BARRA.cx, F_BARRA.y1 - 3);
      // Descripción, enfriamiento y posesión
      if (esComp) {
        // Compañero: factor de daño, velocidad y efecto de despliegue (como la ficha de LoM)
        const factor = Math.round(h.factor * (1 + P.companeroDanoPorNivel * (nv - 1)) * 1000) / 1000;
        const activo = j.efectoActivo(k), funciona = RZ[h.raza].activo;
        if (t.Descripcion && t.Descripcion.setCharacterSize) t.Descripcion.setCharacterSize(21);
        poner(t.Descripcion, "Factor de daño " + String(factor).replace(".", ",") + " · Velocidad " + String(h.velocidad).replace(".", ",") +
          "\nDaño por golpe: " + f(j.danoCompanero(k)) + "\n" +
          partir("Despliegue: " + j.textoEfecto(k) + (funciona ? (activo ? " (activo)" : "") : " (próximamente)"), 48), caja.x, caja.y);
        poner(t.Enfriamiento, "Raza: " + RZ[h.raza].nombre + (h.evento ? " (evento)" : "") + "   Nivel máx.: " + h.nivelMaximo, caja.x, FP(0, 578).y);
      } else {
        const pctDano = Math.round(h.dano * 100 * (1 + P.habilidadDanoPorNivel * (nv - 1)) * 10) / 10;
        poner(t.Descripcion, partir("Causa un " + String(pctDano).replace(".", ",") + "% del ataque como daño (" + f(j.danoHabilidad(k)) + ")." +
          (h.efecto ? " " + h.efecto + " (efecto próximamente)." : ""), 40), caja.x, caja.y);
        poner(t.Enfriamiento, "⌛ " + h.enfriamiento + " s        Nivel máximo: " + h.nivelMaximo, caja.x, FP(0, 578).y);
      }
      poner(t.PosesionTitulo, "Posesión", FP(125, 0).x, F_POSESION.cy - 12);
      poner(t.Posesion, "Vida, Ataque, Defensa +" + pct(h.posesion * nv) + (tiene ? "" : (esComp ? " (al tenerlo)" : " (al tenerla)")), FP(F_POSESION_OSCURO + 18, 0).x, F_POSESION.cy - 11);
      if (bloqueada) {
        // Bloqueada: un solo botón verde al medio que lleva a la Tienda
        U.mostrar(btnEquipar, false);
        if (sprBotonFicha) ubicar(sprBotonFicha, F_UNICO.x1 - 2, F_UNICO.y1 - 12, (F_UNICO.x2 - F_UNICO.x1 + 4) / 320);
        centrar(btnMejorar, "Ir a Tienda", F_UNICO.cx, F_UNICO.cy - 16);
        U.ponerColor(btnMejorar, "255;255;255");
      } else {
        centrar(btnEquipar, equipada ? "Quitar" : "Equipar", F_AZUL.cx, F_AZUL.cy - 16);
        const sintesis = esComp && j.puedeSintetizar(k);
        centrar(btnMejorar, sintesis ? "Síntesis" : "Mejorar", F_VERDE.cx, F_VERDE.cy - 16);
        U.ponerColor(btnMejorar, sintesis || j.puedeSubir(tipo, k) ? "255;255;255" : "190;200;180");
      }
    }
    centrar(t.Aviso, estado.mensaje || "Tocá afuera para cerrar", 360, DETALLE.y2 + 14);
  }
}

// =====================================================================
// Ficha grande del compañero (distribución de "Detalles del Compañero" de LoM, con nuestro arte):
// cinta con el título, retrato grande sobre el color de su rareza (‹ › pasan al anterior/siguiente),
// tarjeta con ícono, raza, rareza y fragmentos, filas de stats, efecto de despliegue, posesión y botones.
// =====================================================================
{
  const fichaComp = esFichaComp();
  const cd = function (n) { return obj("TxtCD" + n); };
  const nombresCD = ["Titulo", "Nombre", "Nombre2", "Raza", "Rareza", "Nivel", "Copias", "Efecto", "PosTitulo", "Posesion", "BotonA", "BotonB", "X", "Izq", "Der", "Aviso"];
  const stats = todos("TxtCDStat");
  const sprs = ["SprCDCinta", "SprCDRetrato", "SprCDIcono", "SprCDAzul", "SprCDVerde"].map(obj);
  nombresCD.forEach(function (n) { U.mostrar(cd(n), fichaComp); });
  stats.forEach(function (t) { U.mostrar(t, fichaComp); });
  sprs.forEach(function (s) { U.mostrar(s, false); });
  if (fichaComp) {
    const k = estado.detalle, h = H[k], P = A.BALANCE.parametros;
    const tiene = j.tiene(tipo, k), n = j.nivelDe(tipo, k), nv = Math.max(1, n), equipado = g.equipados[tipo].indexOf(k) >= 0;
    const D = obj("DibujoFicha") || arriba;
    const F = function (x1, y1, x2, y2, c, op) { U.rect(D, x1, y1, x2, y2, c, op); };
    const colorR = U.COLORES_GACHA[h.rareza];
    RA(0, 0, 720, 1280, "0;0;0", 170);
    // marco de madera y papel
    F(CD.x1, CD.y1, CD.x2, CD.y2, "95;60;30"); F(CD.x1 + 8, CD.y1 + 8, CD.x2 - 8, CD.y2 - 8, "140;95;50");
    F(CD.x1 + 14, CD.y1 + 14, CD.x2 - 14, CD.y2 - 14, "250;240;215");
    // retrato: fondo del color de la rareza con un brillo y el "piso"
    const RT = { x1: CD.x1 + 14, y1: 140, x2: CD.x2 - 14, y2: 560 };
    F(RT.x1, RT.y1, RT.x2, RT.y2, colorR);
    F(RT.x1, RT.y1, RT.x2, RT.y1 + 140, "255;255;255", 60);
    F(RT.x1 + 120, RT.y1 + 60, RT.x2 - 120, RT.y2 - 80, "255;255;230", 45);
    F(RT.x1, RT.y2 - 90, RT.x2, RT.y2, "255;240;180", 110);
    F(RT.x1, RT.y2 - 4, RT.x2, RT.y2, "120;80;40");
    const anim = "c" + (k < 9 ? "0" : "") + (k + 1);
    const retrato = sprs[1], icono = sprs[2];
    if (retrato) {
      if (retrato.__anim !== anim) { retrato.__anim = anim; retrato.setAnimationName(anim); }
      ubicar(retrato, 360 - 150, 224, 300 / 224); U.ponerColor(retrato, "255;255;255");
    } else F(260, 230, 460, 470, "255;255;255", 120);
    // cartel con el nombre (arriba a la izquierda)
    F(44, 158, 384, 214, "70;40;20"); F(48, 162, 380, 210, "110;70;35");
    centrar(cd("Nombre"), h.nombre, 214, 168);
    // flechas para pasar de compañero
    centrar(cd("Izq"), "‹", (CD_IZQ.x1 + CD_IZQ.x2) / 2, 300);
    centrar(cd("Der"), "›", (CD_DER.x1 + CD_DER.x2) / 2, 300);
    // cinta del título (encima de todo) y la X para cerrar
    const cinta = sprs[0];
    if (cinta) ubicar(cinta, 41, 12, 0.55); else F(60, 20, 660, 110, "200;50;50");
    centrar(cd("Titulo"), "Detalles del Compañero", 360, 40);
    F(CD_X.x1, CD_X.y1, CD_X.x2, CD_X.y2, "120;40;20"); F(CD_X.x1 + 4, CD_X.y1 + 4, CD_X.x2 - 4, CD_X.y2 - 4, "220;80;50");
    centrar(cd("X"), "X", (CD_X.x1 + CD_X.x2) / 2, CD_X.y1 + 8);
    // tarjeta: ícono, nombre, raza, rareza y fragmentos
    F(48, 580, 672, 752, "200;180;145"); F(52, 584, 668, 748, "240;228;200");
    F(64, 596, 196, 728, "120;80;40");
    if (icono) {
      if (icono.__anim !== anim) { icono.__anim = anim; icono.setAnimationName(anim); }
      ubicar(icono, 66, 598, 128 / 224); U.ponerColor(icono, tiene ? "255;255;255" : "150;150;150");
    } else F(68, 600, 192, 724, colorR);
    const tn = cd("Nombre2");
    if (tn.setCharacterSize) tn.setCharacterSize(h.nombre.length > 17 ? 21 : 26);
    U.texto(tn, h.nombre); tn.setX(212); tn.setY(638);
    const an = tn.getAABB(), xr = an.max[0] + 12, tr = cd("Raza");
    U.texto(tr, RZ[h.raza].nombre);
    const ar = tr.getAABB(), wr = ar.max[0] - ar.min[0];
    F(xr, 634, xr + wr + 24, 672, "40;70;160"); F(xr + 2, 636, xr + wr + 22, 670, "70;110;210");
    tr.setX(xr + 12); tr.setY(640);
    const rz = cd("Rareza"); U.texto(rz, RG[h.rareza].nombre); { const a = rz.getAABB(); rz.setX(654 - (a.max[0] - a.min[0])); rz.setY(588); }
    U.ponerColor(rz, colorR);
    const tl = cd("Nivel"); U.texto(tl, tiene ? "Lv." + n : "Bloqueado"); tl.setX(212); tl.setY(698);
    const BR = { x1: 340, y1: 694, x2: 654, y2: 728 };
    const tengo = tiene ? j.mia(tipo, k).copias : 0, pide = j.copiasPara(tipo, k), alMax = j.alMaximo(tipo, k);
    F(BR.x1, BR.y1, BR.x2, BR.y2, "70;55;40");
    const lleno = alMax ? 1 : Math.min(1, tengo / pide);
    if (lleno > 0) F(BR.x1 + 3, BR.y1 + 3, BR.x1 + 3 + (BR.x2 - BR.x1 - 6) * lleno, BR.y2 - 3, j.puedeSubir(tipo, k) || j.puedeSintetizar(k) ? "90;210;70" : "120;200;255");
    centrar(cd("Copias"), alMax ? "MÁX " + tengo : tengo + "/" + pide, (BR.x1 + BR.x2) / 2, BR.y1 + 4);
    // filas de stats (CRÍT, combo e ignorar evasión: 0 en todos los compañeros de las capturas)
    const factor = Math.round(h.factor * (1 + P.companeroDanoPorNivel * (nv - 1)) * 1000) / 1000;
    const coma = function (x) { return String(x).replace(".", ","); };
    const filas = [["Factor de Daño: " + coma(factor), "Velocidad de Ataque: " + coma(h.velocidad)], ["CRÍT: 0%", "Daño CRÍT: 200%"],
      ["Combo: 0%", "Coeficiente de combo: 100%"], ["Ignorar evasión: 0%", "Daño por golpe: " + f(j.danoCompanero(k))]];
    filas.forEach(function (fila, i) {
      const y = 764 + i * 54;
      F(48, y, 672, y + 46, "225;210;180");
      fila.forEach(function (s, c) { const t = stats[i * 2 + c]; if (!t) return; U.texto(t, s); t.setX(c === 0 ? 68 : 372); t.setY(y + 10); });
    });
    // línea, efecto de despliegue y posesión
    F(52, 984, 668, 987, "170;140;100");
    const funciona = RZ[h.raza].activo, activo = j.efectoActivo(k);
    U.texto(cd("Efecto"), partir("Efectos del despliegue: " + j.textoEfecto(k) + (funciona ? (activo ? " (activo)" : "") : " (próximamente)"), 50));
    cd("Efecto").setX(68); cd("Efecto").setY(996);
    F(48, 1080, 672, 1126, "245;215;180"); F(48, 1080, 200, 1126, "235;185;130");
    centrar(cd("PosTitulo"), "Posesión", 124, 1090);
    U.texto(cd("Posesion"), "Ataque, defensa y vida +" + pct(h.posesion * nv) + (tiene ? "" : " (al tenerlo)")); cd("Posesion").setX(214); cd("Posesion").setY(1090);
    // botones
    const azul = sprs[3], verde = sprs[4];
    const boton = function (spr, z, color, txt, texto, apagado) {
      if (spr) { ubicar(spr, z.x1, z.y1, (z.x2 - z.x1) / 320); U.ponerColor(spr, apagado ? "150;150;150" : "255;255;255"); }
      else F(z.x1 + 6, z.y1 + 14, z.x2 - 6, z.y2 - 14, apagado ? "140;140;140" : color);
      U.mostrar(txt, true); centrar(txt, texto, (z.x1 + z.x2) / 2, (z.y1 + z.y2) / 2 - 18);
    };
    if (!tiene) {
      boton(verde, CD_UNICO, "90;170;60", cd("BotonB"), "Ir a Conseguir", false);
      U.mostrar(cd("BotonA"), false);
    } else {
      const sintesis = j.puedeSintetizar(k);
      boton(azul, CD_AZUL, "60;110;200", cd("BotonA"), equipado ? "Quitar" : "Conjunto", false);
      boton(verde, CD_VERDE, "90;170;60", cd("BotonB"), sintesis ? "Síntesis" : "Mejorar", !(sintesis || j.puedeSubir(tipo, k)));
    }
    centrar(cd("Aviso"), estado.mensaje || "Tocá afuera o la X para cerrar", 360, 1246);
  }
}
