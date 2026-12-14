// Simula un jugador automático para medir cuánto dura la progresión.
// Uso: node tests/simular.js [horas] [clase 1-3] ['{"colmenaCostoCrecimiento":0.5}']
// El jugador toca la colmena siempre, equipa si es mejor y mejora la colmena apenas puede.
// No cuenta ganancias offline (todavía no existen): es tiempo jugando con la app abierta.
global.gdjs = {};
require("../src/balance.js");
require("../src/core.js");

function simular(horas, clase, cambios, semillaInicial) {
  const B = JSON.parse(JSON.stringify(gdjs.abeja.BALANCE));
  for (const [k, v] of Object.entries(cambios || {})) {
    if (k === "saltoOro" || k === "saltoHp" || k === "saltoAtk") B.mapas.forEach((m, i) => { if (i > 0) m[k] = v; });
    else B.parametros[k] = v;
  }
  let s = semillaInicial || 7;
  const azar = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const j = gdjs.abeja.crearJuego(B, null, azar);
  const dt = 0.1, fin = horas * 3600;
  const hitosColmena = {}, hitosEtapa = {}, hitosNivel = {};
  const etapas = [20, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
  for (let t = 0; t < fin; t += dt) {
    j.avanzar(dt);
    // Después de perder con el jefe el jugador junta oro y lo vuelve a desafiar cada 2 minutos
    if (j.guardado.farmeo) { j._esperaDesafio = (j._esperaDesafio || 0) + dt; if (j._esperaDesafio > 120) { j._esperaDesafio = 0; j.desafiarJefe(); } }
    if (j.necesitaElegirClase()) j.elegirClase(clase);
    if (j.necesitaElegirCamino()) j.elegirCamino((cambios && cambios.camino) || 2);
    while (j.puedeTocarColmena()) { j.tocarColmena(); j.itemNuevoEsMejor() ? j.equipar() : j.descartar(); }
    while (j.mejorarColmena()) { hitosColmena[j.guardado.colmena] = t; }
    if (!(cambios && cambios.sinGacha)) {
      for (const tipo of ["companeros", "habilidades"]) {
        let cambio = false;
        while (j.sortear(tipo, 35) || j.sortear(tipo, 15)) cambio = true;
        if (j.subirTodo(tipo) || cambio || j.equipados(tipo).length < j.lugaresAbiertos(tipo)) j.equiparMejores(tipo); // Mejorar automático + Equipar automático
      }
    }
    for (const n of [15, 30, 50, 70, 100, 150]) if (hitosNivel[n] === undefined && j.guardado.nivel >= n) hitosNivel[n] = t;
    for (const e of etapas) if (hitosEtapa[e] === undefined && j.guardado.etapaMaxima >= e) hitosEtapa[e] = t;
  }
  return { j, hitosColmena, hitosEtapa, hitosNivel };
}

function tiempo(seg) {
  if (seg === undefined) return "—";
  if (seg < 3600) return Math.round(seg / 60) + " min";
  return (seg / 3600).toFixed(1) + " h";
}

module.exports = { simular, tiempo };

if (require.main === module) {
  const horas = Number(process.argv[2] || 24), clase = Number(process.argv[3] || 2);
  const cambios = process.argv[4] ? JSON.parse(process.argv[4]) : {};
  const r = simular(horas, clase, cambios);
  console.log("Colmena: " + [5, 10, 15, 20, 25, 30].map((n) => n + " → " + tiempo(r.hitosColmena[n])).join(" | "));
  console.log("Etapa:   " + Object.keys(r.hitosEtapa).map((e) => e + " → " + tiempo(r.hitosEtapa[e])).join(" | "));
  console.log("Abeja:   " + Object.keys(r.hitosNivel).map((n) => "nivel " + n + " → " + tiempo(r.hitosNivel[n])).join(" | "));
  console.log("Al final (" + horas + " h): nivel abeja " + r.j.guardado.nivel + ", etapa " + r.j.guardado.etapaMaxima + ", colmena " + r.j.guardado.colmena + ", DPS total " + r.j.formato(r.j.dpsTotal()) + " (abeja " + r.j.formato(r.j.stats.dps) + "), compañeros " + JSON.stringify(r.j.guardado.coleccion.companeros));
}
