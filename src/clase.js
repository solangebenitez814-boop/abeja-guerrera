// =====================================================================
// PANTALLA "Clase" (como la ficha de clase de Legend of Mushroom), sobre el fondo de Macarena
// (fondo_pantalla_clase.png, 720 x 1280, sin textos):
//   retrato con la skin actual, nivel y experiencia de la abeja; filas Clase / Armamento / Loc.;
//   introducción; Habilidad Activa (el poder de la clase); 5 pasivas ("?" mientras estén bloqueadas);
//   "Alcanza Nv.X para evolucionar"; botones "Progreso de Evolución" e "Ir a Evolución" (abren el árbol).
// Se abre con su ícono en la barra de abajo (reemplaza al de Habilidades). La X vuelve a la pelea.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };

U.avanzar(runtimeScene); // la pelea sigue

const pintor = obj("Dibujo"), arriba = obj("DibujoArriba");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };
const RA = function (x1, y1, x2, y2, c, op) { U.rect(arriba, x1, y1, x2, y2, c, op); };
const C = function (x, y, r, c) { if (pintor && pintor.drawCircle) { pintor.setFillColor(c); pintor.setFillOpacity(255); pintor.drawCircle(x, y, r); } };
const partir = function (s, n) { // corta un texto largo en renglones de hasta n letras
  const out = []; let linea = "";
  String(s).split(" ").forEach(function (p) {
    if (linea && (linea + " " + p).length > n) { out.push(linea); linea = p; } else linea = linea ? linea + " " + p : p;
  });
  if (linea) out.push(linea);
  return out.join("\n");
};
const ponerIzq = function (t, s, x, cy) { // texto con el borde izquierdo en x y centrado en alto en cy
  if (!t) return;
  U.texto(t, s);
  const a = t.getAABB();
  t.setX(x); t.setY(Math.round(cy - (a.max[1] - a.min[1]) / 2));
};

// ---------- Zonas del dibujo (px del 720 x 1280) ----------
const BTN_PROGRESO = { x1: 428, y1: 90, x2: 628, y2: 152 };
const BTN_IR = { x1: 243, y1: 1157, x2: 481, y2: 1238 };
const TAB_HAB = { x1: 481, y1: 1160, x2: 609, y2: 1232 };
const PASIVA_X = [127, 243, 360, 476, 592], PASIVA_Y = 1004;
const CLASES = ["abeja", "mago", "arquero", "espadachin"];
// Habilidad activa = el ataque de la clase (todos los golpes son a distancia, dato de Macarena). Nombres: supuesto mío.
const ACTIVAS = [
  ["Aguijón de Miel", "Lanza 1 aguijón dorado que causa un 100 % de daño."],
  ["Esfera de Miel", "Lanza 1 esfera de miel que causa un 100 % de daño."],
  ["Flecha de Hoja", "Lanza 1 flecha de hoja que causa un 100 % de daño."],
  ["Onda de Panal", "Lanza 1 onda de panal que causa un 100 % de daño."],
];

// ---------- Datos del personaje ----------
const fase = j.fase();
const camino = g.camino || 0;
const recorrido = j.fasesDe(g.clase, camino); // fases del camino de esta partida, de menor a mayor nivel
const siguiente = recorrido.find(function (x) { return x.nivel > g.nivel; }) ||
  (g.clase === 0 && g.nivel >= (A.BALANCE.parametros.nivelElegirClase || 30) ? { nivel: g.nivel, elegir: true } : null) ||
  (g.clase > 0 && !camino && A.BALANCE.parametros.nivelElegirCamino ? { nivel: A.BALANCE.parametros.nivelElegirCamino } : null);
// Pasivas: Aventurera, la clase, 50, 70, 100, 150, 200 y despertar (las que todavía no se eligieron quedan en "?").
// Se ven 5: la ventana avanza para mostrar siempre la actual y la que sigue.
const pasivas = recorrido.filter(function (x) { return x.skin !== "base"; });
while (pasivas.length < 8) pasivas.push(null);
const iActual = pasivas.findIndex(function (x) { return x && x === fase; });
const inicio = Math.max(0, Math.min(pasivas.length - 5, iActual + 2 - 5));
const visibles = pasivas.slice(inicio, inicio + 5);
const libre = function (x) { return !!x && x.nivel <= g.nivel; };

// ---------- Toques ----------
const toque = U.toque(runtimeScene);
const dentro = function (z) { return toque && toque.x >= z.x1 && toque.x <= z.x2 && toque.y >= z.y1 && toque.y <= z.y2; };
const btnCerrar = obj("BtnCerrarClase");
if (toque) {
  if (estado.verPasiva !== undefined) estado.verPasiva = undefined; // cualquier toque cierra el cartelito de la pasiva
  else if (U.tocado(toque, btnCerrar)) return U.irA(runtimeScene, "Juego");
  else if (dentro(BTN_PROGRESO) || dentro(BTN_IR)) { estado.evoScroll = undefined; return U.irA(runtimeScene, "Evolucion"); }
  else if (dentro(TAB_HAB)) return U.irA(runtimeScene, "Habilidades");
  else PASIVA_X.forEach(function (x, i) {
    if (Math.abs(toque.x - x) < 52 && Math.abs(toque.y - PASIVA_Y) < 57) estado.verPasiva = i;
  });
}

// ---------- Retrato, nivel y experiencia ----------
const skin = obj("SprClaseSkin");
if (skin) {
  const nombre = j.skinAbeja();
  if (skin.__skin !== nombre) {
    skin.__skin = nombre;
    const prueba = [nombre].concat(j.skinsAlternativas ? j.skinsAlternativas() : []).concat(["base"]);
    for (let k = 0; k < prueba.length; k++) { skin.setAnimationName(prueba[k]); if (!skin.getAnimationName || skin.getAnimationName() === prueba[k]) break; }
  }
  const esc = 0.75;
  skin.setScale(esc); skin.setX(224 - 160 * esc); skin.setY(424 - 318 * esc);
}
U.centrarEn(obj("TxtClaseNivel"), String(g.nivel), 104, 500);
const necesita = j.experienciaParaSubir();
const parte = necesita > 0 ? Math.max(0, Math.min(1, g.experiencia / necesita)) : 1;
R(140, 492, 140 + 226 * parte, 513, "120;200;70");
U.centrarEn(obj("TxtClaseExp"), necesita > 0 ? f(Math.floor(g.experiencia)) + "/" + f(necesita) : "MÁX", 252, 502);

// ---------- Botón "Progreso de Evolución" y filas Clase / Armamento / Loc. ----------
U.centrarEn(obj("TxtClaseProgreso"), "Progreso de\nEvolución", 528, 121);
const etiquetas = todos("TxtClaseEtiqueta"), valores = todos("TxtClaseValor");
const loc = g.clase === 0 ? "Clase básica" : !camino ? "Clase" : camino === 1 ? "Luz" : "Oscuridad";
const filas = [["Clase", j.nombrePersonaje()], ["Armamento", "Proyectil"], ["Loc.", loc]];
const FILA_Y = [207, 276, 347];
filas.forEach(function (fl, i) {
  U.centrarEn(etiquetas[i], fl[0], 444, FILA_Y[i]);
  ponerIzq(valores[i], partir(fl[1], 15), 490, FILA_Y[i]);
});
const clase = j.clase ? j.clase() : A.BALANCE.clases[g.clase];
ponerIzq(obj("TxtClaseIntro"), partir("Introducción: " + (g.clase === 0 ? "Desarrollo equilibrado." : clase.rol), 20), 424, 459);

// ---------- Habilidad activa ----------
U.centrarEn(obj("TxtClaseCintaActiva"), "Habilidad Activa", 360, 594);
const poder = obj("SprClasePoder");
if (poder) {
  const p = CLASES[g.clase] || "abeja";
  if (poder.__p !== p) { poder.__p = p; poder.setAnimationName(p); }
  poder.setScale(0.6); poder.setX(150 - 48); poder.setY(742 - 48);
}
const act = ACTIVAS[g.clase] || ACTIVAS[0];
ponerIzq(obj("TxtClaseActNombre"), act[0], 222, 700);
ponerIzq(obj("TxtClaseActTexto"), partir(act[1], 34), 222, 765);

// ---------- Pasivas ----------
U.centrarEn(obj("TxtClaseCintaPasiva"), "Habilidad Pasiva", 360, 889);
const minis = todos("SprClasePasiva"), nivelesP = todos("TxtClasePasivaNivel");
visibles.forEach(function (x, i) {
  const m = minis[i], ok = libre(x);
  if (ok) C(PASIVA_X[i], PASIVA_Y, 47, "255;236;190"); // tapa el "?" del dibujo
  if (m) {
    U.mostrar(m, ok);
    if (ok) {
      if (m.__skin !== x.skin) { m.__skin = x.skin; m.setAnimationName(x.skin); }
      m.setScale(0.3); m.setX(PASIVA_X[i] - 48); m.setY(PASIVA_Y + 44 - 96);
    }
  }
  const t = nivelesP[i];
  U.mostrar(t, !!x);
  if (x) U.centrarEn(t, x.nivel >= 250 ? "Despertar" : "Nv." + x.nivel, PASIVA_X[i], PASIVA_Y + 70);
});
for (let i = visibles.length; i < nivelesP.length; i++) U.mostrar(nivelesP[i], false);

// Cartelito con la pasiva tocada
const cartel = obj("TxtClasePasivaInfo");
if (estado.verPasiva !== undefined) {
  const x = visibles[estado.verPasiva];
  const s = !x ? "Elegí tu clase y tu camino para ver esta pasiva." :
    x.nombre + " (Nv." + x.nivel + ")\n" + partir(x.pasiva || "—", 38) + (libre(x) ? "" : "\nBloqueada: alcanzá Nv." + x.nivel + ".");
  RA(60, 760, 660, 930, "70;42;25", 235);
  RA(66, 766, 654, 924, "255;245;220", 250);
  U.mostrar(cartel, true);
  U.centrarEn(cartel, s, 360, 845);
} else U.mostrar(cartel, false);

// ---------- Abajo ----------
const aviso = !siguiente ? "¡Llegaste a la evolución máxima!" :
  siguiente.elegir ? "¡Ya podés elegir tu clase en la pelea!" :
  "Alcanza Nv." + siguiente.nivel + " de abeja para evolucionar (" + Math.min(g.nivel, siguiente.nivel) + "/" + siguiente.nivel + ")";
U.centrarEn(obj("TxtClaseAviso"), aviso, 360, 1104);
U.centrarEn(obj("TxtClaseIr"), "Ir a Evolución", 362, 1196);
U.centrarEn(obj("TxtClaseTab"), "Clase", 174, 1196);
U.centrarEn(obj("TxtClaseTabHab"), "Habilidad", 545, 1196);
U.centrarEn(btnCerrar, "X", 682, 40);
U.fondoBoton(pintor, btnCerrar, true, "255;209;26");
