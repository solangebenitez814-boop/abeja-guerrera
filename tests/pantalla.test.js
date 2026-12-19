// Corre las pantallas con objetos de GDevelop "de mentira" para detectar errores
// en src/*.js sin abrir GDevelop:  node tests/pantalla.test.js
const fs = require("fs");
const path = require("path");
const proyecto = JSON.parse(fs.readFileSync(path.join(__dirname, "../gdevelop/game.json"), "utf8"));

const almacen = {};
global.window = {
  localStorage: { getItem: (k) => almacen[k] || null, setItem: (k, v) => { almacen[k] = v; }, removeItem: (k) => { delete almacen[k]; } },
  addEventListener: () => {},
};
global.document = { addEventListener: () => {} };
let escenaPedida = null;
global.gdjs = { evtTools: { runtimeScene: { replaceScene: (rs, nombre) => { escenaPedida = nombre; } } } };
// sonido de mentira: anota qué se tocó (efectos y música)
const sonaron = [], musicas = [];
gdjs.evtTools.sound = { playSound: (rs, f) => sonaron.push(f), playMusicOnChannel: (rs, f) => musicas.push(f), stopMusicOnChannel: () => {} };

// Textos blancos con las letras de Gemini (Bitmap Text): comandos como los de GDevelop; comun.js les suma los de un texto común
gdjs.BitmapTextRuntimeObject = function () {};
Object.assign(gdjs.BitmapTextRuntimeObject.prototype, {
  setText(t) { this.texto = t; }, getText() { return this.texto; },
  setTint(c) { if (!/^\d+;\d+;\d+$/.test(c)) throw new Error("color mal: " + c); this.color = c; }, getTint() { return this.color; },
  setScale(v) { this.escala = v; }, getScale() { return this.escala; }, setOpacity(v) { this.opacidad = v; }, getOpacity() { return this.opacidad; },
  setTextAlignment() {}, setWrapping() {}, setWrappingWidth() {},
});
function crearObjeto(def, inst) {
  const o = def.type === "BitmapText::BitmapTextObject" ? Object.create(gdjs.BitmapTextRuntimeObject.prototype) : {};
  Object.assign(o, { nombre: def.name, x: inst.x, y: inst.y, oculto: false, texto: def.string || (def.content && def.content.text) || "" });
  if (def.content && def.content.scale) o.escala = def.content.scale;
  o.getX = () => o.x; o.getY = () => o.y; o.setX = (v) => { o.x = v; }; o.setY = (v) => { o.y = v; }; o.hide = (h) => { o.oculto = h; }; o.isHidden = () => o.oculto;
  o.getAABB = () => {
    const lineas = String(o.texto).split("\n");
    const w = Math.max(...lineas.map((l) => l.length)) * 13, h = lineas.length * 30;
    return { min: [o.x, o.y], max: [o.x + w, o.y + h] };
  };
  const color = (c) => { if (!/^\d+;\d+;\d+$/.test(c)) throw new Error("color mal: " + c); };
  if (def.type === "TextObject::Text") { o.setText = (t) => { o.texto = t; }; o.setColor = (c) => { color(c); o.color = c; if (c === "255;255;255") (global.__blancos = global.__blancos || new Set()).add(def.name); }; }
  if (def.type === "Sprite") {
    o.anim = def.animations[0].name;
    o.setAnimationName = (n) => { if (def.animations.some((a) => a.name === n)) o.anim = n; };
    o.getAnimationName = () => o.anim;
    // con cuadros la animación es "v" y la pantalla le pone el dibujo del cuadro (U.ponerCuadro): "vista" dice cuál se ve
    Object.defineProperty(o, "vista", { get: () => (o.anim === "v" && o.__cuadro ? o.__cuadro.replace(/^arte\/animacion\/video\/abeja_(.*)\.png$/, "v_$1") : o.anim) });
    o.setColor = (c) => { if (!/^\d+;\d+;\d+$/.test(c)) throw new Error("color mal: " + c); o.color = c; };
    o.setScale = (v) => { o.sx = o.sy = v; }; o.setOpacity = (v) => { o.opacidad = v; }; o.setScaleX = (v) => { o.sx = v; }; o.setScaleY = (v) => { o.sy = v; };
  }
  if (def.type === "PrimitiveDrawing::Drawer") {
    o.setFillColor = color; o.setFillOpacity = () => {};
    o.drawRectangle = (...a) => { if (a.some((v) => !isFinite(v))) throw new Error("rect con NaN"); };
  }
  return o;
}

let soltado = false, presionado = false, cursor = [0, 0];
function cargarEscena(nombre) {
  const escena = proyecto.layouts.find((l) => l.name === nombre);
  if (!escena) throw new Error("No existe la escena " + nombre);
  const objetos = {};
  for (const inst of escena.instances) {
    const def = escena.objects.find((d) => d.name === inst.name);
    if (!def) throw new Error("Instancia sin objeto: " + inst.name);
    (objetos[inst.name] = objetos[inst.name] || []).push(crearObjeto(def, inst));
  }
  const rs = {
    getName: () => nombre,
    getObjects: (n) => objetos[n] || [],
    getGame: () => ({ getInputManager: () => ({ isMouseButtonReleased: () => soltado, isMouseButtonPressed: () => presionado, getCursorX: () => cursor[0], getCursorY: () => cursor[1] }) }),
    getLayer: () => ({ convertCoords: (x, y) => [x, y] }),
    getTimeManager: () => ({ getElapsedTime: () => 16.67 }),
  };
  const bloques = escena.events.filter((e) => e.type === "BuiltinCommonInstructions::JsCode")
    .map((e) => new Function("runtimeScene", "objects", "eventsFunctionContext", '"use strict";\n' + e.inlineCode.join("\n")));
  return { nombre, objetos, rs, bloques };
}

let actual = cargarEscena(proyecto.firstLayout);
const frame = () => {
  actual.bloques.forEach((b) => b(actual.rs, [], null));
  soltado = false;
  if (escenaPedida) { actual = cargarEscena(escenaPedida); escenaPedida = null; }
};
const tocar = (nombre, n) => {
  const o = actual.objetos[nombre][n || 0];
  if (!o) throw new Error("No hay " + nombre + " en " + actual.nombre);
  const a = o.getAABB(); cursor = [a.min[0] + 5, a.min[1] + 5]; soltado = true; frame();
};
const tocarEn = (x, y) => { cursor = [x, y]; soltado = true; frame(); };
const txt = (n, i) => actual.objetos[n][i || 0].texto;
const oculto = (n, i) => actual.objetos[n][i || 0].oculto;

let fallas = 0;
const check = (ok, que) => { console.log((ok ? "  OK    " : "  FALLA ") + que); if (!ok) fallas++; };

{ // cada imagen que usa un sprite tiene que estar en la lista de recursos (si no, GDevelop muestra el cuadrado de la G)
  const recursos = new Set(proyecto.resources.resources.map((r) => r.name)), faltan = new Set();
  proyecto.layouts.forEach((l) => l.objects.forEach((o) => (o.animations || []).forEach((a) => a.directions.forEach((d) => d.sprites.forEach((sp) => { if (!recursos.has(sp.image)) faltan.add(sp.image); })))));
  const ok = faltan.size === 0;
  console.log((ok ? "  OK    " : "  FALLA ") + "todas las imágenes de los sprites están en los recursos del proyecto" + (ok ? "" : ": " + [...faltan].slice(0, 3).join(", ")));
  if (!ok) process.exitCode = 1;
}
console.log("Pantalla Juego:");
frame();
{ const td = actual.objetos.TxtOro[0]; check(td instanceof gdjs.BitmapTextRuntimeObject && typeof td.setCharacterSize === "function" && typeof td.setColor === "function", "los textos blancos usan las letras de Gemini (Bitmap Text con los comandos de texto)"); }
check(txt("TxtEtapa") === "Normal 1-1" && oculto("TxtRelojJefe"), "arranca en Normal 1-1 (sin reloj): " + txt("TxtEtapa"));
for (let i = 0; i < 60 * 60; i++) frame();
check(/^[1-9]\d*$/.test(txt("BtnColmena")), "después de pelear hay taps: " + txt("BtnColmena").replace("\n", " "));
const hayNumeros = () => (actual.objetos.SprNum || []).some((t) => !t.oculto) || actual.objetos.TxtDano.some((t) => !t.oculto && /\d/.test(t.texto));
for (let i = 0; i < 600 && !hayNumeros(); i++) frame(); // entre oleadas la abeja camina y no hay números
check(hayNumeros(), "se ven números de daño (dibujos de Gemini)");
check(/^\d+\/\d+$/.test(txt("TxtExp")) && txt("TxtAvatarNivel").startsWith("Lv "), "perfil con nivel y experiencia: " + txt("TxtAvatarNivel") + " " + txt("TxtExp"));
const vis = (n) => (actual.objetos[n] || []).filter((o) => !o.oculto).length;
const eq = (k) => actual.objetos.SprEquipo[k];
tocar("BtnColmena"); frame();
check(oculto("BtnEquipar") && vis("SprHumoMiel") >= 1 && !eq(12).oculto && /^(arma_aguijon|[a-z]+)_\d\d_[a-d]$/.test(eq(12).anim) && (actual.objetos.SprColmena[0].sx !== actual.objetos.SprColmena[0].sy),
  "tocar la colmena: se sacude y sale humo de miel con el ítem (todavía sin ventana)");
for (let i = 0; i < 40; i++) frame();
check(vis("SprHumoMiel") === 14 && vis("SprBrilloMiel") > 0 && vis("SprGotaMiel") === 4 && eq(12).y > 850 && eq(12).y < 1000, "el ítem (con su dibujo " + eq(12).anim + ") queda flotando sobre la nube de miel: " + Math.round(eq(12).y));
check(!oculto("BtnEquipar"), "después se abre Comparar");
tocarEn(360, 1240);
check(oculto("BtnEquipar") && !eq(12).oculto, "tocar afuera cierra Comparar y el ítem sigue en el humo");
tocarEn(360, 975);
check(!oculto("BtnEquipar") && !oculto("TxtCmpCinta", 1) && txt("TxtCmpCinta", 1) === "NUEVO" && /\[.+\]$/.test(txt("TxtCmpNombre", 1)) && /^Nv \d+$/.test(txt("TxtCmpNivel", 1)) && txt("TxtCmpEtiqueta", 0) === "Vida",
  "tocar la colmena abre Comparar equipo (actual arriba, nuevo abajo): " + txt("TxtCmpNombre", 1) + " | " + txt("TxtCmpPoder"));
check(txt("BtnDescartar").startsWith("Vender") && txt("BtnEquipar") === "Equipar", "botones Vender y Equipar");
tocar("BtnEquipar");
check(oculto("BtnEquipar") && actual.objetos.TxtEspacio.some((t) => t.texto.startsWith("Nv ")) && vis("SprHumoIcono") === 0, "equipar lo pone en el panel de equipo (y se va el humo)");
{
  const jm = global.gdjs.abeja.estado.juego, B = global.gdjs.abeja.BALANCE;
  const iArma = B.equipo.findIndex((e) => e.nombre === "Arma"), iAnt = B.equipo.findIndex((e) => e.nombre === "Antifaz"), iCasco = B.equipo.findIndex((e) => e.nombre === "Casco");
  const ponerItem = (esp, rareza, diseno) => { jm.guardado.equipo[esp] = Object.assign({}, jm.guardado.equipo.find((x) => x) || {}, { espacio: esp, rareza: rareza, diseno: diseno, nivel: 1 }); };
  ponerItem(iArma, 4, 1); ponerItem(iAnt, 11, 5); ponerItem(iCasco, 2, 3); frame();
  check(!eq(iArma).oculto && eq(iArma).anim === "arma_aguijon_05_b" && eq(iAnt).anim === "antifaz_12_c" && eq(iCasco).anim === "casco_03_d", "el panel muestra el dibujo de cada pieza (rareza y diseño): " + [eq(iArma).anim, eq(iAnt).anim, eq(iCasco).anim].join(", "));
  check(!eq(13).oculto && eq(13).anim === "arma_aguijon_05_b" && eq(14).oculto, "la abeja lleva solo el arma en la mano (ni antifaz ni casco)");
  const abeja = actual.objetos.SprAbeja[0];
  check(eq(13).x > abeja.x + 40, "el arma va a la derecha (en la mano): arma " + Math.round(eq(13).x) + " abeja " + Math.round(abeja.x));
  jm.guardado.clase = 1; jm.guardado.camino = 2; frame();
  check(eq(13).anim === "arma_mago_oscuridad_05_b", "con clase y camino el arma es de su familia: " + eq(13).anim);
  jm.guardado.clase = 0; jm.guardado.camino = 0; jm.guardado.equipo[iArma] = null; jm.guardado.equipo[iAnt] = null; jm.guardado.equipo[iCasco] = null; frame();
  check(eq(13).oculto && eq(14).oculto, "sin arma ni antifaz no se dibuja nada");
}
tocar("BtnColmena"); for (let i = 0; i < 40; i++) frame(); tocar("BtnDescartar");
check(oculto("BtnDescartar"), "descartar cierra el ítem");
tocar("BtnAutoColmena");
check(!oculto("TxtAutoTitulo") && txt("BtnAutoColmena").endsWith("OFF") && txt("TxtAutoValor", 0).includes("Normal o mejor") && txt("TxtAutoValor", 1).includes("Cualquiera"),
  "tocar Auto abre sus ajustes (rareza mínima y filtros): " + txt("TxtAutoValor", 0));
tocarEn(437, 331); // caja de rareza mínima: abre la lista de 12
check(!oculto("TxtAutoLista", 0) && txt("TxtAutoLista", 11) === "Exótico" && oculto("TxtAutoLista", 12), "la caja de rareza abre la lista de las 12 rarezas");
tocarEn(445, 466); // fila 2: Útil
check(txt("TxtAutoValor", 0).includes("Útil") && oculto("TxtAutoLista", 0), "elegir en la lista cambia la rareza mínima y la cierra: " + txt("TxtAutoValor", 0));
tocarEn(437, 331); tocarEn(445, 413); // vuelve a Normal
tocarEn(494, 501); // filtro 1, segundo extra: lista de 17 (Cualquiera + 16)
check(!oculto("TxtAutoLista", 16) && txt("TxtAutoLista", 0) === "Cualquiera", "la caja del filtro abre la lista de extras: " + txt("TxtAutoLista", 1));
tocarEn(494, 264); // fila 2: el primer extra
check(!txt("TxtAutoValor", 2).includes("Cualquiera"), "el filtro se cambia eligiendo en la lista: " + txt("TxtAutoValor", 2));
tocarEn(494, 501); tocarEn(494, 211); // vuelve a Cualquiera
check(txt("TxtAutoValor", 2).includes("Cualquiera"), "y vuelve a Cualquiera");
tocarEn(361, 982); // Iniciar
check(oculto("TxtAutoTitulo") && txt("BtnAutoColmena").endsWith("ON"), "Iniciar cierra la ventana y prende el Auto");
for (let k = 0; k < 200; k++) {
  for (let i = 0; i < 30; i++) frame();
  if (!oculto("BtnEquipar")) tocar("BtnEquipar"); // cuando el ítem cumple la rareza, el auto se frena hasta que decidís
}
for (let k = 0; k < 40 && gdjs.abeja.estado.juego.guardado.itemNuevo; k++) { frame(); if (!oculto("BtnEquipar")) tocar("BtnEquipar"); } // si quedó uno esperando (o saliendo de la colmena), se decide antes de tocar Auto
check(/^[0-3]$/.test(txt("BtnColmena")), "con Auto la colmena usa sola los taps: " + txt("BtnColmena").replace("\n", " "));
tocar("BtnAutoColmena");
check(txt("BtnAutoColmena").endsWith("OFF") && oculto("TxtAutoTitulo"), "tocar Auto prendido lo apaga");
// Ventana "Mejora de Colmena"
{
  const xy = (x, y) => { cursor = [x, y]; soltado = true; frame(); };
  const jj = gdjs.abeja.estado.juego, nivel0 = jj.guardado.colmena;
  xy(440, 1095);
  check(!oculto("TxtMejTitulo") && actual.objetos.TxtMejNombre.length === 12 && txt("TxtMejNivel").includes("Nivel actual: " + nivel0),
    "el cartelito del nivel abre Mejora de Colmena (12 rarezas): " + txt("TxtMejNivel"));
  jj.guardado.oro = 1e9;
  xy(513, 830);
  check(txt("TxtMejBarra").startsWith("Espera") && jj.guardado.colmena === nivel0 && txt("TxtMejComprar").startsWith("Terminar ya"), "Comprar paga y empieza la espera: " + txt("TxtMejBarra"));
  xy(362, 959);
  check(jj.guardado.colmena === nivel0, "Mejorar no sube mientras hay espera");
  const tk = jj.guardado.ticketsTiempo;
  xy(353, 185);
  check(jj.guardado.ticketsTiempo === tk - 1 && txt("TxtMejBarra") === "¡Listo para mejorar!", "un ticket de tiempo baja 5 min (alcanza para nivel " + (nivel0 + 1) + ")");
  xy(362, 959);
  check(jj.guardado.colmena === nivel0 + 1 && txt("TxtMejNivel").includes("Nivel actual: " + (nivel0 + 1)), "Mejorar sube la colmena a " + jj.guardado.colmena);
  jj.guardado.colmena = 10; jj.guardado.diamantes = 1000; frame();
  const oro0 = jj.guardado.oro, cuota = jj.costoMejora();
  xy(513, 830);
  check(txt("TxtMejBarra").startsWith("Pagos 1/4") && jj.guardado.oro === oro0 - cuota, "nivel 10→11 se paga en 4 cuotas de " + cuota + ": " + txt("TxtMejBarra"));
  xy(513, 830); xy(513, 830); xy(513, 830);
  const d = jj.diamantesParaTerminar();
  check(txt("TxtMejBarra").startsWith("Espera") && d === Math.ceil(jj.esperaColmena() / 60), "nivel 10→11: espera " + txt("TxtMejBarra").replace("Espera ", "") + ", terminar ya cuesta " + d + " diamantes");
  xy(513, 830);
  check(jj.guardado.diamantes === 1000 - d && txt("TxtMejBarra") === "¡Listo para mejorar!", "Terminar ya con diamantes");
  xy(362, 959);
  check(jj.guardado.colmena === 11, "y Mejorar la sube a 11");
  jj.guardado.colmena = 29; jj.guardado.oro = 1e12; frame(); for (let k = 0; k < 5; k++) xy(513, 830);
  check(/^Espera \d{3,}:\d\d$/.test(txt("TxtMejBarra")), "la espera larga se muestra en minutos: " + txt("TxtMejBarra"));
  jj.guardado.colmenaPagada = false;
  jj.guardado.diamantes = 0; jj.guardado.colmena = nivel0 + 1;
  xy(362, 1138);
  check(oculto("TxtMejTitulo"), "la X cierra la ventana");
}
tocar("BtnAuto");
check(txt("BtnAuto").endsWith("OFF"), "AUTO de habilidades se apaga");
tocar("BtnAuto");
tocar("BtnVelocidad");
check(txt("BtnVelocidad") === "x2", "botón de velocidad cambia a x2");
for (let i = 0; i < 60 * 4; i++) frame();
check(Object.keys(almacen).length === 1, "la partida se guarda sola");
check(txt("BtnCompaneros") === "" && !actual.objetos.SprNavCompaneros[0].oculto, "la pestaña Compañeros es solo su ícono");

{ // con oleadas de 3 se avanza rápido: para lo que sigue, la partida queda antes de la etapa 10 (sin lugares de compañeros abiertos)
  const g0 = gdjs.abeja.estado.juego.guardado;
  g0.etapaMaxima = Math.min(g0.etapaMaxima, 9); g0.etapa = Math.min(g0.etapa, 9); g0.equipados.companeros = g0.equipados.companeros.map(() => -1);
}
console.log("Pantalla Compañeros:");
tocar("BtnCompaneros"); frame();
check(actual.nombre === "Juego" && !oculto("TxtBloqueo") && txt("TxtBloqueo") === "Se abre al superar Normal 1-10" && actual.objetos.SprNavCandado.some((c) => !c.oculto),
  "antes de Normal 1-10 Compañeros está cerrado (candado y cartel): " + txt("TxtBloqueo"));
gdjs.abeja.estado.juego.guardado.etapaMaxima = 10; // se abre al superar Normal 1-10 (Agustin 19-dic)
tocar("BtnCompaneros"); gdjs.abeja.estado.juego.guardado.etapaMaxima = 9; frame(); // adentro: vuelve a 9 para probar los lugares cerrados
check(actual.nombre === "Companeros", "se abre la pantalla de compañeros");
check(txt("TxtTitulo") === "Compañero" && txt("TxtMensaje") === "Conseguí compañeros en la Tienda.", "pantalla estilo LoM sin compañeros: " + txt("TxtMensaje"));
check(actual.objetos.TxtLugarNombre.every((t) => t.oculto || t.texto === "+") && actual.objetos.TxtLugarNombre.every((t) => !t.texto.startsWith("Etapa")), "5 lugares cerrados con el + (como en Habilidad), sin cartel de etapa");
check(actual.objetos.TxtHabCopias.filter((t) => !t.oculto).length >= 15, "grilla con los 61 compañeros (con scroll)");
const enXY = (x, y) => { cursor = [x, y]; soltado = true; frame(); };
enXY(222, 260); // un lugar cerrado (el 2°)
check(txt("TxtMensaje") === "Normal 2-10", "tocar un lugar cerrado dice en qué etapa se abre: " + txt("TxtMensaje"));
enXY(84, 500); // primer compañero de la grilla (bloqueado)
check(!oculto("TxtCDTitulo") && txt("TxtCDTitulo") === "Detalles del Compañero" && txt("TxtCDEfecto").startsWith("Efectos del despliegue") && oculto("TxtDetalle"), "se abre la ficha grande estilo LoM: " + txt("TxtCDNombre") + " · " + txt("TxtCDRaza") + " · " + txt("TxtCDRareza"));
console.log("        " + actual.objetos.TxtCDStat.map((t) => t.texto).join(" | "));
check(txt("TxtCDNivel") === "Bloqueado" && txt("TxtCDBotonB") === "Ir a Conseguir" && oculto("TxtCDBotonA"), "bloqueado: un solo botón Ir a Conseguir");
const antes = txt("TxtCDNombre");
enXY(640, 360); // flecha ›
check(txt("TxtCDNombre") !== antes && !oculto("TxtCDTitulo"), "la flecha › pasa al siguiente: " + txt("TxtCDNombre"));
enXY(240, 360); // flecha ‹ (dentro del retrato, no es flecha) → no cierra
enXY(80, 360); // flecha ‹
check(txt("TxtCDNombre") === antes, "la flecha ‹ vuelve");

console.log("Pantalla Tienda:");
enXY(360, 1182); frame(); // Ir a Conseguir
check(actual.nombre === "Tienda" && gdjs.abeja.estado.tienda === "companeros" && txt("TxtTab", 1) === "Compañero", "Ir a la Tienda abre la máquina en Compañero");
check(txt("TxtNivelLv") === "Lv.1" && txt("TxtNivelTienda") === "0/15", "barra de nivel de la tienda: " + txt("TxtNivelLv") + " " + txt("TxtNivelTienda"));
check(txt("BtnSortear15").endsWith(" 15") && txt("BtnSortear15D").endsWith(" 300") && txt("BtnSortear35").startsWith("Invocar 35 veces") && actual.objetos.SprBtnTicket.filter((o) => !o.oculto).length === 2 && actual.objetos.SprBtnDiamante.filter((o) => !o.oculto).length === 1, "3 botones: " + [txt("BtnSortear15"), txt("BtnSortear15D"), txt("BtnSortear35")].map((t) => t.replace("\n", " ")).join(" / "));
enXY(514, 872);
check(!oculto("TxtProbTitulo") && txt("TxtProbTitulo") === "Probabilidades" && txt("TxtProbNivel") === "Nivel 1", "(i) abre la ventana de Probabilidades en el nivel de la tienda");
check(txt("TxtProbNombre", 1) === "Bien" && txt("TxtProbValor", 0) === "100%" && txt("TxtProbValor", 1) === "0%", "nivel 1: Normal 100%, Bien 0%");
enXY(490, 255); enXY(490, 255);
check(txt("TxtProbNivel") === "Nivel 3" && txt("TxtProbValor", 2) === "10%", "flecha > pasa a Nivel 3: Excelente " + txt("TxtProbValor", 2));
for (let k = 0; k < 30; k++) enXY(490, 255);
check(txt("TxtProbNivel") === "Nivel 25" && txt("TxtProbValor", 2) === "23,62%" && txt("TxtProbValor", 7) === "0,08%", "nivel 25: Excelente 23,62%, Exótico 0,08%");
enXY(240, 255);
check(txt("TxtProbNivel") === "Nivel 24" && !oculto("TxtProbTitulo"), "flecha < vuelve a Nivel 24 sin cerrar");
enXY(360, 600);
check(!oculto("TxtProbTitulo"), "tocar adentro de la ventana no la cierra");
enXY(362, 1093);
check(oculto("TxtProbTitulo") && oculto("TxtProbNombre"), "la X cierra la ventana");
enXY(514, 872); enXY(10, 10);
check(oculto("TxtProbTitulo"), "tocar afuera también la cierra");
tocar("BtnSortear15D");
check(txt("TxtAvisoTienda").includes("diamantes"), "sin diamantes avisa: " + txt("TxtAvisoTienda"));
tocar("BtnSortear15");
const iconosRes = () => (actual.objetos.SprResIcono || []).filter((o) => !o.oculto);
const esperarRes = (seg) => { for (let i = 0; i < seg * 60; i++) frame(); };
check(iconosRes().length < 15, "los premios aparecen de a uno (al principio se ven " + iconosRes().length + ")");
esperarRes(1); const aMitad = iconosRes().length;
check(aMitad > 0 && aMitad < 15, "al segundo ya salieron algunos, no todos (" + aMitad + ")");
enXY(360, 600); // tocar adentro: salen todos de una
check(!oculto("TxtResTitulo") && txt("TxtResTitulo") === "Enhorabuena por conseguir", "Invocar 15 con tickets abre la ventana Enhorabuena por conseguir");
check(iconosRes().length === 15 && iconosRes().every((o) => /^c\d\d$/.test(o.anim)), "la grilla muestra los 15 compañeros que tocaron (" + iconosRes().map((o) => o.anim).join(" ") + ")");
check(oculto("BtnSortear15") && txt("TxtResBoton", 0) === "Invocar 15 veces" && txt("TxtResBoton", 1) === "Invocar 35 veces", "botones verdes Invocar 15 / 35 (los de la máquina se esconden)");
enXY(360, 600);
check(!oculto("TxtResTitulo"), "tocar adentro de la ventana no la cierra");
gdjs.abeja.estado.juego.guardado.tickets.companeros += 30;
enXY(487, 975); // botón verde de 35
check(iconosRes().length < 35, "los 35 también aparecen de a uno");
enXY(360, 600);
check(iconosRes().length === 35 && !oculto("TxtResTitulo"), "tocar mientras aparecen los muestra todos de una (sin cerrar)");
check(iconosRes().length === 35, "el botón verde de 35 vuelve a invocar: 35 casilleros (repetir cuesta " + txt("TxtResPrecio", 1) + ")");
enXY(360, 1088);
check(oculto("TxtResTitulo") && iconosRes().length === 0, "la X cierra la ventana");
enXY(265, 273); // pestaña Habilidad de la tabla
check(gdjs.abeja.estado.tienda === "habilidades" && txt("TxtTab", 0) === "Habilidad", "pestaña Habilidad");
tocar("BtnSortear15"); enXY(360, 600);
check(!oculto("TxtResTitulo") && iconosRes().length === 15 && iconosRes().every((o) => /^h\d\d$/.test(o.anim)), "sortear habilidades: la misma ventana con íconos de habilidades");
enXY(600, 1247); frame();
check(actual.nombre === "Juego" && oculto("BtnNavJuego"), "tocar otra vez Tienda vuelve a la pelea (no hay botón de pelea)");
const nHab = Math.min(gdjs.abeja.estado.juego.lugaresAbiertos("habilidades"), gdjs.abeja.estado.juego.habilidadesPorPoder().length); // con mala suerte salen menos de 5 distintas
check(gdjs.abeja.estado.juego.equipados("companeros").length === 0 && gdjs.abeja.estado.juego.equipados("habilidades").length === nHab, "después de sortear se llenan los lugares de habilidades (" + nHab + "); compañeros esperan la etapa 10");
{
  const compPelea = () => (actual.objetos.SprCompPelea || []).filter((o) => !o.oculto);
  check(compPelea().length === 0, "sin compañeros equipados no vuela ninguno al lado de la abeja");
  const jc = gdjs.abeja.estado.juego; jc.guardado.etapaMaxima = Math.max(jc.guardado.etapaMaxima, 30); jc.rellenarVacios("companeros"); frame();
  const eqc = jc.equipados("companeros");
  check(eqc.length > 0 && compPelea().length === eqc.length && compPelea().every((o, i) => o.anim === "c" + String(eqc[i] + 1).padStart(2, "0")), "los compañeros equipados (" + eqc.length + ") aparecen con su dibujo al lado de la abeja");
  jc.guardado.equipados.companeros = []; frame();
}
{
  const jm = gdjs.abeja.estado.juego, sm = () => actual.objetos.SprMonstruo[0], bichoSm = () => sm().__bicho || sm().anim;
  sm().setAnimationName("m01");
  if (sm().anim === "m01") {
    const ver = (e, ola, quedan) => { jm.descansando = 0; jm.oleada = jm.datosOla(e, ola || 1); jm.monstruosRestantes = quedan || jm.oleada.monstruos; jm.monstruoHp = 1e15; jm.abejaHp = 1e15; const an = gdjs.abeja.estado.anim; an.muerte = 9; an.claveOla = e + "-" + (ola || 1); an.vs = 99; frame(); };
    const cola = () => (actual.objetos.SprMonstruoCola || []).filter((o) => !o.oculto).sort((a, b) => a.x - b.x).map((o) => o.__bicho || o.anim); // de la más cercana a la más lejana
    ver(1, 1);
    check(jm.oleada.monstruos === 8 && bichoSm() === "m01" && cola().slice().sort().join() === "m01,m11", "oleada de 8 menores: salen 3 primero, de cerca y de lejos turnados (" + [bichoSm()].concat(cola()).join(" ") + ")");
    { // cuadros de bichos (grillas de Gemini): quieto = golpe_0, pega con el golpe y entra caminando
      const an = gdjs.abeja.estado.anim, cu = () => (sm().__cuadro || "").replace(/^.*\//, "");
      ver(19, 1); jm._timerMonstruo = 0; an.entrada = 9; an.paso = 9; an.posX = 0; an.ataque = 9; frame(); const quieto = cu();
      jm._timerMonstruo = 0; an.ataque = 0.2; frame(); const pega = cu();
      jm._timerMonstruo = 0; an.ataque = 9; an.posX = 820; frame(); const camina = cu();
      check(!gdjs.abeja.CUADROS_BICHOS.m02 || (quieto === "m02_golpe_0.png" && /^m02_golpe_[2-4]\.png$/.test(pega) && /^m02_caminar_\d\.png$/.test(camina) && sm().anim === "v364"),
        "el bicho se anima por cuadros (la hormiga): quieto " + quieto + ", pega " + pega + ", entra " + camina);
      // camina hacia la abeja y, mientras camina, no pega; la polilla (tira polvo) se queda lejos
      an.posX = 820; jm._timerMonstruo = 0.5; const at0 = jm.ataquesMonstruo || 0; frame(); const x1 = an.posX, tim = jm._timerMonstruo, pegoCaminando = (jm.ataquesMonstruo || 0) !== at0;
      for (let k = 0; k < 200; k++) frame();
      const cerca = an.posX;
      ver(56, 1); an.posX = 820; for (let k = 0; k < 200; k++) frame(); const polilla = an.posX;
      check(x1 < 820 && !pegoCaminando && tim > 0.5 && cerca < 400 && Math.abs(polilla - 425) < 1, "los de cuerpo a cuerpo caminan hasta la abeja (llega a " + Math.round(cerca) + ", sin pegar en el camino y listo para pegar al llegar) y la polilla se queda lejos (" + polilla + ")");
    }
    ver(1, 1, 6);
    check(cola().length === 0, "cae el 2.º de la 1.ª tanda: no queda nadie esperando");
    ver(1, 1, 5);
    check(cola().length === 2 && gdjs.abeja.estado.anim.entrada < 0.5, "después entran 3 más caminando");
    ver(1, 5);
    check(bichoSm() === "j01" && cola().length === 0 && !oculto("TxtRelojJefe") && /^00:[0-4]\d$/.test(txt("TxtRelojJefe")), "la 5.ª oleada es el jefe del grupo (" + bichoSm() + ") con reloj " + txt("TxtRelojJefe"));
    { // al llegar la oleada del jefe sale el "VS" y la pelea espera
      const an = gdjs.abeja.estado.anim; jm.descansando = 0; jm.oleada = jm.datosOla(2, 5); jm.monstruosRestantes = 1; jm.monstruoHp = 1e15; jm.abejaHp = 1e15; frame();
      const vsSe = oculto("SprVsFondo") && !oculto("SprVsMiel") && !oculto("SprVsBichos") && !oculto("SprVsAbeja") && !oculto("SprVsJefe") && actual.objetos.SprVsJefe[0].anim === "j01" && jm.descansando > 0;
      const mielAfuera = actual.objetos.SprVsMiel[0].x < -100; // la mitad de miel entra desde la izquierda
      for (let k = 0; k < 40; k++) frame();
      const juntas = Math.abs(actual.objetos.SprVsMiel[0].x) < 10 && Math.abs(actual.objetos.SprVsBichos[0].x) < 10 && !oculto("SprVsLetras") && !oculto("SprVsRayo");
      for (let k = 0; k < 140; k++) frame();
      check(vsSe && mielAfuera && juntas && oculto("SprVsMiel") && oculto("SprVsBichos") && oculto("SprVsLetras") && oculto("SprVsRayo") && an.vs > 2.2, "al llegar el jefe: las mitades del VS entran de cada lado, se juntan con el rayo y las letras, y después se va");
    }
    ver(4, 3);
    const celdas = actual.objetos.SprOlaCelda.map((c) => c.anim).join();
    check(celdas === "encendida,encendida,actual,apagada" && actual.objetos.SprOlaLlena[0].anim === "p3" && actual.objetos.SprOlaJefe[0].anim === "gris", "indicador de oleada con dibujos: 2 pasadas, la 3.ª actual, jefe apagado (" + celdas + ")");
    ver(4, 5);
    check(actual.objetos.SprOlaJefe[0].anim === "rojo" && actual.objetos.SprOlaLlena[0].anim === "p5", "en la oleada del jefe el emblema se prende");
    { // perdiste con el jefe: botón Desafiar en lugar de los puntos
      jm.guardado.farmeo = true; ver(3, 2);
      const conBoton = !oculto("TxtDesafiar") && txt("TxtDesafiar") === "Desafiar" && !oculto("SprDesafiar") && oculto("SprOlaBarra");
      const conCartel = !oculto("SprDerrotaCartel") && !oculto("SprDerrotaFranja") && actual.objetos.SprDesafiar[0].y > 380;
      tocarEn(360, 470);
      check(conBoton && conCartel && !jm.guardado.farmeo && jm.oleada.jefe && jm.guardado.ola === 5, "al perder con el jefe sale el cartel DERROTA con Desafiar abajo, y al tocarlo vuelve el jefe");
      frame(); check(oculto("TxtDesafiar") && oculto("SprDesafiar") && !oculto("SprOlaBarra") && oculto("SprDerrotaCartel"), "y el botón y el cartel se van");
      jm.guardado.farmeo = true; frame(); const salio = !oculto("SprDerrotaCartel"); for (let k = 0; k < 400 && !oculto("SprDerrotaCartel"); k++) frame();
      const arriba = oculto("SprDerrotaCartel") && oculto("SprDerrotaFranja") && actual.objetos.SprDesafiar[0].y < 300;
      tocarEn(360, 232);
      check(salio && arriba && !jm.guardado.farmeo, "el cartel se va solo y Desafiar vuelve arriba (" + Math.round(actual.objetos.SprDesafiar[0].y) + ")");
    }
    ver(10, 5); const j1 = bichoSm(); ver(11, 5); const j2 = bichoSm(); ver(19, 2); const m2 = bichoSm();
    check(j1 === "j01" && j2 === "j02" && m2 === "m02", "Normal 1-1 a 1-10 = jefe 1, 2-1 a 2-10 = jefe 2 y su bicho: " + [j1, j2, m2].join(" "));
    ver(101, 5);
    check(bichoSm() === "j01" && txt("TxtEtapa").startsWith("Medio 1-1"), "en Medio 1-1 vuelve el jefe 1: " + txt("TxtEtapa"));
    ver(1000, 1);
    check(bichoSm() === "m10", "Infinito 10-10: " + bichoSm());
    const fondo = () => (actual.objetos.SprFondo || []).map((o) => o.anim).join();
    ver(1); const f1 = fondo(); ver(15); const f2 = fondo(); ver(110); const f1b = fondo(); ver(1000); const f10 = fondo();
    check(f1 === "f01,f01" && f2 === "f02,f02" && f1b === "f01,f01" && f10 === "f10,f10", "el fondo va con el primer número: " + [f1, f2, f1b, f10].join(" / "));
    const fx = actual.objetos.SprFondo.map((o) => o.x).sort((a, b) => a - b);
    check(fx[0] <= 0 && fx[1] - fx[0] === 1264 && fx[1] > 0, "las 2 copias del fondo van seguidas y tapan la pantalla: " + fx.join(" "));
    jm.empezarOleada(); frame();
  }
}
{ // animación por cuadros (mago_luz_100): quieto en loop, golpe al disparar, sin piezas; después vuelve todo como estaba
  const jm = gdjs.abeja.estado.juego, an = gdjs.abeja.estado.anim, o = actual.objetos, skinReal = jm.skinAbeja;
  jm.skinAbeja = () => "mago_luz_100"; an.disparo = 9; frame();
  const a1 = o.SprAbeja[0].vista; for (let k = 0; k < 6; k++) frame(); const a2 = o.SprAbeja[0].vista;
  check(/^v_mago_luz_100_(quieto_\d\d|caminar_\d)$/.test(a1) && a1 !== a2 && o.SprAbejaBrazo[0].oculto && o.SprAbejaAlas[0].oculto, "con cuadros el personaje se anima cuadro a cuadro (" + a1 + " → " + a2 + ") y sin piezas");
  an.disparo = 0.26; frame();
  check(o.SprAbeja[0].vista === "v_mago_luz_100_golpe_4", "al disparar pasa al golpe (cuadro 4 cuando sale el tiro): " + o.SprAbeja[0].vista);
  jm.skinAbeja = skinReal; an.disparo = 9; frame();
}
if (actual.objetos.SprAbejaBrazo) check(/^v_base_(quieto_\d\d|caminar_\d|golpe_\d)$/.test(actual.objetos.SprAbeja[0].vista) && actual.objetos.SprAbejaBrazo[0].oculto && actual.objetos.SprAbejaAlas[0].oculto, "la abeja base ya va por cuadros (sin piezas): " + actual.objetos.SprAbeja[0].vista);
check(txt("BtnHabilidades") === "" && !actual.objetos.SprNavHabilidades[0].oculto, "la pestaña Clase (reemplaza a Habilidades) es solo su ícono");

console.log("Pantalla Habilidades (como Legend of Mushroom):");
const jh = gdjs.abeja.estado.juego;
const etapaAntesHab = jh.guardado.etapaMaxima; jh.guardado.etapaMaxima = Math.max(etapaAntesHab, 90); // los 5 lugares de habilidad abiertos (se abren hasta Normal 9-10)
while (jh.habilidadesPorPoder().length < 7) { jh.guardado.tickets.habilidades += 15; jh.sortear("habilidades", 15); } // al menos 7 distintas
tocar("BtnHabilidades"); frame();
check(actual.nombre === "Clase", "el ícono de la barra abre la pantalla Clase");
tocarEn(545, 1196); frame();
check(actual.nombre === "Habilidades" && txt("TxtTitulo") === "Habilidad", "desde Clase, la pestaña Habilidad abre la pantalla de habilidades");
check(/^Vida, Ataque, Defensa \+\d/.test(txt("TxtPosesion")) && !txt("TxtPosesion").endsWith("+0%"), "posesión total: " + txt("TxtPosesion"));
const visibles = () => actual.objetos.TxtHabCopias.filter((t) => !t.oculto);
check(visibles().length >= 15 && visibles().length < 38, "la grilla muestra " + visibles().length + " (el resto con scroll)");
check(actual.objetos.TxtLugarNivel.filter((t) => !t.oculto).length === 5, "los 5 lugares muestran lo equipado");
const quitada = jh.guardado.equipados.habilidades[0];
tocarEn(84, 260); // primer lugar
check(!oculto("TxtDetalle") && txt("BtnDetEquipar") === "Quitar", "tocar un lugar abre la ficha: " + txt("TxtDetNombre") + " · " + txt("TxtDetTitulo"));
tocar("BtnDetEquipar");
check(oculto("TxtDetalle") && jh.equipados("habilidades").length === 4, "Quitar la saca: " + txt("TxtMensaje"));
const animQuitada = "h" + String(quitada + 1).padStart(2, "0");
const suNombre = actual.objetos.SprHabIcono // con íconos se busca el dibujo; sin íconos, el nombre
  ? actual.objetos.SprHabIcono.find((o) => !o.oculto && o.anim === animQuitada)
  : actual.objetos.TxtHabNombre.find((t) => !t.oculto && t.texto === gdjs.abeja.BALANCE.habilidades[quitada].corto);
tocarEn(suNombre.x + 5, suNombre.y + 5); // la que sacamos, en la grilla
check(!oculto("TxtDetalle") && txt("BtnDetEquipar") === "Equipar", "tocar una de la grilla abre su ficha");
tocar("BtnDetEquipar");
check(jh.equipados("habilidades").length === 5 && txt("TxtMensaje").startsWith("Equipaste"), "Equipar la pone en uso");
const bloqueada = jh.guardado.misHabilidades.findIndex((m) => m.nivel === 0);
gdjs.abeja.estado.detalle = bloqueada; frame();
check(txt("BtnDetMejorar") === "Ir a Tienda" && oculto("BtnDetEquipar") && txt("TxtDetNivel") === "Bloqueado", "bloqueada: un solo botón Ir a Tienda");
tocar("BtnDetMejorar");
check(actual.nombre === "Tienda", "Ir a Tienda lleva a la Tienda");
tocarEn(360, 1247); frame();
check(actual.nombre === "Clase", "desde la Tienda, el ícono del medio va a Clase");
tocarEn(545, 1196); frame();
tocarEn(660, 40);
check(!oculto("TxtDetalle") && txt("TxtDetTitulo") === "Cómo funcionan", "(i) muestra la ayuda");
tocarEn(10, 10);
check(oculto("TxtDetalle"), "tocar afuera cierra la ventana");
// Arrastrar la grilla
presionado = true; cursor = [300, 900]; frame(); cursor = [300, 600]; frame(); presionado = false; soltado = true; frame();
check(gdjs.abeja.estado.scroll_habilidades > 0 && oculto("TxtDetalle"), "arrastrar mueve la grilla (y no abre fichas): " + Math.round(gdjs.abeja.estado.scroll_habilidades));
jh.guardado.misHabilidades.forEach((m) => { if (m.nivel > 0) m.copias += 6; });
gdjs.abeja.estado.scroll_habilidades = 0; frame();
check((actual.objetos.SprHabFlecha || []).some((s) => !s.oculto), "aparece la flecha verde cuando se puede mejorar");
tocarEn(528, 1150);
check(/^¡Mejoraste \d+ ve/.test(txt("TxtMensaje")), "Mejorar automático: " + txt("TxtMensaje"));
jh.quitarGacha("habilidades", 2);
tocarEn(192, 1150);
check(jh.equipados("habilidades").length === 5, "Equipar automático llena los 5");
check(bloqueada >= 0 && (actual.objetos.SprHabCandado || []).some((s) => !s.oculto), "las que no tenés muestran candado");
tocarEn(360, 1247); frame();
check(actual.nombre === "Clase", "desde Habilidades, el ícono del medio vuelve a Clase");
tocar("BtnCerrarClase"); frame();
check(actual.nombre === "Juego", "y la X de Clase vuelve a la pelea");

console.log("Clase y reset:");
gdjs.abeja.estado.juego.guardado.nivel = 15; frame();
check(oculto("BtnMago") && txt("TxtNombre").includes("Abeja Aventurera"), "nivel 15: Abeja Aventurera, todavía sin elegir clase");
{
  const o = actual.objetos, pz = ["SprAbejaAlas", "SprAbejaBrazo", "SprAbejaPiernaAtras", "SprAbejaPiernaAdelante"];
  check(/^v_aventurera_(quieto_\d\d|caminar_\d|golpe_\d)$/.test(o.SprAbeja[0].vista) && pz.every((n) => o[n][0].oculto),
    "la Aventurera va por cuadros (sin piezas): " + o.SprAbeja[0].vista);
}
gdjs.abeja.estado.juego.guardado.nivel = 30; frame();
check(!oculto("BtnMago"), "nivel 30: aparece la elección de clase");
tocar("BtnArquero");
check(["arquero", "arquero_30", "cuerpo_arquero"].includes(actual.objetos.SprAbeja[0].vista) || /^v_arquero_[a-z]+_\d+$/.test(actual.objetos.SprAbeja[0].vista), "elegir Arquero cambia el dibujo: " + actual.objetos.SprAbeja[0].vista);
{
  const o = actual.objetos, gg = gdjs.abeja.estado.juego.guardado, antes = gg.clase, vistos = [];
  ["mago", "arquero", "espadachin"].forEach((c, i) => { gg.clase = i + 1; frame(); const piezas = o.SprAbeja[0].vista === "cuerpo_" + c && !o.SprAbejaBrazo[0].oculto && o.SprAbejaBrazo[0].anim === c && !o.SprAbejaAlas[0].oculto;
    const cuadros = new RegExp("^v_" + c + "_[a-z]+_\\d+$").test(o.SprAbeja[0].vista) && o.SprAbejaBrazo[0].oculto && o.SprAbejaAlas[0].oculto;
    vistos.push(piezas ? c : cuadros ? c + " (cuadros)" : "NO " + c); });
  check(vistos.every((v) => !v.startsWith("NO")), "las 3 clases de nivel 30 se arman en piezas o en cuadros: " + vistos.join(", "));
  gg.clase = antes; gg.nivel = 50; gg.camino = 1; frame();
  check(o.SprAbejaBrazo[0].oculto && o.SprAbejaAlas[0].oculto, "las evoluciones que todavía no tienen piezas van como dibujo entero (" + o.SprAbeja[0].vista + ")");
  gg.nivel = 30; gg.camino = 0; frame();
}
check(txt("TxtNombre").includes("Arquero") && oculto("BtnMago"), "elegir Arquero: " + txt("TxtNombre"));
gdjs.abeja.estado.juego.guardado.nivel = 50; frame();
check(!oculto("BtnLuz") && !oculto("BtnOscuridad") && txt("BtnLuz").includes("Arquero Iniciado") && txt("BtnOscuridad").includes("Belial"), "nivel 50: elegir luz u oscuridad");
tocar("BtnOscuridad");
check(oculto("BtnLuz") && txt("TxtNombre").includes("Ballestero"), "elegir oscuridad: " + txt("TxtNombre"));
gdjs.abeja.estado.juego.guardado.nivel = 100; frame();
check(txt("TxtNombre").includes("Ballestero Nocturno"), "nivel 100: " + txt("TxtNombre"));
console.log("Pantalla Progreso de Evolución:");
check(actual.nombre === "Juego", "estamos en la pelea");
tocarEn(50, 50); frame();
check(actual.nombre === "Juego", "tocar el retrato ya no abre nada (pedido de Macarena)");
tocar("BtnHabilidades"); frame();
check(actual.nombre === "Clase", "el ícono de la barra abre la pantalla Clase");
console.log("Pantalla Clase:");
check(txt("TxtClaseNivel") === "100" && txt("TxtClaseValor", 0).replace("\n", " ") === "Ballestero Nocturno" && txt("TxtClaseValor", 1) === "Proyectil" && txt("TxtClaseValor", 2) === "Oscuridad", "nivel y filas Clase / Armamento / Loc.: " + [0, 1, 2].map((i) => txt("TxtClaseValor", i).replace("\n", " ")).join(" · "));
check(actual.objetos.SprClaseSkin[0].anim === "arquero_oscuridad_100" && actual.objetos.SprClasePoder[0].anim === "arquero" && txt("TxtClaseActNombre") === "Virote Perforante  (espera 15 s)" && txt("TxtClaseActTexto").includes("3300 %"), "retrato con la skin actual y el poder de la fase (Virote Perforante × 2,2): " + txt("TxtClaseActTexto").replace(/\n/g, " "));
check(/^\d.*\/\d/.test(txt("TxtClaseExp")) && txt("TxtClaseAviso") === "Alcanza Nv.150 de abeja para evolucionar (100/150)", "experiencia " + txt("TxtClaseExp") + " · " + txt("TxtClaseAviso"));
const pasivasVis = actual.objetos.SprClasePasiva.filter((o) => !o.oculto).map((o) => o.anim);
check(pasivasVis.join() === "arquero,arquero_oscuridad_50,arquero_oscuridad_70,arquero_oscuridad_100" && txt("TxtClasePasivaNivel", 4) === "Nv.150", "pasivas: las 4 ya ganadas con su dibujo y la de Nv.150 todavía con \"?\": " + pasivasVis.join(" "));
tocarEn(592, 1004);
check(!oculto("TxtClasePasivaInfo") && txt("TxtClasePasivaInfo").includes("Bloqueada"), "tocar una pasiva muestra qué hace: " + txt("TxtClasePasivaInfo").split("\n")[0]);
tocarEn(360, 600);
check(oculto("TxtClasePasivaInfo"), "otro toque cierra el cartelito");
tocarEn(528, 121); frame();
check(actual.nombre === "Evolucion", "el botón Progreso de Evolución abre el árbol");
{
  const ev = gdjs.abeja.estado, sk = actual.objetos.SprEvoSkin;
  const vis = (n) => actual.objetos[n].filter((o) => !o.oculto);
  const iActual = ev.evoArbol.pj.findIndex((p) => p.skin === "arquero_oscuridad_100");
  check(ev.evoArbol.pj.length === 41 && new Set(ev.evoArbol.pj.map((p) => p.skin)).size === 41, "el árbol tiene a la abeja y los 40 personajes");
  check(!oculto("SprEvoPedestalActual") && sk[iActual].anim === "arquero_oscuridad_100" && !sk[iActual].oculto, "abre centrado en el personaje actual (Nocturno), en el pedestal dorado");
  const iMago = ev.evoArbol.pj.findIndex((p) => p.skin === "mago_luz_100"), iNoct50 = ev.evoArbol.pj.findIndex((p) => p.skin === "arquero_oscuridad_50");
  check(!actual.objetos.SprEvoCandado[iMago].oculto && sk[iMago].color === "153;153;153" && actual.objetos.SprEvoCandado[iNoct50].oculto && sk[iNoct50].color === "255;255;255", "los de otro camino van oscuros con candado; los ya pasados, sin candado");
  const antes = ev.evoScroll;
  cursor = [600, 600]; presionado = true; frame(); cursor = [300, 600]; frame(); presionado = false; soltado = true; frame();
  check(actual.nombre === "Evolucion" && Math.abs(ev.evoScroll - Math.min(2290 - 720, antes + 300)) < 1e-6, "se arrastra de costado (" + Math.round(antes) + " → " + Math.round(ev.evoScroll) + ") y arrastrar no cuenta como toque");
  cursor = [600, 600]; presionado = true; frame(); cursor = [2600, 600]; frame(); presionado = false; soltado = true; frame();
  check(ev.evoScroll === 0 && !sk[0].oculto && sk[0].anim === "base" && txt("TxtEvoNombre", 0) === "Abeja" && vis("TxtEvoNivel").length >= 3, "al principio se ven la Abeja, la Aventurera y las etiquetas de nivel");
  tocar("BtnVolver"); frame();
  check(actual.nombre === "Clase", "la X vuelve a la pantalla Clase");
  tocarEn(362, 1196); frame();
  check(actual.nombre === "Evolucion", "Ir a Evolución también abre el árbol");
  tocar("BtnVolver"); frame(); tocar("BtnCerrarClase"); frame();
  check(actual.nombre === "Juego", "la X de Clase vuelve a la pelea");
}
console.log("Mapa del mundo:");
{
  const est = gdjs.abeja.estado, jm = est.juego, vis = (n) => actual.objetos[n].filter((o) => !o.oculto);
  const skinAntes = jm.skinAbeja; jm.skinAbeja = () => "base"; // la abeja base va en piezas (alas y piernas animadas)
  jm.guardado.itemNuevo = null; jm.guardado.etapa = 25; jm.guardado.ola = 1; jm.empezarOleada(); est.bloqueVisto = 2; frame();
  tocarEn(360, 189);
  check(!est.viaje, "abrir el mapa a mano no hace viajar a la abeja");
  frame();
  const zonas = vis("TxtZona").length, cand = vis("SprMapaCandado").length;
  check(actual.nombre === "Mapa" && zonas === 10 && cand === 0 && txt("TxtZona", 0) === "1-1" && !oculto("SprMapaAbeja") && !oculto("SprMapaAlas"), "tocar el cartel Normal X-Y abre el mapa: 10 zonas, sin candados, abeja en piezas (" + zonas + ", " + cand + ")");
  tocar("BtnVolver");
  check(actual.nombre === "Juego", "la X del mapa vuelve a la pelea");
  jm.guardado.etapa = 31; jm.guardado.ola = 1; jm.empezarOleada(); frame();
  check(actual.nombre === "Mapa" && est.viaje && est.viaje.de === 3 && est.viaje.a === 4, "al pasar el 3-10 se abre el mapa y la abeja viaja de la zona 3 a la 4");
  frame(); const x0 = actual.objetos.SprMapaAbeja[0].x, y0 = actual.objetos.SprMapaAbeja[0].y;
  for (let k = 0; k < 100; k++) frame();
  const x1 = actual.objetos.SprMapaAbeja[0].x, y1 = actual.objetos.SprMapaAbeja[0].y;
  check(Math.hypot(x1 - x0, y1 - y0) > 50 && oculto("BtnVolver") && !oculto("SprMapaPiernaAdelante") && !oculto("SprMapaAlas"), "la abeja corre por el camino moviendo las piernas (sin la X mientras viaja)");
  for (let k = 0; k < 900 && actual.nombre === "Mapa"; k++) frame();
  check(actual.nombre === "Juego" && !est.viaje, "al llegar vuelve sola a la pelea");
  jm.skinAbeja = skinAntes;
}
console.log("Animación de habilidades y poderes:");
{
  const est = gdjs.abeja.estado, jm = est.juego;
  const poderes = [...new Set(gdjs.abeja.BALANCE.personajes.map((f) => f.poder && f.poder.nombre).filter(Boolean))];
  const lanz = gdjs.abeja.BALANCE.habilidades.map((h, k) => ({ hab: k })).concat(poderes.map((n) => ({ poder: n })));
  let id = 90000, salieron = 0, esperando = 0;
  for (const l of lanz) {
    jm.descansando = 0; jm.monstruosRestantes = Math.max(1, jm.monstruosRestantes); jm.monstruoHp = 1e30; jm.abejaHp = jm.stats.hp; // ahora pegan todos los bichos de la tanda: que la abeja no muera en la prueba
    l.id = ++id; jm.lanzamientos.push(l);
    jm.golpes.push({ dano: 5, tipo: l.poder ? "poder" : "habilidad", lugar: -1, mata: false, lanz: l.id });
    frame();
    const an = est.anim, h = an.hab.find((x) => x.id === l.id);
    if (h && h.golpes.length) esperando++;
    for (let k = 0; k < 720 && an.hab.some((x) => x.id === l.id); k++) frame();
    if (!an.hab.some((x) => x.id === l.id)) salieron++;
  }
  check(esperando === lanz.length, "el número de cada habilidad espera a que llegue su animación (" + esperando + "/" + lanz.length + ")");
  { // Abeja Espejo: aparece el clon y pega con ataques básicos
    const g = jm.guardado, k = gdjs.abeja.BALANCE.habilidades.findIndex((h) => h.nombre === "Abeja Espejo");
    g.equipados.habilidades[0] = k; g.misHabilidades[k] = { nivel: 1, copias: 0 }; jm._timerHabilidades[0] = 999; g.autoHabilidades = false;
    jm.descansando = 0; jm.monstruoHp = 1e30; jm.monstruosRestantes = Math.max(1, jm.monstruosRestantes);
    const uso = jm.usarHabilidad(0);
    let vio = false, clonPega = 0;
    for (let f = 0; f < 240; f++) { jm.monstruoHp = 1e30; jm.abejaHp = jm.stats.hp; frame(); if (!actual.objetos.SprClon[0].oculto) vio = true; clonPega += (est.numeros || []).filter((n) => n.tipo === "clon" && n.edad < 0.02).length; }
    check(uso && vio && clonPega > 0, "Abeja Espejo: aparece el clon y dispara (" + clonPega + " tiros en 4 s)");
    jm.clon.resta = 0;
    // golpes como en la ficha de LoM: 2 aguijones seguidos; rocas que pegan 1 vez por segundo durante 5 s
    const contar = (nombre, frames) => {
      const kk = gdjs.abeja.BALANCE.habilidades.findIndex((h) => h.nombre === nombre);
      g.equipados.habilidades[0] = kk; g.misHabilidades[kk] = { nivel: 1, copias: 0 }; jm._timerHabilidades[0] = 999;
      jm.usarHabilidad(0);
      let n = 0;
      for (let f = 0; f < frames; f++) { jm.monstruoHp = 1e30; jm.abejaHp = jm.stats.hp; frame(); n += (est.numeros || []).filter((x) => x.tipo === "habilidad" && x.edad < 0.02).length; }
      return n;
    };
    const dos = contar("Doble Aguijón", 60), rocas = contar("Granizo de Cera", 360);
    check(dos === 2 && rocas === 5, "Doble Aguijón pega 2 veces y Granizo de Cera 5 veces en 5 s, como en LoM (" + dos + ", " + rocas + ")");
    g.equipados.habilidades[0] = -1; g.autoHabilidades = true;
  }
  check(salieron === lanz.length, "las " + lanz.length + " animaciones (38 habilidades + " + poderes.length + " poderes) terminan solas (" + salieron + ")");
}
{ // Cartel de misión: muestra la misión y su progreso; cumplida dice "¡Cobrar!" y tocándola da el premio
  { // Jefe infinito: se entra desde el Pueblo, entrada, pelea de 30 s, Huir y premios
  console.log("Jefe infinito:");
  check(!(actual.objetos.SprNavJefe || []).some((o) => !o.oculto), "ya no hay ícono del jefe en la barra de abajo");
  if (actual.nombre === "Pueblo") { tocarEn(480, 1246); frame(); }
  tocarEn(480, 1246); frame(); tocarEn(143, 658); frame();
  check(actual.nombre === "JefeInfinito" && txt("TxtJITitulo") === "Desafío del Escarabajo Infinito", "el lugar Escarabajo Infinito del Pueblo abre el jefe infinito");
  const E = () => global.gdjs.abeja.estado.ji, X = () => global.gdjs.abeja.estado.juego.jefeInf();
  check(txt("TxtJIBoton") === "Superar" && txt("TxtJIBoton", 1) === "Desafío" && txt("TxtJIIntentos") === "2" && !oculto("TxtJICant", 7), "botones Superar y Desafío, 2 intentos y 8 premios (con compañeros y habilidades)");
  tocarEn(200, 980);
  check(E().aviso.includes("Desafío") && X().intentos === 2, "Superar sin récord avisa y no gasta");
  tocarEn(640, 160); check(E().info && !oculto("TxtNotTexto"), "la (i) explica cómo funciona");
  tocarEn(360, 885); check(!E().info, "Aceptar la cierra");
  tocarEn(500, 980);
  check(E().fase === "vs" && oculto("BtnTienda"), "Desafío: cartel VS y sin barra de abajo");
  for (let k = 0; k < 120; k++) frame();
  check(E().fase === "pelea" && E().dano > 0 && !oculto("TxtJIDano") && txt("TxtJINivel").startsWith("Nv."), "le pega y salen los números de daño (" + txt("TxtJIDanoTotal") + ")");
  tocarEn(360, 1180);
  check(E().fase === "entrada" && X().intentos === 2 && X().mejorDano === 0, "Huir no gasta el intento ni da premios");
  tocarEn(500, 980);
  const oro0 = global.gdjs.abeja.estado.juego.guardado.oro;
  for (let k = 0; k < 60 * 33; k++) frame();
  check(E().fase === "premios" && X().intentos === 1 && X().mejorDano > 0 && !oculto("TxtJIResTexto") && txt("TxtJIResTexto").includes("Daño más alto"), "a los 30 s: Enhorabuena con el daño y el nivel (" + txt("TxtJIResTexto").split("\n")[0] + ")");
  check(global.gdjs.abeja.estado.juego.guardado.oro > oro0, "da los premios");
  tocarEn(360, 600);
  check(E().fase === "premios" && actual.objetos.TxtJIResCant.filter((o) => !o.oculto).length >= 6 && global.gdjs.abeja.estado.ji.res.items.length > 0, "los premios aparecen uno tras otro; tocar los muestra todos de una");
  tocarEn(360, 600);
  check(E().fase === "entrada" && txt("TxtJIRecNivel").startsWith("Nv.") && txt("TxtJIRecord").includes("Daño más alto"), "se cierra y queda el récord");
  tocarEn(200, 980);
  check(E().fase === "premios" && E().res.superar && X().intentos === 0, "Superar da los premios del récord sin pelear");
  tocarEn(360, 600); tocarEn(360, 600); tocarEn(500, 980);
  check(E().fase === "entrada" && E().aviso.includes("intentos"), "sin intentos, Desafío avisa");
  tocarEn(600, 1246); frame();
  check(actual.nombre === "Tienda", "desde acá se va a la Tienda");
  tocarEn(480, 1246); frame(); tocarEn(143, 658); frame();
  check(actual.nombre === "JefeInfinito", "desde la Tienda se vuelve al jefe por el Pueblo");
  tocarEn(360, 1158); frame();
  check(actual.nombre === "Juego", "la X vuelve a la pelea");
}
tocar("BtnReiniciar"); frame();
  const jm = gdjs.abeja.ui.estado().juego, g = jm.guardado;
  check(txt("TxtMision") === "Derrotar enemigos x5" && txt("TxtMisionProgreso") === "(0/5)" && txt("TxtMisionPremio") === "60" && !oculto("TxtMision"), "cartel de misión: Derrotar enemigos x5 (0/5) → 60");
  g.contadores.enemigos = (g.contadores.enemigos || 0) + 5; frame();
  check(txt("TxtMisionProgreso") === "(5/5)", "misión cumplida: dice (5/5), sin ¡Cobrar!");
  const dia = g.diamantes; tocarEn(100, 1150);
  check(g.diamantes === dia + 60 && g.mision === 1 && txt("TxtMision") === "Abrir colmena x1", "tocar el cartel cobra 60 diamantes y pasa a Abrir colmena x1");
  g.mision = gdjs.abeja.BALANCE.misiones.length; g.misionRepetida = null; frame();
  check(!oculto("TxtMision") && txt("TxtMision") === "La abeja llega al Nv." + (g.nivel + 1) && txt("TxtMisionPremio") === "10", "pasada la 30 sigue con misiones repetidas: " + txt("TxtMision"));
}
{ // Evento de apertura: botón a la derecha de la pelea, ventana con la lista y "Reclamar"
  tocar("BtnReiniciar"); frame();
  const je = gdjs.abeja.ui.estado().juego, g = je.guardado, est = gdjs.abeja.ui.estado();
  check(!oculto("TxtEvtBoton") && txt("TxtEvtBoton") === "Evento", "el botón del evento aparece al lado de la pelea");
  tocarEn(670, 280);
  check(est.verEvento && !oculto("TxtEvtTitulo") && txt("TxtEvtFila") === "Superar Normal 2-5" && txt("TxtEvtEstado") === "No completado" && txt("TxtEvtCant") === "30", "tocarlo abre la ventana: Superar Normal 2-5 → 30, No completado");
  const nFilas = actual.objetos.TxtEvtFila.filter((o) => !o.oculto).length;
  check(nFilas === 5 && oculto("TxtEvtBoton"), "se ven 5 filas enteras y el botón se esconde (" + nFilas + ")");
  g.etapaMaxima = 25; frame();
  check(txt("TxtEvtEstado") === "Reclamar" && txt("TxtEvtEstado", 1) === "Reclamar" && txt("TxtEvtEstado", 2) === "No completado", "con Normal 3-5 vencida: 2 para reclamar arriba");
  const tic = g.tickets.habilidades; tocarEn(560, 440 + 52);
  check(g.tickets.habilidades === tic + 30 && je.estadoEvento(0) === "cobrado" && txt("TxtEvtFila") === "Superar Normal 3-5", "Reclamar da 30 tickets de habilidad y la fila cobrada baja al final");
  presionado = true; cursor = [300, 900]; frame(); cursor = [300, 600]; frame(); presionado = false; soltado = true; frame();
  check(est.evtScroll > 0 && est.verEvento, "la lista se arrastra con el dedo y no se cierra");
  tocarEn(360, 1110);
  check(!est.verEvento && !oculto("TxtEvtBoton"), "la X cierra la ventana");
  g.eventoInicio = Date.now() - 15 * 86400000; frame();
  check(oculto("TxtEvtBoton"), "pasados los 14 días el botón desaparece");
}
{ // Cámara de Mazmorras: ícono entre Compañeros y Clase, tarjetas con jefe, llaves y "Próximamente"
  console.log("Cámara de Mazmorras:");
  const est = gdjs.abeja.ui.estado(), LISTA_X2 = 696;
  check(actual.nombre === "Juego", "arranca en la pelea");
  tocarEn(240, 1246); frame();
  check(actual.nombre === "Mazmorras" && txt("TxtMazTitulo") === "Cámara de Mazmorras", "el ícono entre Compañeros y Clase abre la Cámara de Mazmorras");
  const visibles = () => actual.objetos.TxtMazNombre.filter((o) => !o.oculto);
  check(visibles().length === 2 && txt("TxtMazNombre") === "Caza del Oso Mielero" && txt("TxtMazNombre", 1) === "Tesoro de las Termitas" && txt("TxtMazLlaves") === "3/3" && txt("TxtMazBoton") === "Acceso" && txt("TxtMazBoton", 1) === "Acceso", "2 mazmorras: nombre, llaves 3/3 y Acceso en las dos");
  check(!actual.objetos.SprMazArte1[0].oculto && !actual.objetos.SprMazArte2[0].oculto && actual.objetos.SprMazJefe.filter((o) => !o.oculto).length === 0, "las 2 mazmorras muestran su cartel (dibujos de Agustin)");
  tocarEn(LISTA_X2 - 60, 244 + 45);
  check(!oculto("TxtNotTitulo") && txt("TxtNotTexto").includes("Oso Mielero") && txt("TxtNotTexto").includes("es 150"), "la (i) abre la Notificación: " + txt("TxtNotTexto").split("\n")[0]);
  tocarEn(360, 785);
  check(oculto("TxtNotTitulo") && est.mazInfo === null, "Aceptar la cierra");
  check(/^\d\d:\d\d:\d\d$/.test(txt("TxtMazReloj")), "reloj hasta que se reponen las llaves: " + txt("TxtMazReloj"));
  { // Tesoro de las Termitas: ventana con los 3 premios de LoM, 5 jefes en 1:20, los jefes pegan, ganar da diamantes y tickets
    const jo = gdjs.abeja.estado.juego, M = jo.mazmorra("termitas"), es = gdjs.abeja.estado;
    const p1 = jo.termPremio(1), p50 = jo.termPremio(50), p100 = jo.termPremio(100), p108 = jo.termPremio(108);
    check(p1.diamantes === 40 && p1.ticketsHabilidad === 3 && p50.diamantes === 138 && p50.ticketsCompanero === 15 && p100.diamantes === 240 && p100.ticketsHabilidad === 28 && p108.diamantes === 272 && p108.ticketsCompanero === 30,
      "premios iguales a los del video de LoM (1: 40/3/3, 50: 138/15/15, 100: 240/28/28, 108: 272/30/30)");
    check(jo.termVida(1, 4) > jo.termVida(1, 0) && jo.termVida(60, 0) > jo.termVida(1, 0) && jo.termGolpe(1, 4) > jo.termGolpe(1, 0), "cada jefe tiene más vida y pega más fuerte que el anterior, y suben con la dificultad");
    tocarEn(570, 244 + 236 + 158); frame();
    check(es.mazDif && es.mazDif.id === "termitas" && !oculto("SprMDVentana") && txt("TxtMDTitulo") === "Tesoro de las Termitas" && txt("TxtMDNum") === "1",
      "Acceso abre la ventana de dificultad del Tesoro");
    check(actual.objetos.TxtMDFila.filter((o) => !o.oculto).length === 3 && txt("TxtMDCant") === "40" && actual.objetos.SprMDIcono.filter((o) => !o.oculto).length === 3,
      "3 filas de premios con su ícono: " + actual.objetos.TxtMDCant.map((o) => o.texto).join(" / "));
    tocarEn(455, 917); frame();
    check(actual.nombre === "TesoroTermitas" && es.tesoro.fase === "vs" && es.tesoro.jefe === 0, "Acceso va a la pelea contra 5 jefes");
    const E = es.tesoro;
    for (let k = 0; k < 280; k++) frame();
    check(E.fase === "pelea" && !actual.objetos.SprTTJefe[0].oculto && txt("TxtTTContador") === "1 / 5" && /^01:\d\d$/.test(txt("TxtTTReloj")), "pelea: jefe 1/5 y reloj " + txt("TxtTTReloj"));
    check(E.vida < E.vidaMax && E.abeja < E.abejaMax, "la abeja le pega al jefe y el jefe le pega a la abeja (vida abeja " + Math.round(E.abeja) + "/" + Math.round(E.abejaMax) + ")");
    { // habilidades y compañeros equipados también pelean en la mazmorra (pedido de Agustin)
      const gg = jo.guardado, h0 = gg.equipados.habilidades.slice(), c0 = gg.equipados.companeros.slice(), em = gg.etapaMaxima, au = gg.autoHabilidades;
      gg.equipados.habilidades = h0.map((x, i) => (i === 0 ? 0 : -1)); gg.equipados.companeros = c0.map((x, i) => (i === 0 ? 0 : -1)); gg.etapaMaxima = Math.max(em, 10); gg.autoHabilidades = true;
      E.extras = null; const vMax = E.vidaMax;
      for (let k = 0; k < 900 && !(E.extras && E.extras.lanzadas && E.extras.golpesComp); k++) { E.vida = vMax; E.abeja = E.abejaMax; frame(); }
      const vis = (n) => actual.objetos[n].filter((o) => !o.oculto).length;
      check(vis("SprPXAuto") === 1 && vis("SprPXHab") === 1 && vis("SprPXComp") === 1 && E.extras.lanzadas > 0 && E.extras.golpesComp > 0,
        "en la mazmorra se ven el AUTO, la habilidad y el compañero equipados, y pegan solos (" + (E.extras.lanzadas || 0) + " habilidades, " + (E.extras.golpesComp || 0) + " golpes de compañero)");
      { // al entrar las esperas arrancan de cero, y siguen cargando mientras la abeja camina hacia el próximo jefe
        E.extras = null; frame();
        const c0 = E.extras.hab[0]; E.entra = 0; E.vida = E.vidaMax; for (let k = 0; k < 30; k++) frame();
        check(c0 < 0.1 && E.entra < 1.2 && E.extras.hab[0] > c0 + 0.3, "habilidades: al entrar la espera arranca de cero y sigue cargando mientras camina (" + E.extras.hab[0].toFixed(2) + " s)");
        for (let k = 0; k < 60; k++) { E.vida = E.vidaMax; E.abeja = E.abejaMax; frame(); } // que el jefe termine de llegar
      }
      gg.autoHabilidades = false; const n0 = E.extras.lanzadas || 0; E.extras.hab[0] = 999;
      tocarEn(52 + 102 * 2, 728 + 40); frame();
      check(E.extras.lanzadas === n0 + 1, "con AUTO apagado la habilidad se usa tocándola");
      tocarEn(52, 728 + 40); frame();
      check(gg.autoHabilidades === true, "el botón AUTO de la fila prende y apaga el AUTO");
      gg.equipados.habilidades = h0; gg.equipados.companeros = c0; gg.etapaMaxima = em; gg.autoHabilidades = au; E.extras = null;
    }
    check(jo.termJefe(1, 0) === "soldado" && jo.termJefe(1, 3) === "soldado" && jo.termJefe(1, 4) === "rey", "los jefes 1 a 4 son el Soldado Termita y el 5.º el Rey Termita");
    check(/(j\d\d|jsol)_(caminar|golpe)_\d\.png$/.test(actual.objetos.SprTTJefe[0].__cuadro || "") || actual.objetos.SprTTJefe[0].anim === "soldado", "el Soldado Termita (o un jefe de zona mientras falte su dibujo): " + (actual.objetos.SprTTJefe[0].__cuadro || actual.objetos.SprTTJefe[0].anim));
    E.vida = 0; for (let k = 0; k < 60; k++) frame();
    check(E.jefe === 1 && txt("TxtTTContador") === "2 / 5" && E.vidaMax === jo.termVida(1, 1), "al caer el jefe entra el siguiente (2/5)");
    E.jefe = 3; E.vida = 0; for (let k = 0; k < 60; k++) frame();
    check(E.jefe === 4 && txt("TxtTTContador") === "5 / 5" && (/jrey_/.test(actual.objetos.SprTTJefe[0].__cuadro || "") || actual.objetos.SprTTJefe[0].anim === "rey"), "el 5.º es el Rey Termita (su dibujo)");
    E.abeja = 0; frame();
    check(E.fase === "derrota" && M.llaves === 3 && txt("TxtTTResTitulo") === "Derrota", "si la abeja cae: Derrota y no se gasta la llave");
    tocarEn(360, 600); frame();
    check(actual.nombre === "Mazmorras" && es.mazDif && es.mazDif.id === "termitas", "al cerrar vuelve a la Cámara con la ventana abierta");
    tocarEn(455, 917); frame();
    const E2 = es.tesoro, dia = jo.guardado.diamantes, th = jo.guardado.tickets.habilidades;
    for (let k = 0; k < 100; k++) frame();
    E2.abeja = E2.abejaMax = 1e12;
    for (let n = 0; n < 5; n++) { E2.vida = 0; for (let k = 0; k < 60 && actual.nombre === "TesoroTermitas"; k++) frame(); }
    frame();
    check(actual.nombre === "Mazmorras" && M.llaves === 2 && M.mejor === 1 && jo.guardado.diamantes === dia + 40 && jo.guardado.tickets.habilidades === th + 3 && txt("TxtMazResTitulo") === "Enhorabuena por conseguir"
      && actual.objetos.TxtMazResCant.map((o) => o.texto).join(",") === "40,3,3", "vencer a los 5 gasta 1 llave y da 40 diamantes y 3 + 3 tickets, con el cartel de premio en la Cámara");
    tocarEn(360, 600); frame();
    tocarEn(266, 917); frame();
    check(es.mazPremio && M.llaves === 1, "Superar da los premios de la más alta vencida sin pelear (llaves " + M.llaves + ")");
    tocarEn(360, 600); frame();
    tocarEn(360, 1052); frame();
    check(!es.mazDif, "la X cierra la ventana");
  }
  tocarEn(600, 1246); frame();
  check(actual.nombre === "Tienda", "desde la Cámara se va a la Tienda");
  tocarEn(240, 1246); frame();
  check(actual.nombre === "Mazmorras", "desde la Tienda se vuelve a la Cámara");
  { // Caza del Oso Mielero: ventana de dificultad (en la Cámara), pelea de 30 s, ganar (gasta llave, da colmenas) o perder (no gasta)
    const jo = gdjs.abeja.estado.juego, M = jo.mazmorra("oso"), es = gdjs.abeja.estado;
    tocarEn(570, 244 + 158); frame();
    check(actual.nombre === "Mazmorras" && es.mazDif && !oculto("SprMDVentana") && txt("TxtMDSel") === "Seleccionar Dificultad" && txt("TxtMDNum") === "1" && txt("TxtMDLlaves") === "3/3",
      "Acceso abre la ventana Seleccionar Dificultad encima de la Cámara (dificultad " + txt("TxtMDNum") + ", llaves " + txt("TxtMDLlaves") + ")");
    check(jo.osoVida(2) > jo.osoVida(1) && jo.osoVida(100) > jo.osoVida(50) && jo.osoPremio(116).colmenas > jo.osoPremio(1).colmenas, "a más dificultad, más vida del oso y más colmenas");
    tocarEn(476, 576); frame();
    check(txt("TxtMDNum") === "1" && es.mazDif.aviso.includes("vencé"), "no se puede subir sin vencer la anterior: " + es.mazDif.aviso);
    tocarEn(455, 917); frame();
    check(actual.nombre === "CazaOso", "Acceso de la ventana va a la pelea");
    const E = es.cazaOso;
    check(E.fase === "vs" && E.vidaMax === jo.osoVida(1), "VS y el oso con la vida de la dificultad 1");
    for (let k = 0; k < 140; k++) frame();
    check(E.fase === "pelea" && !actual.objetos.SprCOOso[0].oculto && txt("TxtCOPeleaTitulo") === "Caza del Oso Mielero 1" && E.vida < E.vidaMax,
      "pelea: el oso corre, la abeja le pega (vida " + Math.round(E.vida) + "/" + E.vidaMax + ")");
    check(E.colmenitas.length > 0 && actual.objetos.SprCOColmena.some((o) => !o.oculto), "con cada golpe se le caen colmenitas (" + E.colmenitas.length + ")");
    check(actual.objetos.SprCOOso[0].__cuadro && /joso_(caminar|golpe)_\d\.png$/.test(actual.objetos.SprCOOso[0].__cuadro), "el oso se anima por cuadros: " + actual.objetos.SprCOOso[0].__cuadro);
    E.t = 31; frame();
    check(E.fase === "derrota" && M.llaves === 3 && txt("TxtCOResTitulo") === "Derrota", "si se acaba el tiempo: Derrota y no se gasta la llave");
    tocarEn(360, 600); frame();
    check(actual.nombre === "Mazmorras" && es.mazDif && !oculto("SprMDVentana"), "al cerrar vuelve a la Cámara con la ventana de dificultad abierta");
    tocarEn(455, 917); frame(); for (let k = 0; k < 100; k++) frame();
    const E2 = es.cazaOso, taps = jo.guardado.taps; E2.vida = 1; for (let k = 0; k < 60; k++) frame();
    frame();
    check(actual.nombre === "Mazmorras" && es.mazPremio && M.llaves === 2 && M.mejor === 1 && jo.guardado.taps >= taps + jo.osoPremio(1).colmenas && txt("TxtMazResTitulo") === "Enhorabuena por conseguir" && txt("TxtMazResCant") === String(jo.osoPremio(1).colmenas),
      "vencerlo gasta 1 llave, da " + jo.osoPremio(1).colmenas + " colmenas y el cartel de premio sale en la Cámara (llaves " + M.llaves + ")");
    check(oculto("SprMDVentana"), "con el cartel de premio, la ventana de dificultad se esconde");
    tocarEn(360, 600); frame();
    check(!es.mazPremio && actual.nombre === "Mazmorras" && txt("TxtMDNum") === "2", "tocar cierra el cartel y queda la dificultad siguiente (" + txt("TxtMDNum") + ")");
    tocarEn(266, 917); frame();
    check(actual.nombre === "Mazmorras" && es.mazPremio && M.llaves === 1, "Superar da los premios de la más alta vencida sin pelear, con el mismo cartel (llaves " + M.llaves + ")");
    tocarEn(360, 600); frame();
    tocarEn(360, 1052); frame();
    check(actual.nombre === "Mazmorras" && !es.mazDif && actual.objetos.TxtMazLlaves.some((o) => !o.oculto && o.texto === "1/3"), "la X cierra la ventana; la Cámara muestra las llaves que quedan (1/3)");
  }
  tocarEn(240, 1246); frame();
  check(actual.nombre === "Juego", "tocar de nuevo la Cámara vuelve a la pelea");
}
{ // Pueblo: ícono entre Clase y Tienda, lugares con su cartel y "Próximamente"
  console.log("Pueblo:");
  check(actual.nombre === "Juego", "arranca en la pelea");
  const gp = gdjs.abeja.estado.juego.guardado, etapaAntesPueblo = gp.etapaMaxima;
  gp.etapaMaxima = 34; tocarEn(480, 1246); frame();
  check(actual.nombre === "Juego" && txt("TxtBloqueo") === "Se abre al superar Normal 4-5", "antes de Normal 4-5 el Pueblo está cerrado: " + txt("TxtBloqueo"));
  gp.etapaMaxima = Math.max(etapaAntesPueblo, 40); // Pueblo, Mina y Tecnología en 4-5; Escarabajo Infinito en 4-10 (Agustin 19-dic)
  tocarEn(480, 1246); frame();
  check(actual.nombre === "Pueblo", "el ícono entre Clase y Tienda abre el Pueblo");
  const visibles = actual.objetos.TxtPueZona.filter((o) => !o.oculto);
  check(visibles.length === 5 && visibles.some((o) => o.texto === "Escarabajo Infinito") && visibles.some((o) => o.texto === "Mina de las Termitas") && visibles.some((o) => o.texto.startsWith("Centro de Tecnología")) && actual.objetos.TxtPuePronto.filter((o) => !o.oculto).every((o) => o.texto === "Próximamente"), "solo los 5 lugares con dibujo (con el Escarabajo Infinito), cada uno con su cartel");
  check(/^\d/.test(txt("TxtPueOro")) && /^\d/.test(txt("TxtPueDiam")), "arriba el oro y los diamantes: " + txt("TxtPueOro") + " / " + txt("TxtPueDiam"));
  check(!actual.objetos.TxtPueZona.some((o) => !o.oculto && o.texto === "Teatro de las Flores"), "el Teatro (sin dibujo) no aparece");
  tocarEn(360, 358); frame();
  check(oculto("TxtPueAviso") || !txt("TxtPueAviso"), "tocar donde iría el Teatro no hace nada");
  tocarEn(468, 1052);
  check(!oculto("TxtPueAviso") && txt("TxtPueAviso").includes("Muy pronto") && txt("TxtPueAviso").includes("Estatua"), "tocar un lugar cerrado avisa: " + txt("TxtPueAviso"));
  check(actual.objetos.TxtPuePronto.filter((o) => !o.oculto).length === 2, "la mina y el centro de tecnología están abiertos (sin Próximamente)");
  { // Mina de las Termitas (modo de Agustin: 2 cuevas al azar)
    const jm = global.gdjs.abeja.estado.juego, mm = jm.mina();
    tocarEn(152, 462); frame();
    check(actual.nombre === "Mina" && txt("TxtMinaTitulo") === "Mina de las Termitas" && /^\d+\/\d+$/.test(txt("TxtMinaPicos")) && txt("TxtMinaVida") === "100 %", "el cartel de la mina abre la Mina: picos " + txt("TxtMinaPicos") + ", vida " + txt("TxtMinaVida"));
    check(actual.objetos.TxtMinaCueva.every((o) => !o.oculto && o.texto === "?") && txt("TxtMinaMsg") === "Elegí una cueva", "2 cuevas tapadas con ?");
    check(actual.objetos.TxtMinaLista.map((o) => o.texto.split("   ")[0]).join(",") === "Soldado Termita,Mena de ámbar,Rey Termita,Oso Mielero", "abajo la lista de lo que puede salir");
    // la mena: se pica sola y da ámbar
    mm.cuevas = ["mena", "soldado"]; const pq = mm.picos, a0 = mm.ambar;
    tocarEn(190, 430);
    check(mm.elegida === 0, "tocar la cueva de la izquierda la elige");
    for (let k = 0; k < 400 && gdjs.abeja.estado.minaE.fase === "aparece"; k++) frame();
    check(gdjs.abeja.estado.minaE.fase === "decidir" && actual.objetos.TxtMinaBoton.map((o) => o.texto).join(",") === "Picar,Huir", "la mena también pregunta: Picar o Huir");
    tocarEn(200, 1105); frame();
    for (let k = 0; k < 120; k++) frame();
    check(gdjs.abeja.estado.minaE.fase === "accion" && !gdjs.abeja.estado.minaE.golpesAbeja, "la mena no se pica sola: espera que la toques (" + txt("TxtMinaMsg") + ")");
    tocarEn(540, 600); for (let k = 0; k < 60; k++) frame();
    check(gdjs.abeja.estado.minaE.golpesAbeja === 1 && gdjs.abeja.estado.minaE.fase === "accion", "1 toque: 1 golpe, la mena sigue entera a medias");
    tocarEn(540, 600);
    for (let k = 0; k < 900 && !(gdjs.abeja.estado.minaE.fase === "premio"); k++) frame();
    check(gdjs.abeja.estado.minaE.fase === "premio" && mm.picos === pq - 2 && mm.ambar > a0 && txt("TxtMinaResTexto").includes("Soldado Termita"), "la mena se pica: +" + (mm.ambar - a0) + " ámbar, gasta 2 picos y dice qué había en la otra cueva");
    for (let k = 0; k < 60; k++) frame(); tocarEn(360, 640); frame();
    check(gdjs.abeja.estado.minaE.fase === "elegir" && mm.elegida === -1, "tocar cierra el cartel y salen 2 cuevas nuevas");
    // la dinamita: se arrastra desde su ícono hasta la mena y la rompe de un golpe, sin gastar picos
    mm.cuevas = ["mena", "soldado"]; mm.dinamitas = 3; const pqD = mm.picos; tocarEn(190, 430);
    for (let k = 0; k < 400 && gdjs.abeja.estado.minaE.fase === "aparece"; k++) frame();
    check(!oculto("SprMinaDinamita") && txt("TxtMinaDinamitas") === "x3", "abajo de la abeja está la dinamita (x3)");
    cursor = [335, 770]; presionado = true; frame(); cursor = [450, 650]; frame();
    const sdD = actual.objetos.SprMinaDinamita[0];
    check(Math.abs(sdD.x + 200 * sdD.sx - 450) < 2, "la dinamita sigue al dedo");
    cursor = [540, 600]; frame(); presionado = false; soltado = true; frame();
    check(gdjs.abeja.estado.minaE.fase === "accion" && gdjs.abeja.estado.minaE.dinamita, "soltada sobre la mena: explota");
    for (let k = 0; k < 400 && gdjs.abeja.estado.minaE.fase !== "premio"; k++) frame();
    check(gdjs.abeja.estado.minaE.fase === "premio" && mm.picos === pqD && mm.dinamitas === 2 && txt("TxtMinaResTexto").includes("dinamita"), "la mena se rompe de un golpe, no gasta picos y queda x2");
    for (let k = 0; k < 60; k++) frame(); tocarEn(360, 640); frame();
    // el soldado: primero Pelear o Huir
    mm.cuevas = ["mena", "soldado"]; tocarEn(530, 430);
    frame(); const cueva = actual.objetos.SprMinaCueva[1];
    check(cueva && !cueva.oculto && cueva.anim === "v", "la cueva elegida se abre con los cuadros del video (" + (cueva && cueva.anim) + ")");
    for (let k = 0; k < 60 || gdjs.abeja.estado.minaE.fase === "aparece"; k++) frame();
    check(gdjs.abeja.estado.minaE.fase === "decidir" && !oculto("TxtMinaDecidir") && actual.objetos.TxtMinaBoton.map((o) => o.texto).join(",") === "Pelear,Huir", "antes de pelear: Pelear o Huir");
    check(oculto("SprMinaDinamita") && !oculto("SprMinaDinamitaArriba") && txt("TxtMinaDinamitasArriba") === "x2", "con el soldado la dinamita de abajo no está; arriba sigue el contador (" + txt("TxtMinaDinamitasArriba") + ")");
    const vida0 = mm.vida; tocarEn(520, 1105); frame();
    check(gdjs.abeja.estado.minaE.fase === "elegir" && mm.vida === vida0 && mm.elegida === -1 && txt("TxtMinaAviso").startsWith("Huiste"), "Huir no quita vida: " + txt("TxtMinaAviso"));
    check(txt("TxtMinaCapa").startsWith("Capa " + mm.capa), "arriba se ve la capa: " + txt("TxtMinaCapa").replace("\n", " "));
    mm.cuevas = ["soldado", "mena"]; tocarEn(190, 430); for (let k = 0; k < 60 || gdjs.abeja.estado.minaE.fase === "aparece"; k++) frame();
    const o0 = jm.guardado.oro; tocarEn(200, 1105);
    let cuadrosPelea = 0;
    for (let k = 0; k < 1500 && gdjs.abeja.estado.minaE.fase !== "premio"; k++) { frame(); cuadrosPelea++; }
    check(gdjs.abeja.estado.minaE.golpesAbeja <= 2 && cuadrosPelea < 60 * 4, "la pelea dura 2 golpes de la abeja (" + (cuadrosPelea / 60).toFixed(1) + " s)");
    check(gdjs.abeja.estado.minaE.fase === "premio" && Math.abs(mm.vida - (vida0 - 0.25)) < 1e-9 && jm.guardado.oro > o0, "Pelear: se le gana al Soldado Termita, da oro y quita un cuarto de la vida");
    for (let k = 0; k < 60; k++) frame(); tocarEn(360, 640); frame();
    check(txt("TxtMinaVida") === Math.round(mm.vida * 100) + " %", "la vida de arriba baja: " + txt("TxtMinaVida"));
    mm.cuevas = ["oso", "mena"]; tocarEn(190, 430); for (let k = 0; k < 60 || gdjs.abeja.estado.minaE.fase === "aparece"; k++) frame();
    check(gdjs.abeja.estado.minaE.fase === "jackpot" && !oculto("SprMinaJackpotCartel") && actual.objetos.SprMinaJackpotCartel[0].anim === "cartel" && oculto("TxtMinaBoton"), "el Oso Mielero: cartel ¡JACKPOT! (dibujo de Agustin) sin Pelear o Huir");
    for (let k = 0; k < 20; k++) frame();
    check(!oculto("SprMinaJackpotRayos") && actual.objetos.SprMinaJackpotPremio.some((o) => !o.oculto && /^jp_/.test(o.anim)), "detrás giran los rayos y saltan monedas, ámbar y colmenitas");
    for (let k = 0; k < 2000 && gdjs.abeja.estado.minaE.fase !== "premio"; k++) frame();
    check(gdjs.abeja.estado.minaE.fase === "premio" && txt("TxtMinaResTexto").includes("Jackpot"), "y se lo persigue directo hasta atraparlo");
    for (let k = 0; k < 60; k++) frame(); tocarEn(360, 640); frame();
    mm.vida = 0; frame();
    check(txt("TxtMinaMsg").includes("Vuelve 25 % de vida en") && actual.objetos.TxtMinaCueva.every((o) => o.oculto), "sin vida: espera la recarga (" + txt("TxtMinaMsg").replace("\n", " ") + ")");
    mm.ambar = 100000; mm.vida = 1;
    tocarEn(668, 52); frame();
    check(actual.nombre === "Pueblo", "la X vuelve al Pueblo");
  }
  { // Centro de Tecnología de la Reina Abeja
    const jm = global.gdjs.abeja.estado.juego, T = jm.TECNOLOGIA;
    tocarEn(571, 460); frame();
    const vis = () => actual.objetos.TxtTecNivel.filter((o) => !o.oculto);
    check(actual.nombre === "Tecnologia" && vis().length >= 7 && vis().length < T.length, "el cartel del centro abre el árbol (se ven " + vis().length + " de " + T.length + " mejoras)");
    const t1 = T[0], vel = jm.stats.velocidad;
    check(txt("TxtTecDetNombre").startsWith(t1.nombre) && txt("TxtTecDetEfecto").includes("15 %") && txt("TxtTecBoton").includes("ámbar"), "ficha de la primera mejora (" + txt("TxtTecDetEfecto").split("\n")[0] + ") y botón con el precio");
    tocarEn(360, 1205);
    check(jm.investigando() === t1 && txt("TxtTecBoton").startsWith("Terminar ya") && txt("TxtTecDetNombre").includes("Tiempo"), "Mejorar paga y empieza a investigar: " + txt("TxtTecDetNombre"));
    jm.guardado.diamantes = 1000; tocarEn(360, 1205);
    check(jm.nivelTec(t1) === 1 && jm.stats.velocidad > vel && vis().some((o) => o.texto === "1/1") && actual.objetos.TxtTecMax.some((o) => !o.oculto), "Terminar ya con diamantes: 1/1 y MAX");
    tocarEn(140, 310 + 80 + 2 * 150);
    check(global.gdjs.abeja.estado.tecElegida === 5 && txt("TxtTecBoton") === "Bloqueada", "la de más abajo está bloqueada hasta completar la de arriba");
    presionado = true; cursor = [360, 900]; frame(); cursor = [360, 500]; frame(); presionado = false; soltado = true; frame();
    check(global.gdjs.abeja.estado.tecScroll > 300 && global.gdjs.abeja.estado.tecElegida === 5, "arrastrando con el dedo baja el árbol (sin tocar nada)");
    tocarEn(650, 1207); frame();
    check(actual.nombre === "Pueblo", "la puerta roja vuelve al Pueblo");
  }
  tocarEn(360, 1246); frame();
  check(actual.nombre === "Clase", "desde el Pueblo se va a Clase");
  tocar("BtnCerrarClase"); frame();
  check(actual.nombre === "Juego", "Clase se cierra y vuelve a la pelea");
  for (const [desde, x] of [["Tienda", 600], ["Mazmorras", 240], ["Companeros", 120]]) {
    tocarEn(x, 1246); frame();
    check(actual.nombre === desde, "se abre " + desde);
    tocarEn(480, 1246); frame();
    check(actual.nombre === "Pueblo", "desde " + desde + " se va al Pueblo");
    tocarEn(480, 1246); frame();
  }
  check(actual.nombre === "Juego", "tocar de nuevo el Pueblo vuelve a la pelea");
}
tocar("BtnReiniciar"); frame();
check(txt("TxtEtapa").startsWith("Normal 1-1") && txt("TxtNombre") === "Abeja", "Reset empieza de cero");

console.log("Solo la skin en uso queda cargada:");
{
  const usados = [];
  proyecto.layouts.forEach((l) => l.objects.forEach((ob) => (ob.animations || []).forEach((a) => a.directions.forEach((d) => d.sprites.forEach((sp) => usados.push(sp.image))))));
  check(!usados.some((i) => i.indexOf("animacion/video/") >= 0), "ningún Sprite trae los cuadros de las skins (así GDevelop no los carga todos al empezar)");
  check(!usados.some((i) => i.indexOf("animacion/bichos/") >= 0), "ningún Sprite trae los cuadros de bichos y jefes");
  const TB = gdjs.abeja.CUADROS_BICHOS || {}, bichos = Object.keys(TB).filter((k) => k !== "cueva" && k !== "pico" && k !== "explosion"); // cueva y pico: los de la mina
  check(TB.pico && TB.pico.golpe === 6, "el pico tiene sus 6 cuadros para picar la mena");
  check(TB.cueva && TB.cueva.abre >= 30, "la cueva de la mina tiene sus cuadros para abrirse (" + (TB.cueva && TB.cueva.abre) + ")");
  check(bichos.length === 33 && bichos.every((k) => TB[k].golpe === 8 && TB[k].caminar === 8), "tabla de cuadros de los " + bichos.length + " bichos y jefes (caminar y golpe)");
  const T = gdjs.abeja.CUADROS_SKINS || {}, skins = Object.keys(T);
  check(skins.length >= 41 && skins.every((k) => T[k].quieto > 0 && T[k].golpe === 8 && T[k].caminar === 8), "tabla de cuadros de las " + skins.length + " skins");
}
(async () => {
  { // sonido: los archivos existen y la pelea suena (tiro, golpe, bicho que muere)
    // si todavía no hay archivos de sonido, se prueba con una tabla de mentira (el código igual tiene que tocarlos)
    const reales = Object.assign({}, gdjs.abeja.SONIDOS || {});
    gdjs.abeja.SONIDOS = Object.assign({ disparo: "sonido/disparo.mp3", golpe: "sonido/golpe.mp3", bicho_muere: "sonido/bicho_muere.mp3" }, reales);
    const S = gdjs.abeja.SONIDOS, recursos = new Set(proyecto.resources.resources.filter((r) => r.kind === "audio").map((r) => r.name));
    const deVerdad = proyecto.resources.resources.filter((r) => r.kind === "audio").length > 0;
    check(!deVerdad || Object.values(reales).every((f) => recursos.has(f) && fs.existsSync(path.join(__dirname, "../gdevelop", f))), "sonidos: cada uno es recurso de audio y su archivo existe (" + Object.keys(reales).length + ")");
    actual = cargarEscena("Juego"); sonaron.length = 0;
    for (let i = 0; i < 60 * 20; i++) frame();
    const oido = (n) => sonaron.indexOf(S[n]) >= 0;
    check(oido("disparo") && !oido("golpe") && !oido("bicho_muere"), "sonidos: en la pelea suena el tiro de la abeja y los bichos no suenan");
    gdjs.abeja.ui.cambiarSonido(actual.rs, "efectos", false); sonaron.length = 0;
    for (let i = 0; i < 60 * 5; i++) frame();
    check(sonaron.length === 0, "sonidos: apagados no suena nada");
    gdjs.abeja.ui.cambiarSonido(actual.rs, "efectos", true);
    // música: las peleas de mazmorra usan la del jefe; una pantalla sin música corta la que venía sonando
    const U = gdjs.abeja.ui, SM = Object.assign({}, gdjs.abeja.SONIDOS);
    gdjs.abeja.SONIDOS = { musica_jefe: "sonido/musica_jefe.mp3" }; U._musica = null; musicas.length = 0;
    let paro = 0; const parar = gdjs.evtTools.sound.stopMusicOnChannel; gdjs.evtTools.sound.stopMusicOnChannel = () => { paro++; };
    U.musicaDeEscena({ getName: () => "CazaOso" }); U.musicaDeEscena({ getName: () => "CazaOso" });
    const sonoJefe = musicas.length === 1 && musicas[0] === "sonido/musica_jefe.mp3";
    U.musicaDeEscena({ getName: () => "Tienda" });
    check(sonoJefe && paro === 1 && U._musica === null, "música: la del jefe suena en la mazmorra (una vez) y se corta en una pantalla sin música");
    gdjs.abeja.SONIDOS = { musica_jefe: "sonido/musica_jefe.mp3", musica_pelea: "sonido/musica_pelea.mp3" }; musicas.length = 0;
    U.musicaDeEscena({ getName: () => "Tienda" });
    check(musicas[0] === "sonido/musica_pelea.mp3", "música: una pantalla sin su música usa la base");
    gdjs.evtTools.sound.stopMusicOnChannel = parar; gdjs.abeja.SONIDOS = SM;
  }
  // cargador de dibujos de mentira: anota qué está cargado
  const cargados = new Set(), U = gdjs.abeja.ui;
  const im = { loadResource: (n) => { cargados.add(n); return Promise.resolve(); }, unloadResource: (r) => cargados.delete(r.name), getPIXITexture: (n) => ({ n }) };
  const rs = { getGame: () => ({ getImageManager: () => im, getResourceLoader: () => ({ getResource: (n) => ({ name: n }) }) }) };
  delete gdjs.abeja.cargaCuadros;
  const deSkin = (sk) => [...cargados].filter((n) => n.indexOf("/abeja_" + sk + "_") >= 0).length;
  const espera = () => new Promise((r) => setTimeout(r, 0));
  const a1 = U.cuadrosSkin(rs, "mago_luz_100"); await espera();
  const a2 = U.cuadrosSkin(rs, "mago_luz_100");
  check(a1 === null && a2 && deSkin("mago_luz_100") === 46 && cargados.size === 46, "la skin se carga al usarla (" + cargados.size + " cuadros) y mientras carga se ve la skin quieta");
  U.cuadrosSkin(rs, "mago_luz_150"); await espera();
  check(deSkin("mago_luz_100") === 46 && deSkin("mago_luz_150") === 46, "al evolucionar, la skin anterior sigue hasta que la nueva está lista");
  U.cuadrosSkin(rs, "mago_luz_150");
  check(deSkin("mago_luz_100") === 0 && cargados.size === 46, "con la nueva lista, se suelta la anterior: queda cargada solo la skin en uso");
  const spr = { anim: "mago_luz_150", getAnimationName() { return this.anim; }, setAnimationName(n) { this.anim = n; }, getRendererObject() { return this.ro; }, ro: {} };
  U.ponerCuadro(rs, spr, "mago_luz_150", "golpe", 3);
  check(spr.anim === "v" && spr.ro.texture.n === "arte/animacion/video/abeja_mago_luz_150_golpe_3.png", "el cuadro se pone como dibujo del personaje");
  delete gdjs.abeja.cargaCuadros;
  { // bichos: solo los de la zona en uso
    delete gdjs.abeja.cargaBichos; cargados.clear();
    const de = (b) => [...cargados].filter((n) => n.indexOf("/bichos/" + b + "_") >= 0).length;
    const b1 = U.cuadrosBichos(rs, ["m03", "j03"]); await espera();
    const b2 = U.cuadrosBichos(rs, ["m03", "j03"]);
    U.cuadrosBichos(rs, ["m04", "j04"]); await espera(); U.cuadrosBichos(rs, ["m04", "j04"]);
    check(!b1.m03 && b2.m03 && b2.j03 && de("m04") === 16 && de("j04") === 16 && cargados.size === 32, "bichos: se cargan los de la zona (16 cuadros cada uno) y al cambiar de zona se sueltan los anteriores");
    delete gdjs.abeja.cargaBichos;
  }
  if (process.env.BLANCOS) console.log("BLANCOS " + [...(global.__blancos || [])].join(","));
  console.log(fallas ? "\n" + fallas + " chequeos fallaron" : "\nTodo OK");
  process.exit(fallas ? 1 : 0);
})();
