// =====================================================================
// PANTALLA "Compañeros": elegir cuáles se usan (hasta 5).
// (La de Habilidades ahora es src/habilidades.js, como Legend of Mushroom.)
// - Tocá una rareza de la lista para equipar uno en el primer lugar libre.
// - Tocá un lugar de arriba para sacarlo.
// El mismo código sirve para las dos pantallas: mira el nombre de la escena.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato, RG = A.BALANCE.rarezasGacha;
const obj = function (n) { return U.obj(runtimeScene, n); };
const toque = U.toque(runtimeScene);
const tocado = function (o) { return U.tocado(toque, o); };
const tipo = runtimeScene.getName() === "Habilidades" ? "habilidades" : "companeros";
const singular = tipo === "companeros" ? "Compañero" : "Habilidad";

U.avanzar(runtimeScene);

const pintor = obj("Dibujo");
const lugares = U.todos(runtimeScene, "BtnLugar");
const filas = U.todos(runtimeScene, "BtnRareza");
const btnMejores = obj("BtnMejores"), btnVolver = obj("BtnVolver"), btnTienda = obj("BtnIrTienda");

// ---------- Toques ----------
if (tocado(btnVolver)) return U.irA(runtimeScene, "Juego");
if (tocado(btnTienda)) { estado.tienda = tipo; estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); }
if (tocado(btnMejores)) { j.equiparMejores(tipo); estado.mensaje = "Equipaste los mejores."; }
lugares.forEach(function (b, i) {
  if (tocado(b) && j.quitarGacha(tipo, i)) estado.mensaje = "Sacaste un " + singular.toLowerCase() + ".";
});
// La lista muestra solo las rarezas que tenés, de mejor a peor
const tengo = [];
for (let r = RG.length - 1; r >= 0; r--) if (g.coleccion[tipo][r] > 0) tengo.push(r);
filas.forEach(function (b, i) {
  if (i >= tengo.length || !tocado(b)) return;
  const r = tengo[i];
  if (j.equiparGacha(tipo, r)) estado.mensaje = "Equipaste: " + singular + " " + RG[r].nombre + ".";
  else if (j.libres(tipo, r) <= 0) estado.mensaje = "Ya tenés equipados todos los " + RG[r].nombre + ".";
  else estado.mensaje = "Los 5 lugares están llenos: tocá uno de arriba para sacarlo.";
});

// ---------- Textos ----------
const dps = tipo === "companeros" ? j.dpsCompaneros() : j.dpsHabilidades();
U.texto(obj("TxtTitulo"), (tipo === "companeros" ? "COMPAÑEROS" : "HABILIDADES") + "\nDaño extra: +" + f(dps) + " por segundo");
U.texto(obj("TxtAyuda"), estado.mensaje || "Tocá uno de la lista para equiparlo.\nTocá un lugar de arriba para sacarlo.");

lugares.forEach(function (b, i) {
  const r = g.equipados[tipo][i];
  U.texto(b, "Lugar " + (i + 1) + "\n" + (r === undefined || r < 0 ? "(vacío)" : RG[r].nombre));
  U.fondoBoton(pintor, b, true, r === undefined || r < 0 ? "120;110;100" : U.COLORES_GACHA[r]);
});

filas.forEach(function (b, i) {
  U.mostrar(b, i < tengo.length);
  if (i >= tengo.length) return;
  const r = tengo[i];
  const equipados = g.coleccion[tipo][r] - j.libres(tipo, r);
  U.texto(b, singular + " " + RG[r].nombre + "   ×" + g.coleccion[tipo][r] + (equipados ? "   (" + equipados + " equipado" + (equipados > 1 ? "s" : "") + ")" : ""));
  const c = U.caja(b, 10);
  U.rect(pintor, c.x1, c.y1, 670, c.y2, j.libres(tipo, r) > 0 ? U.COLORES_GACHA[r] : "80;80;80");
  U.ponerColor(b, "0;0;0");
});
U.mostrar(obj("TxtVacio"), tengo.length === 0);
U.texto(obj("TxtVacio"), "Todavía no tenés " + (tipo === "companeros" ? "compañeros" : "habilidades") + ".\nConseguilos en la Tienda.");

U.texto(btnMejores, "Equipar los mejores");
U.texto(btnTienda, "Ir a la Tienda");
U.texto(btnVolver, "Volver al juego");
U.fondoBoton(pintor, btnMejores, true, "120;230;120");
U.fondoBoton(pintor, btnTienda, true, "255;209;26");
U.fondoBoton(pintor, btnVolver, true, "220;220;220");
