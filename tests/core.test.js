// Pruebas de la lógica por fuera de GDevelop:  node tests/core.test.js
global.gdjs = {};
require("../src/balance.js");
require("../src/core.js");
const B = gdjs.abeja.BALANCE;
let fallas = 0;
function check(ok, que) { console.log((ok ? "  OK    " : "  FALLA ") + que); if (!ok) fallas++; }
function semilla(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const nuevo = (s) => gdjs.abeja.crearJuego(B, null, semilla(s || 1));

console.log("Chequeos (comparados con la planilla):");
let j = nuevo();
const w10 = j.datosOleada(10), w100 = j.datosOleada(100), w101 = j.datosOleada(101), w1000 = j.datosOleada(1000);
check(Math.abs(w10.hp - 341.594834981156) < 1e-6 && w10.jefe && w10.monstruos === 1 && w10.oro === 120 && w10.taps === 7, "etapa 10 (jefe) igual que la hoja Oleadas");
check(w100.oro === 710 && w100.taps === 9, "etapa 100 igual que la hoja Oleadas");
check(w101.hp === 240 && w101.mapa === "Medio" && w101.oro === 80 && w101.taps === 3, "etapa 101 (Medio 1) igual que la hoja Oleadas");
check(Math.abs(w1000.hp / 1564306014934.71 - 1) < 1e-9 && w1000.oro === 186190246 && w1000.taps === 18, "etapa 1000 (Infinito 100) igual que la hoja Oleadas");
check(Math.abs(j.datosOleada(1001).hp / j.datosOleada(901).hp - 8) < 1e-6, "después de 1000 Infinito sigue creciendo");
const p1 = j.probabilidades(1), p30 = j.probabilidades(30);
check(Math.abs(p1[0] - 0.714285714285714) < 1e-9 && Math.abs(p30[6] - 0.669944654300209) < 1e-9 && p30[5] === 0, "probabilidades de colmena iguales a la hoja Colmena");
check(Math.abs(j.valorItem(0, 0, 5) - 7.57486176) < 1e-6, "Arma Normal colmena 1 = 7,57");
check(j.costoMejora() === 500, "mejorar colmena 1→2 cuesta 500");

check(!j.puedeTocarColmena(), "sin taps no se toca la colmena");
j.guardado.taps = 3;
const it = j.tocarColmena();
check(it && !j.puedeTocarColmena(), "un tap da un ítem y hay que decidir antes del siguiente");
let oro = j.guardado.oro; j.descartar();
check(j.guardado.oro > oro && !j.guardado.itemNuevo, "descartar da oro");
const suma = () => j.stats.atk + j.stats.hp + j.stats.def;
const antes = suma(); j.tocarColmena(); j.equipar();
check(suma() > antes, "equipar sube los stats");
j.guardado.oro = 1e12;
check(j.mejorarColmena() && j.guardado.colmena === 2, "el oro mejora la colmena");
j.guardado.colmena = 30;
check(!j.mejorarColmena(), "la colmena no pasa de 30");
check(!j.elegirClase(1), "no se elige clase antes de la etapa 20");
j.guardado.etapaMaxima = 20;
check(j.necesitaElegirClase() && j.elegirClase(1) && j.clase().nombre === "Mago", "al vencer la etapa 20 se elige clase");
check(!j.elegirClase(2), "la clase se elige una sola vez");
const copia = JSON.parse(JSON.stringify(j.guardado));
const j2 = gdjs.abeja.crearJuego(B, copia);
check(j2.guardado.colmena === 30 && j2.clase().nombre === "Mago", "la partida guardada se puede cargar");

for (let c = 1; c < B.clases.length; c++) {
  console.log("\nSimulación " + B.clases[c].nombre + " (jugador automático): tiempo → etapa, colmena, DPS");
  const s = nuevo(42);
  const marcas = [300, 1800, 3600, 3 * 3600, 10 * 3600];
  let t = 0, k = 0;
  while (k < marcas.length) {
    s.avanzar(0.05); t += 0.05;
    if (s.necesitaElegirClase()) s.elegirClase(c);
    while (s.puedeTocarColmena()) { s.tocarColmena(); s.itemNuevoEsMejor() ? s.equipar() : s.descartar(); }
    while (s.mejorarColmena()) {}
    if (t >= marcas[k]) {
      console.log("  " + String(marcas[k] / 60).padStart(4) + " min → etapa " + s.guardado.etapa + " (" + s.oleada.mapa + " " + s.oleada.nivel + "), colmena " + s.guardado.colmena + ", DPS " + s.formato(s.stats.dps));
      k++;
    }
  }
}
console.log(fallas ? "\n" + fallas + " chequeos fallaron" : "\nTodo OK");
process.exit(fallas ? 1 : 0);
