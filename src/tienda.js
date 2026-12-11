// =====================================================================
// PANTALLA "Tienda": los sorteos (gacha) de compañeros y de habilidades.
// Arriba se elige la tienda; abajo se sortea 15 o 35.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato, P = A.BALANCE.parametros, RG = A.BALANCE.rarezasGacha;
const obj = function (n) { return U.obj(runtimeScene, n); };
const toque = U.toque(runtimeScene);
const tocado = function (o) { return U.tocado(toque, o); };

U.avanzar(runtimeScene);

const pintor = obj("Dibujo");
const tabComp = obj("TabCompaneros"), tabHab = obj("TabHabilidades");
const btn15 = obj("BtnSortear15"), btn35 = obj("BtnSortear35"), btnVolver = obj("BtnVolver");

if (tocado(tabComp)) { estado.tienda = "companeros"; estado.verResultados = false; }
else if (tocado(tabHab)) { estado.tienda = "habilidades"; estado.verResultados = false; }
else if (tocado(btn15)) { if (j.sortear(estado.tienda, P.tiradaChica, false)) estado.verResultados = true; }
else if (tocado(btn35)) { if (j.sortear(estado.tienda, P.tiradaGrande, estado.verResultados)) estado.verResultados = true; }
else if (tocado(btnVolver)) {
  if (estado.verResultados) estado.verResultados = false;
  else return U.irA(runtimeScene, "Juego");
}

const tipo = estado.tienda;
// Pestañas
U.texto(tabComp, "Compañeros\n" + g.tickets.companeros + " tickets");
U.texto(tabHab, "Habilidades\n" + g.tickets.habilidades + " tickets");
U.fondoBoton(pintor, tabComp, true, tipo === "companeros" ? "255;170;220" : "110;90;110");
U.fondoBoton(pintor, tabHab, true, tipo === "habilidades" ? "170;200;255" : "90;100;120");

const nivel = j.nivelTienda(tipo), siguiente = j.siguienteNivelTienda(tipo);
let mejor = 0;
nivel.prob.forEach(function (p, r) { if (p > 0) mejor = r; });
const asegurada = mejor >= 3 ? "Mítico o mejor" : RG[mejor].nombre;
U.texto(obj("TxtTienda"), "TIENDA DE " + (tipo === "companeros" ? "COMPAÑEROS" : "HABILIDADES") +
  "\nTickets: " + g.tickets[tipo] + "     Diamantes: " + f(g.diamantes) +
  "\n" + asegurada + " asegurado en " + (P.garantiaCada - g.garantia[tipo]) + " tiradas");

// Barra de nivel de la tienda: se llena con las tiradas; al llegar al final, la tienda sube de nivel
{
  const hechas = g.tiradas[tipo] - nivel.tiradas, faltan = siguiente ? siguiente.tiradas - nivel.tiradas : 0;
  const lleno = siguiente ? Math.min(1, hechas / faltan) : 1;
  const color = tipo === "companeros" ? "255;140;200" : "110;160;255";
  U.rect(pintor, 40, 268, 680, 306, "0;0;0", 170);
  U.rect(pintor, 40, 268, 40 + 640 * lleno, 306, color);
  U.texto(obj("TxtNivelTienda"), "NIVEL " + nivel.nivel + "   " + (siguiente ? hechas + " / " + faltan + " tiradas" : "MÁXIMO"));
}

let detalle;
if (estado.verResultados && j.ultimoSorteo && j.ultimoSorteo.tipo === tipo) {
  detalle = "¡Enhorabuena por conseguir!\n\n";
  j.ultimoSorteo.resultados.forEach(function (n, r) { if (n > 0) detalle += RG[r].nombre + "  ×" + n + "\n"; });
  if (j.ultimoSorteo.nuevas && j.ultimoSorteo.nuevas.length) {
    detalle += "\n¡Nuevas!  " + j.ultimoSorteo.nuevas.map(function (k) { return A.BALANCE.habilidades[k].nombre; }).join(", ").replace(/(([^,]*,){2})/g, "$1\n") + "\n";
  }
  if (j.ultimoSorteo.subioA) detalle += "\n¡La tienda subió a nivel " + j.ultimoSorteo.subioA + "!\nAhora salen mejores rarezas.";
} else {
  detalle = "Probabilidades (nivel " + nivel.nivel + "):\n";
  RG.forEach(function (r, i) {
    const p = nivel.prob[i];
    detalle += r.nombre + "  " + (p > 0 ? String(Math.round(p * 1000) / 10).replace(".", ",") + " %" : "— (con más nivel)") + "\n";
  });
  detalle += "\nCon tickets o, si no alcanzan, con diamantes.";
}
U.texto(obj("TxtTiendaDetalle"), detalle);

const etiqueta = function (cantidad, repetida) {
  const pago = j.comoPagar(tipo, cantidad, repetida), precio = j.precioSorteo(cantidad, repetida);
  if (!pago) return "Sortear " + cantidad + "\n" + precio.tickets + " tickets\no " + precio.diamantes + " diamantes";
  return "Sortear " + cantidad + "\n" + pago.precio + " " + pago.moneda;
};
U.texto(btn15, etiqueta(P.tiradaChica, false));
U.texto(btn35, etiqueta(P.tiradaGrande, estado.verResultados));
U.texto(btnVolver, estado.verResultados ? "Volver a la tienda" : "Volver al juego");
U.fondoBoton(pintor, btn15, !!j.comoPagar(tipo, P.tiradaChica, false), "255;209;26");
U.fondoBoton(pintor, btn35, !!j.comoPagar(tipo, P.tiradaGrande, estado.verResultados), "255;209;26");
U.fondoBoton(pintor, btnVolver, true, "220;220;220");
