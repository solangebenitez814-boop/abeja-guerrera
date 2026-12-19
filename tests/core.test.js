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
check(Math.abs(w10.hp - 8783.62987665597) < 1e-6 && w10.jefe && w10.monstruos === 1 && w10.oro === 1195 && w10.taps === 7, "etapa 10 (jefe) igual que la hoja Oleadas");
check(w100.oro === 7103 && w100.taps === 9, "etapa 100 igual que la hoja Oleadas");
check(Math.abs(w101.hp - 5760) < 1e-6 && w101.mapa === "Medio" && w101.oro === 700 && w101.taps === 3, "etapa 101 (Medio 1) igual que la hoja Oleadas");
check(Math.abs(w1000.hp / 80167686071551.6 - 1) < 1e-9 && w1000.oro === 559795501 && w1000.taps === 18, "etapa 1000 (Infinito 100) igual que la hoja Oleadas");
check(Math.abs(j.datosOleada(1001).hp / j.datosOleada(901).hp - 8) < 1e-6, "después de 1000 Infinito sigue creciendo");
const p1 = j.probabilidades(1), p30 = j.probabilidades(30);
check(Math.abs(p1[0] - 0.8) < 1e-9 && Math.abs(j.probabilidades(2)[3] - 0.015) < 1e-9 && Math.abs(p1[2] - 0.05) < 1e-9 && Math.abs(p30[6] - 0.622651200072665) < 1e-6 && p30[5] === 0, "probabilidades de colmena iguales a la hoja Colmena");
check(Math.abs(j.statsItem(0, 0, 5).hp - B.equipo[0].hp * Math.pow(1 + B.parametros.itemCrecimiento, 4)) < 1e-6 && j.statsItem(0, 0, 5).atk > 0 && j.statsItem(0, 0, 5).def > 0, "Arma Normal colmena 1: da Vida, ATK y DEF");
check(j.costoMejora() === 2000, "mejorar colmena 1→2 cuesta 2000 (dato de Macarena)");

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
{ // espera de la mejora de colmena (dato de Macarena: sube con el nivel; tickets de tiempo -5 min; o diamantes)
  const e = nuevo(21); e.guardado.oro = 1e9;
  check(e.minutosEsperaColmena(2) === 1 && e.minutosEsperaColmena(9) === 60 && e.minutosEsperaColmena(30) === 55 * 60 && e.minutosEsperaColmena(30) > e.minutosEsperaColmena(10), "la espera sube con el nivel: nivel 2 = " + e.minutosEsperaColmena(2) + " min, 10 = " + e.minutosEsperaColmena(10) + ", 30 = " + e.minutosEsperaColmena(30));
  e.guardado.colmena = 10;
  check(e.pagosColmena() === 4 && e.pagarMejoraColmena() && !e.mejoraColmenaPagada() && e.pagosHechosColmena() === 1, "nivel 10→11 se paga en 4 cuotas");
  e.pagarMejoraColmena(); e.pagarMejoraColmena(); e.pagarMejoraColmena();
  const e2 = nuevo(22); e2.guardado.colmena = 2;
  check(e2.costoMejora() === 7000 && e2.pagosColmena() === 2, "de 2 a 3: 2 pagos de 7000 (como LoM)");
  e2.guardado.colmena = 20;
  check(e2.pagosColmena() === 5, "máximo 5 pagos");
  check(!e.terminarMejoraColmena() && e.guardado.colmena === 10, "pagada pero esperando: no sube");
  const antes = e.esperaColmena(); e.guardado.ticketsTiempo = 1; e.usarTicketTiempo();
  check(antes - e.esperaColmena() === 300, "un ticket de tiempo baja 5 min");
  e.avanzar(1e6);
  check(e.terminarMejoraColmena() && e.guardado.colmena === 11, "pasado el tiempo, Mejorar la sube");
}
check(!j.elegirClase(1), "no se elige clase antes del nivel 30");
// Nivel de la abeja: sube solo con la colmena
const PA = B.parametros;
let a = nuevo(21);
check(a.guardado.nivel === 1 && a.guardado.experiencia === 0, "la abeja arranca en nivel 1");
a.guardado.etapaMaxima = 500; a.guardado.oro = 1e9;
check(a.guardado.nivel === 1, "vencer etapas u oro no suben el nivel");
const atk1 = a.stats.atk;
a.guardado.taps = 1; a.tocarColmena(); a.descartar();
check(a.guardado.experiencia === PA.experienciaPorTap, "cada tap de colmena da " + PA.experienciaPorTap + " de experiencia");
a.guardado.taps = 10000;
while (a.guardado.nivel < 2) { a.tocarColmena(); a.descartar(); }
check(a.stats.atk > atk1, "subir de nivel sube los stats");
a.guardado.colmena = 10; const xpAntes = a.guardado.experiencia; a.tocarColmena(); a.descartar();
check(a.guardado.experiencia - xpAntes === 10 * PA.experienciaPorTap || a.guardado.nivel > 2, "con colmena 10 cada tap da 10 veces más");
while (a.guardado.nivel < PA.nivelElegirClase - 1) { a.tocarColmena(); a.descartar(); }
check(!a.necesitaElegirClase(), "en nivel 29 todavía no se elige clase");
while (a.guardado.nivel < PA.nivelElegirClase) { a.tocarColmena(); a.descartar(); }
check(a.necesitaElegirClase() && a.elegirClase(3) && a.clase().nombre === "Espadachín", "a nivel 30 se elige clase");
a.guardado.nivel = PA.nivelMaximo; a.tocarColmena(); a.descartar();
check(a.guardado.nivel === PA.nivelMaximo && a.experienciaParaSubir() === 0, "nivel máximo " + PA.nivelMaximo);
j.guardado.nivel = PA.nivelElegirClase;
check(j.necesitaElegirClase() && j.elegirClase(1) && j.clase().nombre === "Mago", "con nivel 30 se elige Mago");
check(!j.elegirClase(2), "la clase se elige una sola vez");
// Compañeros y habilidades
const P = B.parametros;
let k = nuevo(3);
check(k.guardado.tickets.companeros === P.ticketsIniciales && k.equipados("companeros").length === 0, "se empieza con tickets de regalo y sin compañeros");
const res = k.sortear("companeros", P.tiradaChica);
check(res && res.reduce((a, b) => a + b, 0) === P.tiradaChica && k.guardado.tickets.companeros === P.ticketsIniciales - P.tiradaChica, "tirada de 15 con tickets da 15 compañeros");
check(k.lugaresAbiertos("companeros") === 0 && k.equipados("companeros").length === 0, "al empezar no hay lugares abiertos (el 1° se abre en Normal 1-10)");
k.guardado.etapaMaxima = P.lugarCompanero1; k.rellenarVacios("companeros");
check(k.lugaresAbiertos("companeros") === 1 && k.equipados("companeros").length === 1, "al vencer la etapa " + P.lugarCompanero1 + " se abre el lugar 1");
k.guardado.etapaMaxima = P.lugarCompanero5;
k.equiparMejores("companeros");
const CP = B.companeros, tengoC = k.porPoder("companeros");
check(k.lugaresAbiertos("companeros") === 5 && k.equipados("companeros").length === Math.min(5, tengoC.length), "al vencer la etapa " + P.lugarCompanero5 + " se abren los 5 lugares");
check(k.equipados("companeros").every((c) => typeof CP[c].nombre === "string"), "equipados = compañeros con nombre: " + k.equipados("companeros").map((c) => CP[c].nombre).join(", "));
const mejor = k.equipados("companeros")[0];
check(mejor === tengoC[0], "equipar los mejores pone primero el más fuerte (" + CP[mejor].nombre + ")");
check(k.quitarGacha("companeros", 0) && k.equipados("companeros").length === Math.min(5, tengoC.length) - 1, "se puede sacar un compañero");
check(k.equiparGacha("companeros", mejor) && !k.equiparGacha("companeros", mejor), "se puede volver a equipar, pero no dos veces el mismo");
const noTengo = CP.findIndex((c, n) => !k.tiene("companeros", n));
check(!k.equiparGacha("companeros", noTengo), "no se puede equipar uno que no tenés");
// Niveles con fragmentos (dato de Macarena: Pollito 0,292 → 0,299 → 0,306; +1 % → +2 % → +3 %)
const kc = nuevo(4), POLLO = CP.findIndex((c) => c.factor === 0.292);
kc.guardado.misCompaneros[POLLO] = { nivel: 1, copias: 5 };
check(kc.copiasPara("companeros", POLLO) === 2, "nivel 1→2 pide 2 fragmentos");
kc.subir("companeros", POLLO);
check(kc.nivelDe("companeros", POLLO) === 2 && kc.copiasPara("companeros", POLLO) === 3, "nivel 2→3 pide 3");
const f2 = kc.danoCompanero(POLLO) / kc.stats.atk;
kc.subir("companeros", POLLO);
const f3 = kc.danoCompanero(POLLO) / kc.stats.atk;
check(Math.abs(f2 - 0.299) < 0.0006 && Math.abs(f3 - 0.306) < 0.0006, "factor nivel 2 = " + f2.toFixed(3) + ", nivel 3 = " + f3.toFixed(3) + " (LoM 0,299 y 0,306)");
check(Math.abs(kc.posesionDe("companeros") - 0.03) < 1e-9, "posesión a nivel 3 = +3 %");
// Efectos de despliegue: por raza vale solo el de mayor rareza
const kd = nuevo(5);
kd.guardado.etapaMaxima = P.lugarCompanero5;
const deRaza = (cod) => CP.map((c, n) => n).filter((n) => B.razasCompaneros[CP[n].raza].efecto === cod).sort((a, b) => CP[a].rareza - CP[b].rareza);
const colibris = deRaza("velAtaque");
kd.guardado.misCompaneros[colibris[0]].nivel = 1; kd.guardado.misCompaneros[colibris[1]].nivel = 1;
const vel0 = kd.stats.velocidad;
kd.equiparGacha("companeros", colibris[0]); kd.equiparGacha("companeros", colibris[1]);
check(Math.abs(kd.stats.velocidad - vel0 * (1 + CP[colibris[1]].valor)) < 1e-9, "dos de la misma raza no se suman: vale el de mayor rareza (+" + CP[colibris[1]].valor * 100 + "%)");
check(kd.efectoActivo(colibris[1]) && !kd.efectoActivo(colibris[0]), "la ficha sabe cuál efecto está activo");
const cactus = deRaza("cadaTres")[0];
kd.guardado.misCompaneros[cactus].nivel = 1; kd.equiparGacha("companeros", cactus);
check(kd.stats.cadaTres === CP[cactus].valor, "Cactus: cada 3 ataques +" + CP[cactus].valor * 100 + "%");
check(kd.textoEfecto(colibris[1]).includes(String(CP[colibris[1]].valor * 100)), "texto del efecto: " + kd.textoEfecto(colibris[1]));
// Síntesis: al máximo, 3 iguales → 1 de un compañero desbloqueado de la rareza siguiente
const ks = nuevo(6), s0 = CP.findIndex((c) => c.rareza === 0), s1 = CP.findIndex((c) => c.rareza === 1);
ks.guardado.misCompaneros[s0] = { nivel: CP[s0].nivelMaximo, copias: 7 };
check(!ks.puedeSintetizar(s0), "sin uno desbloqueado de mayor rareza no hay síntesis");
ks.guardado.misCompaneros[s1] = { nivel: 1, copias: 0 };
check(ks.sintetizar(s0) === s1 && ks.guardado.misCompaneros[s0].copias === 4 && ks.guardado.misCompaneros[s1].copias === 1, "síntesis: 3 fragmentos de " + CP[s0].nombre + " → 1 de " + CP[s1].nombre);
const ex = CP.findIndex((c) => c.rareza === 7);
ks.guardado.misCompaneros[ex] = { nivel: CP[ex].nivelMaximo, copias: 9 };
check(!ks.puedeSintetizar(ex), "Exótico (calidad suprema) no se sintetiza");
check(!CP.some((c, n) => c.evento && ks.porPoder("companeros").includes(n)), "los de evento no salen en la tienda");
const viejo = gdjs.abeja.crearJuego(B, { etapaMaxima: 10, coleccion: { companeros: [9, 0, 0, 1, 0, 0, 0, 0], habilidades: [0, 0, 0, 0, 0, 0, 0, 0] }, equipados: { companeros: [3, 0, 0, 0, 0], habilidades: [-1, -1, -1, -1, -1] } });
check(viejo.equipados("companeros").length === 1 && CP[viejo.equipados("companeros")[0]].rareza === 3, "una partida vieja pasa sus compañeros a los nuevos y equipa el mejor: " + CP[viejo.equipados("companeros")[0]].nombre);
check(k.dpsCompaneros() > 0 && k.dpsTotal() > k.stats.dps, "los compañeros suman daño");
check(k.sortear("habilidades", P.tiradaGrande) === null, "sin tickets ni diamantes no se puede tirar 35");
k.guardado.diamantes = P.tiradaGrandeDiamantes;
check(k.sortear("habilidades", P.tiradaGrande) && k.guardado.diamantes === 0, "si no hay tickets se paga con diamantes");
k.guardado.tickets.habilidades = P.tiradaGrandeRepetidaTickets;
check(k.comoPagar("habilidades", P.tiradaGrande, true).moneda === "tickets" && !k.comoPagar("habilidades", P.tiradaGrande, false), "repetir la de 35 cuesta 30 tickets");
// Curva de experiencia: hasta el 50 crece un %, después en línea recta (igual que la hoja Niveles de abeja)
const cx = nuevo(2); let totalExp = 0;
for (let n = 1; n < 100; n++) { cx.guardado.nivel = n; totalExp += cx.experienciaParaSubir(); }
check(totalExp === 634479, "experiencia total hasta nivel 100 = 634.479 (hoja Niveles de abeja)");
// Árbol de personajes (dato de Macarena): Abeja → Aventurera (15) → clase (30) → luz u oscuridad (50) → … → despertar
let sk = nuevo(41);
check(sk.skinAbeja() === "base" && sk.nombrePersonaje() === "Abeja", "empieza como Abeja con el dibujo base");
sk.guardado.nivel = 15; sk.calcularStats();
check(sk.nombrePersonaje() === "Abeja Aventurera" && sk.skinAbeja() === "aventurera" && !sk.necesitaElegirClase(), "nivel 15: Abeja Aventurera (todavía sin clase)");
check(Math.abs(sk.stats.bonusHp - 0.03) < 1e-12, "la Aventurera suma +3 % de vida");
sk.guardado.nivel = 30; sk.elegirClase(1);
check(sk.nombrePersonaje() === "Mago" && sk.skinAbeja() === "mago" && sk.skinsAlternativas().indexOf("mago_30") > 0, "nivel 30: Mago (si falta el dibujo nuevo usa mago_30)");
sk.guardado.nivel = 49; check(!sk.necesitaElegirCamino(), "en 49 todavía no se elige camino");
sk.guardado.nivel = 50; check(sk.necesitaElegirCamino() && sk.eligiendo(), "en 50 se elige luz u oscuridad (la pelea se pausa)");
check(sk.caminos()[0].primera.nombre === "Mago Clérigo" && sk.caminos()[1].despertar.nombre === "Lucifer", "caminos del Mago: Clérigo (luz) … Lucifer (oscuridad)");
check(sk.elegirCamino(2) && sk.nombrePersonaje() === "Mago Arcano" && sk.skinAbeja() === "mago_oscuridad_50", "elegir oscuridad: Mago Arcano");
check(!sk.elegirCamino(1), "el camino se elige una sola vez");
sk.guardado.nivel = 100; sk.calcularStats();
check(sk.nombrePersonaje() === "Archimago" && sk.skinsAlternativas()[1] === "mago_oscuridad_70", "nivel 100: Archimago (si falta, usa el dibujo de 70)");
sk.guardado.nivel = B.parametros.nivelDespertar; sk.calcularStats();
check(sk.nombrePersonaje() === "Lucifer" && sk.skinAbeja() === "mago_oscuridad_despertar", "despertar: Lucifer");
const ce = nuevo(9); ce.guardado.clase = 3; ce.guardado.camino = 1; ce.guardado.nivel = 70; ce.calcularStats();
check(ce.nombrePersonaje() === "Caballero del alba" && ce.stats.contraataque > 0 && ce.stats.bonusDef > 0, "Espadachín luz 70: Caballero del alba, con contraataque y defensa");
const pvClase = nuevo(9); pvClase.guardado.clase = 2; pvClase.guardado.nivel = 20; pvClase.calcularStats();
check(pvClase.nombrePersonaje() === "Arquero" && pvClase.skinsAlternativas().indexOf("arquero_15") >= 0, "partida vieja con clase en nivel 20: sigue siendo Arquero");

// AUTO de habilidades apagado: esperan un toque
let h = nuevo(31); h.guardado.etapaMaxima = 100; h.guardado.tickets.habilidades = 1000; h.sortear("habilidades", 15);
h.guardado.autoHabilidades = false; h.calcularStats();
for (let n = 0; n < 200; n++) h.avanzar(0.1);
check(h.cargaHabilidad(0) === 1, "sin AUTO la habilidad queda cargada esperando");
const golpesAntes = h.golpes.length; h.golpes.length = 0;
check(h.usarHabilidad(0) && h.cargaHabilidad(0) === 0 && h.golpes.some((x) => x.tipo === "habilidad"), "tocarla la usa y vuelve a cargar");
check(!h.usarHabilidad(0), "no se puede usar de nuevo hasta que cargue");

// Lugares de habilidad: se abren en Normal 1-5, 2-10, 3-10, 5-10 y 9-10 (Agustin 19-dic)
{ const lh = nuevo(3); const abre = (e) => { lh.guardado.etapaMaxima = e; return lh.lugaresAbiertos("habilidades"); };
  check(abre(0) === 0 && abre(5) === 1 && abre(19) === 1 && abre(20) === 2 && abre(30) === 3 && abre(50) === 4 && abre(90) === 5, "lugares de habilidad: 1-5, 2-10, 3-10, 5-10 y 9-10"); }
// Habilidades con nombre (como Legend of Mushroom)
const BH = B.habilidades;
check(BH.length === 38 && BH[0].nombre === "Doble Aguijón" && BH[37].rareza === 7, "38 habilidades cargadas de la planilla");
let hb = nuevo(21); hb.guardado.etapaMaxima = 100; // los 5 lugares de habilidad abiertos
check(hb.posesionTotal() === 0 && hb.habilidadesPorPoder().length === 0, "se empieza sin habilidades");
const atk0 = hb.stats.atk;
hb.sortear("habilidades", 15);
const tengo = hb.habilidadesPorPoder();
check(tengo.length > 0 && tengo.every((x) => BH[x].rareza <= 2), "sortear da habilidades con nombre (" + tengo.map((x) => BH[x].nombre).join(", ") + ")");
const copiasTot = hb.guardado.misHabilidades.reduce((a, m) => a + (m.nivel > 0 ? 1 + m.copias : 0), 0);
check(copiasTot === 15, "las 15 copias quedan guardadas (la primera desbloquea, las otras se juntan)");
check(Math.abs(hb.posesionTotal() - tengo.reduce((a, x) => a + BH[x].posesion, 0)) < 1e-9 && hb.stats.atk > atk0, "la posesión suma Vida, Ataque y Defensa: +" + Math.round(hb.posesionTotal() * 1000) / 10 + "%");
check(hb.equipados("habilidades").length === Math.min(5, tengo.length) && hb.equipados("habilidades")[0] === tengo[0], "se equipan solas las más fuertes");
const hk = tengo[0]; hb.guardado.misHabilidades[hk].copias = 5;
check(hb.copiasParaSubir(hk) === 2 && hb.subirHabilidad(hk) && hb.nivelHabilidad(hk) === 2 && hb.guardado.misHabilidades[hk].copias === 3, "nivel 1 → 2 gasta 2 copias");
check(hb.copiasParaSubir(hk) === 3 && hb.subirHabilidad(hk) && hb.nivelHabilidad(hk) === 3 && !hb.subirHabilidad(hk), "nivel 2 → 3 gasta 3 (como LoM)");
check(Math.abs(hb.danoHabilidad(hk) / (BH[hk].dano * hb.stats.atk) - (1 + 2 * P.habilidadDanoPorNivel)) < 1e-9, "el daño sube con el nivel");
const sinTener = BH.findIndex((x, i) => !hb.tieneHabilidad(i));
check(!hb.equiparGacha("habilidades", sinTener) && !hb.subirHabilidad(sinTener), "no se puede equipar ni mejorar una que no tenés");
hb.guardado.misHabilidades.forEach((m) => { if (m.nivel > 0) m.copias += 10; });
check(hb.subirTodas() > 0 && hb.habilidadesPorPoder().every((x) => !hb.puedeSubirHabilidad(x)), "Mejorar automático sube todo lo posible");
hb.guardado.misHabilidades[hk].nivel = BH[hk].nivelMaximo; hb.guardado.misHabilidades[hk].copias = 1e6;
check(!hb.subirHabilidad(hk) && BH[0].nivelMaximo === 300 && BH[37].nivelMaximo === 60, "no pasa de su nivel máximo (Normal 300 … Exótico 60)");
const hv = gdjs.abeja.crearJuego(B, { coleccion: { companeros: [0, 0, 0, 0, 0, 0, 0, 0], habilidades: [4, 0, 1, 0, 0, 0, 0, 0] }, equipados: { companeros: [-1, -1, -1, -1, -1], habilidades: [2, 0, 0, 0, -1] }, etapaMaxima: 100 });
check(hv.habilidadesPorPoder().length === 4 && hv.guardado.misHabilidades[0].copias === 1 && hv.equipados("habilidades").length === 4, "partida vieja: las copias por rareza pasan a habilidades con nombre");

// Niveles de tienda
let kn = nuevo(9); kn.guardado.tickets.companeros = 100000;
check(kn.nivelTienda("companeros").nivel === 1, "la tienda arranca en nivel 1");
let altas = 0;
for (let n = 0; n < 10; n++) { const r = kn.sortear("companeros", 1); altas += r.slice(3).reduce((a, b) => a + b, 0); if (kn.guardado.tiradas.companeros >= B.nivelesTienda.companeros[1].tiradas) break; }
check(altas === 0, "en nivel 1 no sale nada mejor que Excelente (sale todo Normal)");
const n2 = B.nivelesTienda.companeros[1].tiradas;
kn.guardado.tiradas.companeros = n2 - 1;
kn.sortear("companeros", 15);
check(kn.nivelTienda("companeros").nivel === 2 && kn.ultimoSorteo.subioA === 2, "al llegar a " + n2 + " tiradas la tienda sube a nivel 2");
check(kn.nivelTienda("habilidades").nivel === 1, "cada tienda tiene su propio nivel");
kn.guardado.tiradas.companeros = 1e6;
check(kn.nivelTienda("companeros").nivel === 25 && kn.siguienteNivelTienda("companeros") === null, "nivel máximo 25");
// Garantía en nivel 1: da la mejor rareza posible (Excelente), no Mítico
let kg = nuevo(11); kg.guardado.tickets.companeros = 1000; kg.guardado.garantia.companeros = P.garantiaCada - 1;
const rg = kg.sortear("companeros", 1);
check(rg[0] === 1, "la garantía en nivel 1 da Normal (la única de ese nivel)");
const viejaClase = gdjs.abeja.crearJuego(B, { coleccion: { companeros: [20, 10, 5, 0, 0, 0, 0, 0], habilidades: [0, 0, 0, 0, 0, 0, 0, 0] } });
check(viejaClase.guardado.tiradas.companeros === 35 && viejaClase.nivelTienda("companeros").nivel === 3, "una partida vieja cuenta sus tiradas: nivel " + viejaClase.nivelTienda("companeros").nivel);

let k2 = nuevo(5); k2.guardado.tickets.companeros = 100000;
let maxSinMitico = 0;
for (let n = 0; n < 5000; n++) {
  const r = k2.sortear("companeros", 1);
  maxSinMitico = Math.max(maxSinMitico, k2.guardado.garantia.companeros);
}
check(maxSinMitico < P.garantiaCada, "nunca pasan " + P.garantiaCada + " tiradas sin un Mítico o mejor (máximo visto: " + maxSinMitico + ")");
k.guardado.etapa = 10; k.guardado.etapaMaxima = 9;
const t0 = k.guardado.tickets.companeros, d0 = k.guardado.diamantes;
k.calcularStats(); k.guardado.equipo = k.guardado.equipo.map(() => ({ espacio: 0, rareza: 11, nivel: 150, valor: 1e9 }));
k.calcularStats(); k.empezarOleada();
for (let n = 0; n < 2000 && k.guardado.etapa === 10; n++) k.avanzar(0.1);
check(k.guardado.tickets.companeros === t0 + P.ticketsCompaneroJefe && k.guardado.diamantes === d0 + P.diamantesJefe, "vencer el jefe de X-10 da tickets y diamantes");
{ // etapas de 5 oleadas (pedido de Macarena): 4 de 5 bichos menores + 1 de jefe; cartel Normal X-Y
  const e = nuevo(5), o1 = e.datosOla(1, 1), o5 = e.datosOla(1, 5), o10 = e.datosOla(10, 5), o4 = e.datosOla(10, 4);
  check(o1.monstruos === 8 && !o1.jefe && o5.jefe && o5.monstruos === 1 && !o5.jefeGrande && o10.jefeGrande && !o4.jefe, "cada etapa: oleadas 1-4 de 8 menores y la 5.ª con jefe (el grande en X-10)");
  check(e.nombreEtapa(e.datosOla(1, 1)) === "Normal 1-1" && e.nombreEtapa(e.datosOla(10, 1)) === "Normal 1-10" && e.nombreEtapa(e.datosOla(11, 1)) === "Normal 2-1" && e.nombreEtapa(e.datosOla(100, 1)) === "Normal 10-10" && e.nombreEtapa(e.datosOla(101, 1)) === "Medio 1-1", "cartel: Normal 1-1 … 1-10, 2-1 … 10-10 y después Medio 1-1");
  check(e.datosOla(15, 2).grupo === 2 && e.datosOla(101, 1).grupo === 1 && e.datosOla(1000, 5).grupo === 10, "el grupo (fondo y jefe) es el primer número");
  const oroEtapa = [1, 2, 3, 4, 5].reduce((a, k2) => a + e.datosOla(10, k2).oro, 0);
  check(Math.abs(oroEtapa - e.datosOleada(10).oro) <= 1 && e.datosOla(10, 1).taps === 1 && e.datosOla(10, 1).tapsMax === 3 && e.datosOla(10, 5).taps === 3, "el oro de la etapa se reparte entre las 5 oleadas; bichos 1 a 3 colmenas y el jefe 3");
  const t1 = e.guardado.tickets.companeros; e.guardado.equipo = e.guardado.equipo.map(() => ({ espacio: 0, rareza: 11, nivel: 150, valor: 1e9 })); e.calcularStats(); e.empezarOleada();
  for (let n = 0; n < 3000 && e.guardado.etapa === 1; n++) e.avanzar(0.1);
  check(e.guardado.etapa === 2 && e.guardado.ola === 1 && e.guardado.tickets.companeros === t1, "pasar Normal 1-1 lleva a 1-2 (oleada 1) y el jefe chico no da tickets");
  const tj = nuevo(6); tj.guardado.etapa = 5; tj.guardado.ola = 5; tj.empezarOleada(); tj.monstruoHp = 1e300; tj.abejaHp = 1e300; tj.stats.hp = 1e300;
  for (let t = 0; t < 39; t += 0.5) tj.avanzar(0.5);
  const sigue = tj.guardado.etapa === 5 && tj.oleada.jefe;
  tj.avanzar(1.5);
  check(sigue && tj.guardado.etapa === 5 && tj.guardado.farmeo && tj.guardado.ola === 1, "contra el jefe hay 40 s: si se acaban, no se retrocede y salen bichos para juntar oro");
  const olasVistas = [], oro0 = tj.guardado.oro, taps0 = tj.guardado.taps;
  tj.monstruoHp = 1; tj.calcularStats(); tj.guardado.equipo = tj.guardado.equipo.map(() => ({ espacio: 0, rareza: 11, nivel: 150, valor: 1e9 })); tj.calcularStats();
  for (let t = 0; t < 120; t += 0.1) { tj.avanzar(0.1); if (olasVistas[olasVistas.length - 1] !== tj.guardado.ola) olasVistas.push(tj.guardado.ola); }
  check(tj.guardado.taps === taps0, "juntando oro después de perder con el jefe NO caen colmenas (solo oro)");
  check(tj.guardado.etapa === 5 && tj.guardado.farmeo && Math.max(...olasVistas) === 4 && olasVistas.filter((x) => x === 1).length > 1 && tj.guardado.oro > oro0, "juntando oro se repiten las oleadas 1-4 (" + olasVistas.slice(0, 9).join(",") + "…) y suma oro");
  check(tj.desafiarJefe() && !tj.guardado.farmeo && tj.oleada.jefe && tj.tiempoJefe === 40, "Desafiar vuelve a pelear con el jefe, con 40 s");
}
{ // al entrar a la oleada del jefe se reinician las esperas de las habilidades (pedido de Macarena, como LoM)
  const e = nuevo(31); e.guardado.equipados.habilidades[0] = 0; e.guardado.etapa = 3; e.guardado.ola = 4; e.empezarOleada();
  e._timerHabilidades[0] = 0.1; e.guardado.ola = 5; e.empezarOleada();
  check(e.oleada.jefe && e._timerHabilidades[0] >= B.habilidades[0].enfriamiento, "en la oleada del jefe las habilidades arrancan listas");
  e._timerHabilidades[0] = 0.1; e.guardado.ola = 2; e.empezarOleada();
  check(!e.oleada.jefe && e._timerHabilidades[0] === 0.1, "en las oleadas de bichos menores la espera sigue igual");
}
{ // avisos para los números: daño que recibe la abeja, con su clase (básico, combo, contraataque)
  const e = nuevo(32); e.guardado.etapa = 50; e.guardado.ola = 1; e.empezarOleada(); e.abejaHp = e.stats.hp = 1e300;
  for (let t = 0; t < 20; t += 0.1) e.avanzar(0.1);
  check(e.avisos.some((a) => a.quien === "abeja" && a.dano > 0 && a.clase === "basico"), "la abeja avisa el daño que recibe (" + e.avisos.length + " avisos)");
}
{ // colmenas que caen: cada oleada de bichos 1 a 3 (1 seguro), el jefe 3 siempre
  const c = nuevo(9); c.guardado.equipo = c.guardado.equipo.map(() => ({ espacio: 0, rareza: 11, nivel: 150, valor: 1e9 })); c.calcularStats(); c.guardado.etapa = 1; c.guardado.ola = 1; c.empezarOleada();
  const cuenta = [0, 0, 0, 0], jefes = []; let antes = c.guardado.taps, ola = c.guardado.ola, vez = c.colmenasCaidas.vez;
  for (let n = 0; n < 200000 && c.guardado.etapa < 120; n++) {
    c.avanzar(0.1); c.abejaHp = c.stats.hp; c.guardado.taps = Math.min(c.guardado.taps, 1e9);
    if (c.colmenasCaidas.vez !== vez) {
      const d = c.guardado.taps - antes; vez = c.colmenasCaidas.vez;
      if (ola === 5) jefes.push(d); else cuenta[Math.min(3, d)]++;
      if (d !== c.colmenasCaidas.n) cuenta[0] += 1000;
    }
    antes = c.guardado.taps; ola = c.guardado.ola === ola ? ola : c.guardado.ola === 1 && ola === 5 ? 1 : c.guardado.ola;
  }
  const tot = cuenta[1] + cuenta[2] + cuenta[3];
  check(cuenta[0] === 0 && tot > 300 && Math.abs(cuenta[1] / tot - 0.6) < 0.07 && Math.abs(cuenta[3] / tot - 0.1) < 0.05 && jefes.length > 50 && jefes.every((x) => x === 3), "oleadas de bichos sueltan 1 a 3 colmenas (" + cuenta.slice(1).join("/") + ") y el jefe 3 (" + jefes.length + " jefes)");
}

const copia = JSON.parse(JSON.stringify(j.guardado));
const j2 = gdjs.abeja.crearJuego(B, copia);
check(j2.guardado.colmena === 30 && j2.clase().nombre === "Mago", "la partida guardada se puede cargar");

// ---- Perder con bichos (oleadas 1-4): misma etapa desde la oleada 1, sin pasar a juntar oro (Agustin 19-dic) ----
{
  const jp = nuevo(7); jp.avanzar(0.1);
  jp.guardado.etapa = 5; jp.guardado.ola = 3; jp.oleada = jp.datosOla(5, 3); jp.monstruosRestantes = jp.oleada.monstruos; jp.monstruoHp = jp.oleada.hp;
  jp.descansando = 0; jp.abejaHp = 0;
  for (let t = 0; t < 1 && jp.oleada.ola === 3; t += 0.05) { jp.abejaHp = 0; jp.avanzar(0.05); }
  check(jp.oleada.ola === 1 && jp.guardado.etapa === 5 && !jp.guardado.farmeo, "perder en la oleada 3 vuelve a la oleada 1 de la misma etapa (sin juntar oro): etapa " + jp.guardado.etapa + ", oleada " + jp.oleada.ola);
}
// ---- Vida de la abeja entre oleadas (Agustin 19-dic) ----
{
  const B3 = JSON.parse(JSON.stringify(B));
  const jv = gdjs.abeja.crearJuego(B3, null, semilla(5)); jv.avanzar(0.1);
  jv.stats.hp *= 6; jv.abejaHp = jv.stats.hp; // abeja con más vida para llegar al jefe
  let entre = 0, malEntre = 0, jefe = 0, malJefe = 0;
  for (let t = 0; t < 400 && jefe < 2; t += 0.1) {
    const olaAntes = jv.oleada.ola, hpAntes = jv.abejaHp;
    jv.avanzar(0.1);
    if (jv.oleada.ola === olaAntes + 1 && olaAntes >= 1 && jv.oleada.ola <= 4 && hpAntes < jv.stats.hp * 0.99) { entre++; if (jv.abejaHp > hpAntes + jv.stats.hp * 0.05) malEntre++; }
    if (jv.oleada.ola === 5 && olaAntes === 4) { jefe++; if (jv.abejaHp !== jv.stats.hp) malJefe++; }
  }
  check(entre > 0 && malEntre === 0, "entre oleadas de bichos la vida de la abeja no se llena (" + entre + " veces)");
  check(jefe > 0 && malJefe === 0, "antes del jefe la vida de la abeja se llena (" + jefe + " veces)");
}
// ---- Ficha de atributos (como Legend of Mushroom) ----
const conAtr = (cambios, monstruo) => {
  const B2 = JSON.parse(JSON.stringify(B));
  B2.atributos.forEach((a) => { if (cambios[a.codigo] !== undefined) a.abeja = cambios[a.codigo]; if (monstruo && monstruo[a.codigo] !== undefined) a.monstruo = monstruo[a.codigo]; });
  return gdjs.abeja.crearJuego(B2, null, semilla(3));
};
const fa = nuevo();
check(B.atributos.length === 58 && fa.stats.hp === 1080 && fa.stats.atk === 60 && fa.stats.def === 20 && fa.stats.danoCritico === 2 && fa.stats.critico === 0, "abeja nivel 1 = ficha de LoM (1080 / 60 / 20, daño crítico 200 %)");
check(B.atributos.every((a) => fa.stats[a.codigo] !== undefined), "la abeja tiene los 58 atributos de la ficha");
const golpesEn = (jj, seg) => { for (let t = 0; t < seg; t += 0.1) jj.avanzar(0.1); return jj.golpes.filter((x) => x.tipo === "abeja" || x.tipo === "critico").length; };
check(golpesEn(conAtr({ combo: 1 }), 2.05) === 2 * golpesEn(nuevo(3), 2.05), "combo 100 %: cada ataque básico pega 2 veces");
const ev = conAtr({}, { evasion: 1 }); ev.avanzar(1.05);
check(ev.golpes.filter((x) => x.tipo === "abeja" || x.tipo === "critico").length > 0, "los bichos no esquivan aunque la planilla les ponga evasión (Agustin 19-dic: solo daño base)");
{ const mc = conAtr({}, { critico: 1, combo: 1, contraataque: 1, aturdimiento: 1 }); mc.monstruoHp = 1e15; for (let t = 0; t < 6; t += 0.1) mc.avanzar(0.1);
  check(mc.avisos.every((a) => !a.crit && !a.aturde && a.clase !== "combo" && a.clase !== "contra"), "los bichos no hacen crítico, combo, contraataque ni aturden (Agustin 19-dic)"); }
const sinEv = nuevo(3), conEv = conAtr({ evasion: 1 });
sinEv.monstruoHp = conEv.monstruoHp = 1e15; // que la oleada no termine (al empezar otra la abeja se cura)
for (let t = 0; t < 3; t += 0.1) { sinEv.avanzar(0.1); conEv.avanzar(0.1); }
check(conEv.abejaHp === conEv.stats.hp && sinEv.abejaHp < sinEv.stats.hp, "evasión de la abeja 100 %: no recibe daño");
const at = conAtr({ aturdimiento: 1 }); for (let t = 0; t < 3; t += 0.1) at.avanzar(0.1);
check(at.abejaHp === at.stats.hp, "aturdimiento 100 %: el monstruo no llega a pegar");
const bon = conAtr({ bonusAtk: 0.5, bonusHp: 0.1 });
check(Math.abs(bon.stats.atk - 90) < 1e-9 && Math.abs(bon.stats.hp - 1188) < 1e-9, "bonificación de ataque/vida suma % al total");
const jf = conAtr({ danoJefe: 1 }); jf.guardado.etapa = 10; jf.guardado.ola = 5; jf.empezarOleada(); jf.avanzar(1.05);
const jf0 = nuevo(3); jf0.guardado.etapa = 10; jf0.guardado.ola = 5; jf0.empezarOleada(); jf0.avanzar(1.05);
check(Math.abs(jf.golpes[0].dano - 2 * jf0.golpes[0].dano) < 1e-9, "daño a jefe 100 %: pega el doble al jefe");
const rp = conAtr({ resPenetracion: 2000 }), rp0 = nuevo(3);
check(Math.abs(rp.danoRecibido(100) - rp0.danoRecibido(100)) < 1e-9, "resistencia a la penetración no cambia la defensa");

// ---- Auto de la colmena con filtros (como la lámpara de LoM) ----
{
  const au = nuevo(5), aj = au.ajustesAuto();
  const item = function (rareza, codigos) { return { rareza: rareza, extras: codigos.map(function (c) { return { codigo: c, valor: 0.01 }; }) }; };
  check(au.cumpleFiltros(item(0, [])) && aj.cantidad === 1 && !aj.afk, "sin cambiar nada, todo cumple (Cualquiera) y abre 1 a la vez");
  aj.rarezaMinima = 6;
  check(!au.cumpleFiltros(item(5, ["critico"])) && au.cumpleFiltros(item(6, [])), "rareza mínima: Excelente no cumple con 'Épico o mejor'");
  aj.filtros[0].extras = ["critico", "combo"]; aj.filtros[1].extras = ["evasion", ""];
  check(au.cumpleFiltros(item(7, ["combo", "critico"])) && au.cumpleFiltros(item(7, ["evasion"])) && !au.cumpleFiltros(item(7, ["critico"])), "filtros: cumple si tiene los 2 extras de un filtro");
  aj.filtros[1].activo = false;
  check(!au.cumpleFiltros(item(7, ["evasion"])), "un filtro apagado no cuenta");
  aj.filtros[0].activo = false;
  check(au.cumpleFiltros(item(7, [])), "con los 2 filtros apagados solo mira la rareza");
  au.guardado.colmena = 25;
  check(au.colmenasALaVezMaximo() === 3, "colmenas a la vez: 1 + 1 cada 10 niveles de colmena (nivel 25 → 3)");
  // El auto vende lo que no cumple y se frena con lo que cumple
  const at = nuevo(5); at.guardado.taps = 50; at.ajustesAuto().rarezaMinima = 11; at.guardado.autoColmena = true;
  const oro0 = at.guardado.oro; at.avanzar(1.01);
  check(at.guardado.taps === 49 && !at.guardado.itemNuevo && at.guardado.oro > oro0, "el auto vende solo lo que no cumple");
  const af = nuevo(5); af.guardado.taps = 50; af.guardado.autoColmena = true; af.avanzar(1.01);
  check(af.guardado.taps === 49 && !!af.guardado.itemNuevo, "si cumple, el auto se frena y te lo muestra");
  af.avanzar(3);
  check(af.guardado.taps === 49, "frenado no abre más hasta que decidís");
  af.equipar(); af.avanzar(1.01);
  check(af.guardado.taps < 49, "al decidir, sigue");
  // Se frena por rareza aunque no sea mejor que lo puesto (pedido de Agustin 19-dic)
  const ar = nuevo(5); ar.guardado.taps = 50; ar.guardado.autoColmena = true; ar.ajustesAuto().rarezaMinima = 0;
  ar.tocarColmena(); const esp = ar.guardado.itemNuevo.espacio; ar.guardado.itemNuevo.valor = 1e12; ar.equipar();
  for (let i = 0; i < 40 && ar.guardado.taps > 0; i++) { ar.avanzar(1.01); if (ar.guardado.itemNuevo && ar.guardado.itemNuevo.espacio === esp) break; ar.guardado.itemNuevo && ar.descartar(); }
  check(!!ar.guardado.itemNuevo && !ar.itemNuevoEsMejor(), "el auto se frena por rareza aunque el ítem no sea mejor que el puesto");
  // Modo AFK
  const ak = nuevo(5); ak.guardado.taps = 20; ak.ajustesAuto().afk = true;
  const r = ak.procesarAfk(300 + 120 * 5 + 30);
  check(r.abiertos === 5 && ak.guardado.taps === 15 && !ak.guardado.itemNuevo && !ak.ajustesAuto().afk, "AFK: 1 cada 120 s después de 5 min, y se apaga al volver");
  check(ak.procesarAfk(9999) === null, "AFK apagado no hace nada");
}
// ---- Equipo como LoM ----
const eq = nuevo(5);
check([0, 1, 2, 4, 5, 8, 11].map(eq.cantidadExtras).join() === "0,0,1,1,2,3,4", "extras por rareza: 0 hasta Útil, 1 desde Calidad superior … 4 en Exótico");
eq.guardado.taps = 200; let vistos = 0, okItems = true;
for (let i = 0; i < 200; i++) {
  const it = eq.tocarColmena(); if (!it) break; vistos++;
  const fijos = B.equipo[it.espacio].extra ? 1 : 0;
  if (!(it.hp > 0 && it.atk > 0 && it.def > 0) || it.extras.length !== fijos + eq.cantidadExtras(it.rareza)) okItems = false;
  eq.descartar();
}
check(vistos === 200 && okItems, "cada ítem da Vida + ATK + DEF y la cantidad de extras que corresponde");
// Personalidad de cada pieza, extras por pieza, valor al azar y nombres (v1.7)
const sumaEq = function (k) { return B.equipo.reduce(function (a, e) { return a + e[k]; }, 0); };
check(Math.abs(sumaEq("hp") - 810) < 0.01 && Math.abs(sumaEq("atk") - 78) < 0.01 && Math.abs(sumaEq("def") - 32) < 0.01, "el equipo completo suma lo mismo que antes (Vida 810, ATK 78, DEF 32)");
check(B.equipo[0].atk > B.equipo[3].atk && B.equipo[3].hp > B.equipo[0].hp && B.equipo[3].def > B.equipo[0].def, "el Arma da más ATK y la Pechera más Vida y DEF");
check(eq.nombreItem(0, 0) === "Aguijón de Hoja" && eq.nombreItem(0, 3) === "Aguijón de Cera" && eq.nombreItem(4, 6) === "Hombreras de Ámbar" && eq.nombreItem(4, 11) === "Hombreras Reales", "nombres según la rareza (Hoja, Cera, Ámbar, Real)");
const exq = nuevo(5); exq.guardado.colmena = 30; exq.guardado.taps = 400; let okPool = true, okRango = true, conNombre = true;
for (let i = 0; i < 400; i++) {
  const it = exq.tocarColmena(); if (!it) break;
  if (!it.nombre) conNombre = false;
  const pos = B.equipo[it.espacio].extrasPosibles;
  it.extras.forEach(function (x) {
    if (x.codigo === "velItem") return;
    if (pos.indexOf(x.codigo) < 0) okPool = false;
    const max = exq.extraMaximo(x.codigo, it.rareza);
    if (x.valor > max + 1e-12 || x.valor < max * B.parametros.extraMinimo - 1e-12) okRango = false;
  });
  exq.descartar();
}
check(okPool && okRango && conNombre, "cada pieza solo trae sus extras, con valor entre 60 % y 100 %, y tiene nombre");
const ev2 = nuevo(5); ev2.guardado.equipo[0] = { espacio: 0, rareza: 1, nivel: 1, hp: 0, atk: 0, def: 0, extras: [{ codigo: "velItem", valor: 0.11 }], valor: 0 };
ev2.calcularStats();
check(Math.abs(ev2.stats.velocidad - 1.011) < 1e-9, "Arma con Vel. ATK 0,11 → velocidad 1,01 (como la captura de LoM)");
const ev3 = nuevo(5); ev3.guardado.equipo[2] = { espacio: 2, rareza: 5, nivel: 10, hp: 0, atk: 0, def: 0, extras: [{ codigo: "critico", valor: 0.05 }, { codigo: "recuperacion", valor: 0.001 }], valor: 0 };
ev3.calcularStats();
check(Math.abs(ev3.stats.critico - 0.05) < 1e-12 && Math.abs(ev3.stats.recuperacion - 0.001) < 1e-12, "los extras del equipo suman a la ficha (crítico, recuperación)");
const vieja = nuevo(5); vieja.guardado.equipo[0] = { espacio: 0, rareza: 3, nivel: 10, valor: 50 }; vieja.calcularStats();
check(vieja.guardado.equipo[0].hp > 0 && vieja.guardado.equipo[0].atk > 0 && vieja.stats.hp > 1080, "partida vieja: el ítem de un solo stat pasa a Vida + ATK + DEF");

// Poderes y pasivas (estilo "Rey demonio" de LoM, con OK de Macarena)
{
  const pz = nuevo(77);
  check(pz.poder().nombre === "Aguijón de Miel" && pz.poder().dano === 3, "la Abeja empieza con Aguijón de Miel (300 %)");
  pz.guardado.nivel = 30; pz.elegirClase(1); pz.guardado.nivel = 70; pz.elegirCamino(2); pz.calcularStats();
  check(pz.poder().nombre === "Meteoro de Polen Negro" && Math.abs(pz.poder().dano - 21) < 1e-9, "Hechicero Arcano (70): el poder de 50 × 1,5 = 2100 %");
  const ganadas = pz.pasivasGanadas().map((f) => f.nombre).join(",");
  check(ganadas === "Abeja,Abeja Aventurera,Mago,Mago Arcano,Hechicero Arcano", "pasivas ganadas = todas las fases alcanzadas: " + ganadas);
  const sinP = pz.fase().atributos.criticoHab;
  check(Math.abs(pz.stats.criticoHab - (sinP + 0.1 + 0.15)) < 1e-9 && Math.abs(pz.stats.bonusAtk - (0.05 + 0.12)) < 1e-9, "las pasivas se suman (crítico de habilidad +10 % +15 %, ataque +5 % +12 %)");
  // El poder se lanza solo con AUTO y deja al enemigo vulnerable
  pz.guardado.equipados.habilidades = pz.guardado.equipados.habilidades.map(() => -1);
  pz.descansando = 0; pz._timerPoder = pz.poder().espera - 0.01; pz.golpes.length = 0;
  pz.avanzar(0.05);
  check(pz.golpes.some((gp) => gp.tipo === "poder") && pz._vulnerable.resta > 7 && pz._lanzadas === 1, "con AUTO el poder se lanza solo y deja al enemigo vulnerable 8 s");
  pz.guardado.autoHabilidades = false; pz._timerPoder = 0;
  check(!pz.usarPoder(), "sin carga no se puede usar a mano");
  // Escudo: absorbe daño antes que la vida
  pz.escudo = { hp: 1e12, resta: 5 }; const vida = pz.abejaHp;
  for (let i = 0; i < 50; i++) pz.avanzar(0.1);
  check(pz.abejaHp >= vida - 1e-6 && pz.escudo.hp < 1e12, "el escudo absorbe los golpes del monstruo");
  // Pasiva por vida perdida (Sed del abismo, Nigromante 200)
  const pv = nuevo(78); pv.guardado.nivel = 30; pv.elegirClase(1); pv.guardado.nivel = 200; pv.elegirCamino(2); pv.calcularStats();
  const danoLleno = pv.stats.danoHab; pv.abejaHp = pv.stats.hp * 0.55; pv.descansando = 0; pv.avanzar(0.001);
  check(Math.abs(pv.stats.danoHab - danoLleno - 0.03 * 4) < 1e-9, "con 45 % de vida perdida, +3 % × 4 de daño de habilidad");
  // Cada 6 habilidades: escudo del 20 % (Lucifer)
  const lu = nuevo(79); lu.guardado.nivel = 30; lu.elegirClase(1); lu.guardado.nivel = 250; lu.elegirCamino(2); lu.calcularStats();
  check(lu.stats.cadaN.length === 1 && lu.stats.cadaN[0].cada === 6, "Lucifer tiene la pasiva de escudo cada 6 habilidades");
  check(B.personajes.every((p) => p.poder && p.poder.golpes > 0 && p.poder.espera > 0), "los 41 personajes tienen poder");
  check(B.personajes.filter((p) => p.nivel > 1).every((p) => Object.keys(p.efectosPasiva).length > 0), "las 40 fases tienen pasiva con efecto");
}

{ // Misiones (hoja Misiones, como la cadena de LoM)
  check(B.misiones.length === 30, "hay 30 misiones en la hoja Misiones");
  check(B.misiones[0].texto === "Derrotar enemigos x5" && B.misiones[0].premio === "diamantes" && B.misiones[0].premioCantidad === 60, "la 1.ª es Derrotar enemigos x5 → 60 diamantes (como LoM)");
  const m = nuevo(90), g = m.guardado;
  check(m.mision() === B.misiones[0] && m.progresoMision() === 0 && !m.misionCumplida() && m.cobrarMision() === null, "al empezar: misión 1 sin cumplir, no se cobra");
  let t = 0; while (!m.misionCumplida() && t < 120) { m.avanzar(0.1); t += 0.1; }
  const dia = g.diamantes;
  check(m.misionCumplida() && m.progresoMision() === 5, "matando 5 bichos se cumple (" + t.toFixed(1) + " s)");
  check(m.cobrarMision() && g.diamantes === dia + 60 && g.mision === 1, "cobrar da 60 diamantes y pasa a la siguiente");
  check(m.mision().tipo === "colmena" && m.progresoMision() === 0, "Abrir colmena empieza en 0 aunque ya hubiera colmenas abiertas antes");
  g.taps = 1; m.tocarColmena(); m.descartar();
  check(m.misionCumplida(), "abrir 1 colmena la cumple");
  const r = { ticketsCompanero: () => g.tickets.companeros, ticketsHabilidad: () => g.tickets.habilidades, ticketsTiempo: () => g.ticketsTiempo, oro: () => g.oro, diamantes: () => g.diamantes };
  check(Object.keys(r).every((p) => { const a = r[p](); m.darPremio(p, 7); return r[p]() === a + 7; }), "los 5 premios (oro, diamantes y los 3 tickets) se suman bien");
  check(B.misiones.every((x) => r[x.premio]), "todos los premios de la hoja existen");
  // las de total: etapa, nivel de abeja, de colmena y tiradas miran la partida
  g.mision = B.misiones.findIndex((x) => x.tipo === "etapa" && x.cantidad === 9);
  g.etapaMaxima = 8; check(!m.misionCumplida() && m.metaMision() === 1, "Superar Normal 1-9 con 1-8 vencida: falta (0/1)");
  g.etapaMaxima = 9; check(m.misionCumplida(), "con 1-9 vencida se cumple");
  g.mision = B.misiones.findIndex((x) => x.tipo === "nivelAbeja"); g.nivel = 8; check(m.misionCumplida() && m.progresoMision() === 8, "La abeja llega al Nv.8 mira el nivel de la abeja");
  g.mision = B.misiones.findIndex((x) => x.tipo === "tiradasHabilidad"); g.tickets.habilidades = 15; m.sortear("habilidades", 15);
  check(m.misionCumplida(), "Tirada Habilidad Total: 15 se cumple tirando 15");
  // después de la 30 se repiten las del final (como LoM en el nivel 122: "El personaje alcanza el Nv.123"), sin misiones de tienda
  g.mision = B.misiones.length; g.misionRepetida = null; g.nivel = 122;
  const r1 = m.mision();
  check(B.misionesRepetidas[2].paso === 100 && B.misionesRepetidas[3].paso === 100, "repetidas: abrir 100 colmenas y derrotar 100 enemigos");
  check(r1 && r1.texto === "La abeja llega al Nv.123" && r1.premio === "ticketsCompanero" && r1.premioCantidad === 10 && m.progresoMision() === 122 && m.metaMision() === 123, "pasada la 30: La abeja llega al Nv.123 (122/123) → 10 tickets de compañero, como LoM");
  g.nivel = 123; check(m.cobrarMision() && m.mision().tipo === "etapa", "cobrada, sigue Superar etapa");
  g.etapaMaxima = 40; g.misionRepetida = null;
  check(m.mision().texto === "Superar Normal 5-10" && m.metaMision() === 1, "la de etapa pide la etapa entera siguiente (con Normal 4-10 vencida: 5-10): " + m.mision().texto);
  g.etapaMaxima = 43; check(m.mision().texto === "Superar Normal 5-10", "la meta no cambia mientras está la misión");
  g.etapaMaxima = 903; g.misionRepetida = null; check(m.mision().texto === "Superar Infinito 1-10", "con Infinito 1-3 vencida pide Infinito 1-10 (" + m.mision().texto + ")");
  g.misionRepetida = null; g.etapaMaxima = 40; m.mision();
  for (let k = 0; k < 10; k++) { g.etapaMaxima = 1000; g.nivel = 300; g.contadores.colmena = 1e6; g.contadores.enemigos = 1e6; g.misionDesde = 0; m.cobrarMision(); }
  check(m.mision() && !B.misionesRepetidas.some((x) => /tirada/i.test(x.tipo)), "las repetidas no terminan nunca y no tienen tiradas de tienda");
  const viejo = gdjs.abeja.crearJuego(B, { etapa: 5, etapaMaxima: 4, oro: 10, mision: undefined, contadores: undefined }, semilla(3));
  check(viejo.guardado.mision === 0 && viejo.mision() === B.misiones[0], "partida guardada de antes: empieza en la misión 1");
}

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
    for (const tipo of ["companeros", "habilidades"]) while (s.sortear(tipo, 35) || s.sortear(tipo, 15)) {}
    if (t >= marcas[k]) {
      console.log("  " + String(marcas[k] / 60).padStart(4) + " min → etapa " + s.guardado.etapa + " (" + s.oleada.mapa + " " + s.oleada.nivel + "), colmena " + s.guardado.colmena + ", DPS " + s.formato(s.stats.dps));
      k++;
    }
  }
}
{ // Evento de apertura (capturas de LoM de Agustin, con los nombres de nuestras dificultades)
  console.log("Evento de apertura:");
  const e = nuevo(31), g = e.guardado, EV = B.eventoApertura;
  check(EV.length === 58 && EV[0].texto === "Superar Normal 2-5" && EV[0].etapa === 15 && EV[0].premio === "ticketsHabilidad" && EV[0].premioCantidad === 30, "58 premios; el 1.º: Superar Normal 2-5 → 30 tickets de habilidad");
  check(EV.some((x) => x.texto === "Superar Medio 2-10" && x.etapa === 120) && EV.some((x) => x.texto === "Superar Infinito 10-10" && x.etapa === 1000), "Difícil de LoM = Medio, Abismo IV = Infinito");
  check(EV.every((x, i) => i === 0 || x.etapa > EV[i - 1].etapa), "van en orden de etapa");
  check(e.estadoEvento(0) === "falta" && e.cobrarEvento(0) === null, "sin superar la etapa no se cobra");
  g.etapaMaxima = 15; const t = g.tickets.habilidades;
  check(e.estadoEvento(0) === "listo" && e.eventoParaCobrar() === 1 && e.cobrarEvento(0) && g.tickets.habilidades === t + 30, "superada Normal 2-5 se cobra una vez: +30 tickets");
  check(e.estadoEvento(0) === "cobrado" && e.cobrarEvento(0) === null && e.eventoParaCobrar() === 0, "no se cobra dos veces");
  const ahora = 1e12;
  check(e.eventoActivo(ahora) && Math.abs(e.eventoRestante(ahora + 86400000) - 13 * 86400000) < 1, "dura " + B.parametros.eventoAperturaDias + " días desde la primera vez");
  check(!e.eventoActivo(ahora + 14 * 86400000), "pasados los 14 días termina");
}
{ // Mina de las Termitas y Centro de Tecnología (como LoM; números de las hojas Mina y Tecnologia)
  console.log("Mina de las Termitas:");
  const e = nuevo(41), g = e.guardado, P = B.parametros; let reloj = 1e12; e.ahoraMs = () => reloj; const m = e.mina();
  const pasar = (min) => { reloj += min * 60000; e.mina(); };
  check(m.picos === P.picosPorDia && m.vida === 1 && m.cuevas.length === 2 && m.elegida === -1, "arranca con " + m.picos + " picos, vida 100 % y 2 cuevas tapadas");
  check(Math.abs(B.mina.reduce((s, o) => s + o.prob, 0) - 1) < 1e-9, "las 4 opciones suman 100 %");
  const cobrar = (codigo, i) => { m.cuevas = [codigo, codigo]; m.elegida = -1; e.minaElegir(i || 0); return e.minaCobrar(); };
  let o0 = { oro: g.oro, ambar: m.ambar };
  let r = cobrar("soldado");
  check(r.oro > 0 && g.oro - o0.oro === r.oro && Math.abs(m.vida - 0.75) < 1e-9 && m.picos === P.picosPorDia, "Soldado Termita: oro (" + r.oro + ") y quita un cuarto de la vida, no gasta pico");
  r = cobrar("mena");
  check(r.ambar > 0 && m.ambar - o0.ambar === r.ambar && m.picos === P.picosPorDia - B.mina[1].picos && Math.abs(m.vida - 0.75) < 1e-9, "mena: ámbar (" + r.ambar + "), gasta " + B.mina[1].picos + " picos y no quita vida");
  const comp0 = e.guardado.coleccion.companeros.reduce((s, x) => s + x, 0);
  r = cobrar("rey");
  check(r.items.length === 1 && r.items[0].tipo === "companeros" && r.items[0].rareza <= 2 && Math.abs(m.vida - 0.25) < 1e-9 && e.guardado.coleccion.companeros.reduce((s, x) => s + x, 0) === comp0 + 1,
    "Rey Termita: un compañero de rareza baja o media (" + B.rarezasGacha[r.items[0].rareza].nombre + ") y quita la mitad de la vida");
  const taps0 = g.taps; r = cobrar("oso");
  check(r.colmenas > 0 && g.taps - taps0 === r.colmenas && r.items.length === 2 && r.items.every((x) => x.rareza >= 2 && x.rareza <= 4) && Math.abs(m.vida - 0.25) < 1e-9, "Oso Mielero: colmenas, un compañero y una habilidad de rareza media-alta, no quita vida");
  check(!e.minaTerminada() && m.cuevas && m.elegida === -1, "con 25 % de vida todavía se puede seguir");
  r = cobrar("rey");
  check(r && m.vida === 0 && e.minaTerminada() && typeof e.minaElegir(0) === "string", "con 25 % igual se pelea con el Rey y se gana; quedás en 0 y por hoy se terminó");
  pasar(P.minaVidaMinutos - 1); check(m.vida === 0 && Math.round(e.minaFaltaVida()) === 60, "la vida todavía no volvió (falta " + Math.round(e.minaFaltaVida()) + " s)");
  pasar(1); check(Math.abs(m.vida - P.minaVidaRecarga) < 1e-9 && !e.minaTerminada(), "a las " + P.minaVidaMinutos / 60 + " h vuelve " + P.minaVidaRecarga * 100 + " % de vida");
  pasar(P.minaVidaMinutos * 10); check(m.vida === 1 && e.minaFaltaVida() === 0, "con el juego cerrado sigue recargando hasta el 100 % y ahí se frena");
  m.picos = 3; e.mina(); pasar(P.minaPicoMinutos * 2 + 5); check(m.picos === 5 && Math.round(e.minaFaltaPico() / 60) === P.minaPicoMinutos - 5, "1 pico cada " + P.minaPicoMinutos + " min (3 → 5)");
  pasar(60 * 24); check(m.picos === e.minaPicosDia() && e.minaFaltaPico() === 0, "los picos se frenan en el máximo (" + m.picos + ")");
  { // dinamita (Agustin): 3 al empezar, rompe la mena sin gastar picos, 1 gratis cada 24 h hasta el tope de la recarga
    check(m.dinamitas === P.minaDinamitasInicio, "la mina arranca con " + m.dinamitas + " dinamitas");
    const pq = m.picos, d0 = m.dinamitas; m.cuevas = ["mena", "mena"]; m.elegida = -1; e.minaElegir(0); const rd = e.minaCobrar(true);
    check(rd.dinamita && m.picos === pq && m.dinamitas === d0 - 1 && rd.ambar > 0, "la dinamita rompe la mena: da ámbar y no gasta picos");
    m.dinamitas = 0; e.mina(); pasar(P.minaDinamitaHoras * 60 - 1); check(m.dinamitas === 0 && e.minaFaltaDinamita() > 0, "sin dinamitas el reloj corre (falta " + Math.round(e.minaFaltaDinamita()) + " s)");
    pasar(1); check(m.dinamitas === 1, "a las " + P.minaDinamitaHoras + " h vuelve 1 dinamita");
    pasar(60 * 24 * 5); check(m.dinamitas === P.minaDinamitaTope && e.minaFaltaDinamita() === 0, "la recarga gratis se frena en " + P.minaDinamitaTope);
    let ganadas = 0; const N = 2000; for (let k = 0; k < N; k++) { m.vida = 1; const x = cobrar("soldado"); if (x.dinamitaGanada) ganadas++; }
    const ch = B.mina.find((o) => o.codigo === "soldado").dinamita;
    check(Math.abs(ganadas / N - ch) < 0.02, "el Soldado da dinamita a veces (" + (ganadas / N * 100).toFixed(1) + " %, hoja " + ch * 100 + " %)");
    m.dinamitas = 3; m.vida = 1; m.capa = 1;
  }
  m.cuevas = ["soldado", "mena"]; e.minaElegir(0); const v0 = m.vida, ambar0 = m.ambar;
  check(e.minaHuir() && m.elegida === -1 && m.vida === v0 && m.ambar === ambar0, "huir no cuesta nada y salen 2 cuevas nuevas");
  { // profundidad
    check(Math.abs(e.minaMult(5000) - (1 + P.minaPorCapa * (P.minaCapaTope - 1))) < 1e-9 && e.minaMult(5000) === e.minaMult(P.minaCapaTope), "el premio extra se frena en la capa " + P.minaCapaTope + " (+" + Math.round((e.minaMult(5000) - 1) * 100) + " %)");
    m.capa = 7; e.hoy = () => "otro día"; e.mina(); check(m.capa === 7, "la capa no se reinicia: al otro día sigue en la 7"); m.capa = 1;
    const r1 = cobrar("mena"); check(m.capa === 2 && r1.bajo === 1, "picar una mena baja 1 capa");
    const amb1 = r1.ambar; m.capa = 11; const r11 = cobrar("mena");
    check(Math.abs(r11.ambar / amb1 - (1 + 10 * P.minaPorCapa)) < 0.01 && m.capa === 12, "en la capa 11 la mena da " + Math.round(10 * P.minaPorCapa * 100) + " % más (" + amb1 + " → " + r11.ambar + ")");
    m.capa = 10; m.cuevas = ["soldado", "soldado"]; e.minaElegir(0); const h = e.minaHuir();
    check(h.subio >= 1 && h.subio <= 5 && m.capa === 10 - h.subio, "huir sube " + h.subio + " capas");
    m.capa = 1; m.cuevas = ["soldado", "soldado"]; e.minaElegir(0);
    check(e.minaHuir().subio === 0 && m.capa === 1, "en la capa 1 huir no sube más");
    const bajadas = []; for (let k = 0; k < 40; k++) { m.vida = 1; m.capa = 5; const ro = cobrar("oso"); bajadas.push(ro.bajo); }
    check(bajadas.every((b) => b >= 2 && b <= 5) && new Set(bajadas).size >= 3, "el oso baja de golpe 2 a 5 capas (" + [...new Set(bajadas)].sort().join(", ") + ")");
    const rey = e.minaOpcion("rey"), N = P.minaCapasRareza, r1c = e.minaRarezas(rey, 1), r2c = e.minaRarezas(rey, 1 + N), rTope = e.minaRarezas(rey, 1000);
    check(r2c.min === r1c.min + 1 && r2c.max === r1c.max + 1 && rTope.max === rey.rarezaTope && rTope.min === rey.rarezaTope, "Rey: cada " + N + " capas 1 rareza mejor, hasta " + B.rarezasGacha[rey.rarezaTope].nombre);
    m.capa = 1000; m.vida = 1; const rr = cobrar("rey"); check(rr.items[0].rareza === rey.rarezaTope, "muy abajo el Rey da " + B.rarezasGacha[rr.items[0].rareza].nombre);
    m.vida = 1; m.picos = P.picosPorDia;
  }
  m.picos = 1; cobrar("mena");
  check(e.minaTerminada(), "sin picos también se termina");
  { // un mes de mina (elige siempre la izquierda y entra cada 30 minutos, el jugador más atento): cuánto da por día
    const ej = nuevo(77); let rj = 1e12; ej.ahoraMs = () => rj; const mj = ej.mina(); let dias = 30, oro = 0, ambar = 0, comps = 0, habs = 0, vueltas = 0, colm = 0;
    for (let d = 0; d < dias * 48; d++) {
      rj += 30 * 60000; ej.hoy = () => "d" + Math.floor(d / 48); ej.mina(); // cada día vuelve a la capa 1
      while (!ej.minaTerminada()) { ej.minaElegir(0); const x = ej.minaCobrar(); oro += x.oro; ambar += x.ambar; colm += x.colmenas; x.items.forEach((it) => { if (it.tipo === "companeros") comps++; else habs++; }); vueltas++; }
    }
    console.log("    al final del mes: capa " + mj.capa);
    console.log("    por día (promedio de " + dias + "): " + (vueltas / dias).toFixed(1) + " cuevas, " + Math.round(ambar / dias) + " ámbar, " + Math.round(oro / dias) + " oro, " + (colm / dias).toFixed(1) + " colmenas, " + (comps / dias).toFixed(2) + " compañeros, " + (habs / dias).toFixed(2) + " habilidades");
    check(ambar > 0 && vueltas / dias > 4, "un día de mina da varias cuevas");
  }
  const vieja = gdjs.abeja.crearJuego(B, Object.assign(JSON.parse(JSON.stringify(g)), { mina: { filas: [], metros: 3, piquetas: 5, ambar: 1234 } }), semilla(9));
  check(vieja.mina().ambar === 1234 && vieja.mina().picos === P.picosPorDia, "una partida con la mina vieja se queda con su ámbar");
  m.ambar = 0;

  console.log("Centro de Tecnología:");
  const T = e.TECNOLOGIA, t = (n) => T.find((x) => x.n === n);
  const listo = (x) => { const r = e.mejorarTec(x); if (r) return r; e.tecAvanzar(1e9); return ""; }; // paga e investiga hasta el final
  check(T.length === 37 && t(1).efecto.startsWith("Mil Brazos") && t(30).niveles === 40 && t(37).niveles === 999, "37 mejoras con los niveles de las fichas de LoM");
  check(e.tecAbierta(t(1)) && !e.tecAbierta(t(2)) && !e.tecAbierta(t(3)), "solo la primera está abierta");
  m.ambar = 0;
  check(e.mejorarTec(t(1)).includes("ámbar"), "sin ámbar no se mejora");
  m.ambar = 1e12; const vel = e.stats.velocidad;
  check(e.mejorarTec(t(1)) === "" && e.nivelTec(t(1)) === 0 && e.investigando() === t(1), "pagar empieza la investigación (" + Math.round(e.restaTec()) + " s)");
  check(e.mejorarTec(t(1)).includes("investigando"), "una investigación a la vez");
  e.tecAvanzar(e.restaTec() + 1);
  check(e.nivelTec(t(1)) === 1 && !e.investigando() && e.stats.velocidad > vel * 1.14, "terminada: Mil Brazos da Vel. ATK +15 %");
  check(e.tecAbierta(t(2)) && e.tecAbierta(t(3)), "al máximo abre las dos de abajo");
  const hp0 = e.stats.hp; while (listo(t(3)) === "") {}
  check(e.nivelTec(t(3)) === 5 && Math.abs(e.bonosTecnologia().hpBasica - 1) < 1e-9 && e.stats.hp > hp0, "Mejora de Recetas 5/5: Vida básica +100 %");
  const max0 = e.minaPicosDia(); while (listo(t(2)) === "") {} while (listo(t(4)) === "") {}
  check(e.minaPicosDia() === max0 + 2, "Depósito de Cera 2/2: +2 picos máximos en la mina (" + e.minaPicosDia() + ")");
  e.mejorarTec(t(5)); const r1 = e.restaTec(); e.tecAvanzar(1e9);
  while (listo(t(5)) === "") {} while (listo(t(6)) === "") {} while (listo(t(7)) === "") {} while (listo(t(8)) === "") {}
  e.mejorarTec(t(9)); const r9 = e.restaTec(), base9 = t(9).minutos * 60;
  check(Math.abs(r9 - base9 / 1.5) < 1, "Supercerebro 5/5: investiga 50 % más rápido (" + Math.round(r9) + " s en vez de " + base9 + ")");
  e.guardado.diamantes = 1e6; const d = e.diamantesTec();
  check(d > 0 && e.terminarTecYa() === "" && e.nivelTec(t(9)) === 1 && e.guardado.diamantes === 1e6 - d, "terminar ya con " + d + " diamantes");
  for (let k = 0; k < 300; k++) T.forEach((x) => { if (x.niveles < 100) listo(x); });
  check(T.filter((x) => x.niveles < 100).every((x) => e.nivelTec(x) === x.niveles) && e.tecAbierta(t(35)), "se puede completar todo el árbol hasta las de 999");
  check(e.bonosTecnologia().oroExtra > 0.49 && e.bonosTecnologia().velCompaneros > 0.44 && e.bonosTecnologia().danoHab === 0.5, "en línea +50 % oro, compañeros +45 % vel., habilidades +50 % daño");
  const e2 = gdjs.abeja.crearJuego(B, JSON.parse(JSON.stringify(g)), semilla(5));
  check(e2.nivelTec(t(1)) === 1 && e2.nivelTec(t(30)) === 40 && Math.abs(e2.stats.hp / e.stats.hp - 1) < 1e-9 && e2.mina().ambar === m.ambar, "se guarda y se carga");
  const e3 = gdjs.abeja.crearJuego(B, null, semilla(6)), hs = (x) => e3.tiempoTec(x) * e3.velInvestigacion() / 3600;
  e3.tec().niveles[t(30).n] = 10; e3.tec().niveles[t(35).n] = 2; e3.tec().niveles[t(37).n] = 18;
  check(e3.costoTec(t(30)) === 93260 && Math.abs(hs(t(30)) - 66.25) < 0.01, "como LoM: Coraza nivel 10 → 93.260 ámbar y 66:15 h");
  check(Math.abs(hs(t(35)) - 134.5) < 0.2 && Math.abs(hs(t(37)) - 293.5) < 0.3, "como LoM: 134:30 h (nivel 2) y 293:30 h (nivel 18)");
}
{ // Jefe infinito: Escarabajo Infinito (como las Bestias de Lava de LoM)
  console.log("Jefe infinito:");
  const e = nuevo(11), P = B.parametros, x = e.jefeInf();
  check(x.intentos === P.jefeInfIntentos && x.mejorDano === 0, P.jefeInfIntentos + " intentos por día y sin récord");
  check(e.jefeInfVida(1) === P.jefeInfVida && Math.abs(e.jefeInfVida(11) / e.jefeInfVida(10) - (1 + P.jefeInfCrecimiento)) < 1e-3, "cada nivel tiene " + Math.round(P.jefeInfCrecimiento * 100) + " % más vida");
  const v12 = e.jefeInfVida(1) + e.jefeInfVida(2);
  check(e.jefeInfNivel(0).nivel === 1 && e.jefeInfNivel(v12 - 1).nivel === 2 && e.jefeInfNivel(v12).nivel === 3 && e.jefeInfNivel(v12).barra === 0, "al vaciarse la barra sube de nivel");
  const fila = (n) => B.jefeInfinito.filter((r) => n >= r.desde).pop();
  check(e.jefeInfPremios(1).diamantes === fila(1).diamantes && e.jefeInfPremios(7).oro === fila(5).oro && e.jefeInfPremios(500).ambar === fila(500).ambar, "premios según el nivel, igual que la hoja Jefe infinito");
  check(e.jefeInfSuperar() === null, "sin récord no se puede Superar");
  let suma = 0; for (let k = 0; k < 2000; k++) suma += e.jefeInfGolpe(1).dano;
  const dps = e.dpsTotal() * (1 + (e.stats.danoJefe || 0));
  check(Math.abs(suma / 2000 / dps - 1) < 0.05, "los golpes promedian el daño por segundo (" + Math.round(suma / 2000) + " ≈ " + Math.round(dps) + ")");
  const g = e.guardado, antes = { oro: g.oro, d: g.diamantes, t: g.taps, tc: g.tickets.companeros, am: e.mina().ambar };
  const dano = v12 + e.jefeInfVida(3) * 0.5, r = e.jefeInfTerminar(dano), pr = e.jefeInfPremios(3);
  check(r.nivel === 3 && x.intentos === P.jefeInfIntentos - 1 && x.mejorDano === Math.round(dano) && x.mejorNivel === 3, "terminar: gasta 1 intento y guarda el récord (Nv. 3)");
  check(g.oro - antes.oro === pr.oro && g.diamantes - antes.d === pr.diamantes && g.taps - antes.t === pr.colmenas && g.tickets.companeros - antes.tc === pr.ticketsCompanero && e.mina().ambar - antes.am === pr.ambar, "da oro, diamantes, colmenas, tickets y ámbar");
  check(r.items.length === pr.companeros + pr.habilidades && pr.companeros > 0 && r.items.every((it) => e.tiene(it.tipo, it.k)) && r.items.some((it) => it.tipo === "habilidades"), "también da compañeros y habilidades al azar (" + r.items.length + ")");
  check(r.items.every((it) => it.rareza <= P.jefeInfRarezaMax - 1), "sin las últimas rarezas (hasta la rareza " + P.jefeInfRarezaMax + ")");
  e.jefeInfTerminar(10);
  check(x.mejorDano === Math.round(dano) && x.intentos === 0, "un daño más chico no pisa el récord");
  check(e.jefeInfTerminar(1e9) === null && e.jefeInfSuperar() === null, "sin intentos no hay premios");
  e.hoy = () => "mañana";
  check(e.jefeInf().intentos === P.jefeInfIntentos && e.jefeInfSuperar().nivel === 3 && x.intentos === P.jefeInfIntentos - 1, "al día siguiente se reponen y Superar da los premios del récord");
  const e2 = gdjs.abeja.crearJuego(B, JSON.parse(JSON.stringify(g)), semilla(5));
  check(e2.guardado.jefeInfinito.mejorDano === x.mejorDano, "se guarda y se carga");
}
console.log(fallas ? "\n" + fallas + " chequeos fallaron" : "\nTodo OK");
process.exit(fallas ? 1 : 0);
