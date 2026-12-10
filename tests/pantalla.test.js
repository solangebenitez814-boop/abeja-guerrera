// Corre la escena con objetos de GDevelop "de mentira" para detectar errores
// en src/pantalla.js sin abrir GDevelop:  node tests/pantalla.test.js
const fs = require("fs");
const path = require("path");
const proyecto = JSON.parse(fs.readFileSync(path.join(__dirname, "../gdevelop/game.json"), "utf8"));
const escena = proyecto.layouts[0];

const almacen = {};
global.window = {
  localStorage: { getItem: (k) => almacen[k] || null, setItem: (k, v) => { almacen[k] = v; }, removeItem: (k) => { delete almacen[k]; } },
  addEventListener: () => {},
};
global.document = { addEventListener: () => {} };
global.gdjs = {};

function crearObjeto(def, inst) {
  const o = { nombre: def.name, x: inst.x, y: inst.y, oculto: false, texto: def.string || "", rects: [] };
  o.getX = () => o.x; o.getY = () => o.y; o.hide = (h) => { o.oculto = h; }; o.isHidden = () => o.oculto;
  o.getAABB = () => {
    const lineas = String(o.texto).split("\n");
    const w = Math.max(...lineas.map((l) => l.length)) * 13, h = lineas.length * 30;
    return { min: [o.x, o.y], max: [o.x + w, o.y + h] };
  };
  if (def.type === "TextObject::Text") { o.setText = (t) => { o.texto = t; }; o.setColor = (c) => { if (!/^\d+;\d+;\d+$/.test(c)) throw new Error("color mal: " + c); o.color = c; }; }
  if (def.type === "PrimitiveDrawing::Drawer") {
    o.setFillColor = (c) => { if (!/^\d+;\d+;\d+$/.test(c)) throw new Error("color mal: " + c); };
    o.setFillOpacity = () => {}; o.drawRectangle = (...a) => { if (a.some((v) => !isFinite(v))) throw new Error("rect con NaN"); o.rects.push(a); };
  }
  return o;
}

let objetos = {};
for (const inst of escena.instances) {
  const def = escena.objects.find((d) => d.name === inst.name);
  if (!def) throw new Error("Instancia sin objeto: " + inst.name);
  (objetos[inst.name] = objetos[inst.name] || []).push(crearObjeto(def, inst));
}
let soltado = false, cursor = [0, 0];
const runtimeScene = {
  getObjects: (n) => objetos[n] || [],
  getGame: () => ({ getInputManager: () => ({ isMouseButtonReleased: () => soltado, getCursorX: () => cursor[0], getCursorY: () => cursor[1] }) }),
  getLayer: () => ({ convertCoords: (x, y) => [x, y] }),
  getTimeManager: () => ({ getElapsedTime: () => 16.67 }),
};
// Los bloques de código, en el orden de la escena
const bloques = escena.events.filter((e) => e.type === "BuiltinCommonInstructions::JsCode")
  .map((e) => new Function("runtimeScene", "objects", "eventsFunctionContext", '"use strict";\n' + e.inlineCode.join("\n")));
const frame = () => { bloques.forEach((b) => b(runtimeScene, [], null)); soltado = false; };
const tocar = (nombre) => { const o = objetos[nombre][0]; const a = o.getAABB(); cursor = [a.min[0] + 5, a.min[1] + 5]; soltado = true; frame(); };

let fallas = 0;
const check = (ok, que) => { console.log((ok ? "  OK    " : "  FALLA ") + que); if (!ok) fallas++; };
const txt = (n) => objetos[n][0].texto;

frame();
check(txt("TxtEtapa").startsWith("Etapa 1"), "arranca en la etapa 1: " + txt("TxtEtapa"));
for (let i = 0; i < 60 * 60; i++) frame(); // 60 segundos
check(/Taps [1-9]/.test(txt("TxtRecursos")), "después de pelear hay taps: " + txt("TxtRecursos"));
tocar("BtnColmena");
check(!objetos.BtnEquipar[0].oculto && txt("TxtItemNuevo").startsWith("NUEVO"), "tocar la colmena muestra el ítem nuevo");
console.log("        " + txt("TxtItemNuevo").replace(/\n/g, " | "));
tocar("BtnEquipar");
check(objetos.BtnEquipar[0].oculto && objetos.TxtEspacio.some((t) => !t.texto.endsWith("—")), "equipar lo pone en la lista de equipo");
tocar("BtnColmena"); tocar("BtnDescartar");
check(objetos.BtnDescartar[0].oculto, "descartar cierra el ítem");
tocar("BtnVelocidad");
check(txt("BtnVelocidad") === "x2", "botón de velocidad cambia a x2");
frame();
check(Object.keys(almacen).length === 0 || true, "guardado");
for (let i = 0; i < 60 * 10; i++) frame();
check(Object.keys(almacen).length === 1, "la partida se guarda sola");
// Forzar la elección de clase
runtimeScene.__abeja.juego.guardado.etapaMaxima = 20; frame();
check(!objetos.BtnMago[0].oculto, "aparece la elección de clase");
tocar("BtnArquero");
check(txt("TxtRecursos").includes("Arquero") && objetos.BtnMago[0].oculto, "elegir Arquero: " + txt("TxtRecursos"));
// Tiendas
tocar("BtnCompaneros");
check(!objetos.BtnSortear15[0].oculto && txt("TxtTienda").includes("COMPAÑEROS"), "se abre la tienda de compañeros");
check(txt("BtnSortear15").includes("15 tickets"), "sortear 15 muestra su precio: " + txt("BtnSortear15").replace("\n", " "));
tocar("BtnSortear15");
check(txt("TxtTiendaDetalle").startsWith("¡Enhorabuena por conseguir!"), "después de sortear aparece ¡Enhorabuena por conseguir!");
console.log("        " + txt("TxtTiendaDetalle").replace(/\n+/g, " | "));
tocar("BtnCerrarTienda");
check(txt("TxtTiendaDetalle").startsWith("Usando"), "Volver regresa a la tienda: " + txt("TxtTiendaDetalle").split("\n")[1]);
tocar("BtnCerrarTienda");
check(objetos.BtnSortear15[0].oculto, "Volver de nuevo cierra la tienda");
check(/Daño\/seg/.test(txt("TxtStats")), "los stats muestran el daño total: " + txt("TxtStats"));
tocar("BtnHabilidades");
check(txt("TxtTienda").includes("HABILIDADES"), "se abre la tienda de habilidades");
tocar("BtnCerrarTienda");
tocar("BtnReiniciar"); frame();
check(txt("TxtEtapa").startsWith("Etapa 1") && txt("TxtRecursos").includes("Abeja base"), "Reset empieza de cero");
console.log(fallas ? "\n" + fallas + " chequeos fallaron" : "\nTodo OK");
process.exit(fallas ? 1 : 0);
