// =====================================================================
// LÓGICA DEL JUEGO (core loop). No dibuja nada: solo números y reglas.
// 1. La abeja pelea sola contra la oleada (pelea con el monstruo de adelante).
// 2. Al vencerla gana oro y taps de colmena y pasa a la etapa siguiente.
//    Si pierde, vuelve una etapa para seguir juntando oro y taps.
// 3. Cada tap en la colmena da 1 ítem (rareza según el nivel de colmena).
// 4. El ítem se equipa (el viejo se vende) o se descarta por oro.
// 5. El oro mejora la colmena.  6. Cada tap da experiencia: la abeja sube de nivel y a nivel 15 elige clase.
// 7. Los jefes dan tickets y diamantes para las 2 tiendas de sorteo
//    (compañeros y habilidades). Se equipan a mano hasta 5 de cada tipo.
// 8. Habilidades como Legend of Mushroom: 38 habilidades con nombre. Cada una sube de
//    nivel juntando copias y, solo por tenerla, suma posesión a Vida, Ataque y Defensa.
// Todas las fórmulas son las mismas de la planilla de balance.
// =====================================================================
gdjs.abeja = gdjs.abeja || {};
gdjs.abeja.crearJuego = function (B, guardado, aleatorio) {
  const P = B.parametros;
  const azar = aleatorio || Math.random;
  const PAUSA_ENTRE_OLEADAS = 0.6; // segundos de "caminar" entre oleadas
  const ATAQUES_MONSTRUO_POR_SEG = 1;
  const CONSTANTE_DEFENSA = 100; // daño recibido = ATK × 100 / (100 + DEF)

  const j = {
    B: B,
    guardado: Object.assign(
      {
        etapa: 1, etapaMaxima: 0, oro: 0, taps: 0, colmena: 1, clase: 0, nivel: 1, experiencia: 0, autoHabilidades: true, autoColmena: false, equipo: [], itemNuevo: null,
        diamantes: 0,
        ticketsTiempo: P.ticketsTiempoIniciales || 0, // cada uno baja la espera de la mejora de colmena
        colmenaEspera: 0, // segundos que faltan para poder terminar la mejora ya pagada
        tickets: { companeros: P.ticketsIniciales, habilidades: P.ticketsIniciales },
        coleccion: { companeros: B.rarezasGacha.map(function () { return 0; }), habilidades: B.rarezasGacha.map(function () { return 0; }) },
        garantia: { companeros: 0, habilidades: 0 }, // tiradas desde el último Mítico o mejor
        equipados: null, // { companeros: [rareza o -1 por lugar], habilidades: [n° de habilidad o -1 por lugar] }
        misHabilidades: null, // [{ nivel (0 = no la tenés), copias }] una por habilidad de B.habilidades
        tiradas: null,   // { companeros, habilidades }: tiradas hechas en cada tienda (suben su nivel)
      },
      guardado || {}
    ),
    ultimoSorteo: null, // { tipo, cantidad, resultados: [cantidad por rareza] } para la pantalla "Enhorabuena"
    registro: [],
    oleada: null,
    monstruosRestantes: 0,
    monstruoHp: 0,
    abejaHp: 0,
    stats: null,
    descansando: 0,
    _timerAbeja: 0,
    _timerMonstruo: 0,
    _timerCompaneros: 0,
    _timerHabilidades: [],
    _timerAutoColmena: 0,
    golpes: [], // últimos golpes { dano, tipo } para los números de daño de la pantalla
  };
  const g = j.guardado;
  const H = B.habilidades;
  while (g.equipo.length < B.equipo.length) g.equipo.push(null);

  // ------------------------------------------------------------ Oleadas
  j.datosOleada = function (etapa) {
    const mapaIndice = Math.floor((etapa - 1) / 100);
    const nivel = ((etapa - 1) % 100) + 1;
    const ultimo = B.mapas.length - 1;
    let multHp = 1, multAtk = 1, multOro = 1;
    for (let i = 0; i <= mapaIndice; i++) {
      const m = B.mapas[Math.min(i, ultimo)]; // después de Infinito se repite su salto cada 100 niveles
      multHp *= m.saltoHp; multAtk *= m.saltoAtk; multOro *= m.saltoOro;
    }
    const mapa = B.mapas[Math.min(mapaIndice, ultimo)];
    const jefe = nivel % P.jefeCada === 0;
    return {
      etapa: etapa,
      mapa: mapa.nombre,
      nivel: nivel,
      jefe: jefe,
      monstruos: jefe ? 1 : P.monstruosPorOleada,
      hp: P.monstruoHp * Math.pow(1 + P.monstruoHpCrecimiento, nivel - 1) * multHp * (jefe ? P.jefeHp : 1),
      atk: P.monstruoAtk * Math.pow(1 + P.monstruoAtkCrecimiento, nivel - 1) * multAtk * (jefe ? P.jefeAtk : 1),
      oro: Math.round(P.oro * Math.pow(1 + P.oroCrecimiento, nivel - 1) * multOro * (jefe ? P.jefeOro : 1)),
      taps: Math.round(P.taps + P.tapsPorNivel * nivel) + mapa.tapsExtra + (jefe ? P.jefeTaps : 0),
    };
  };

  function empezarOleada() {
    j.oleada = j.datosOleada(g.etapa);
    j.monstruosRestantes = j.oleada.monstruos;
    j.monstruoHp = j.oleada.hp;
    j.abejaHp = j.stats.hp;
    j._timerAbeja = 0;
    j._timerMonstruo = 0;
  }

  j.empezarOleada = empezarOleada; // vuelve a empezar la oleada de la etapa actual

  j.necesitaElegirClase = function () {
    return g.clase === 0 && g.nivel >= P.nivelElegirClase;
  };

  // ------------------------------------------------------------ Nivel de la abeja (solo sube con la colmena)
  j.experienciaParaSubir = function () {
    if (g.nivel >= P.nivelMaximo) return 0;
    return Math.round(P.experienciaBase * Math.pow(1 + P.experienciaCrecimiento, g.nivel - 1));
  };
  j.experienciaPorTap = function () { return P.experienciaPorTap * g.colmena; };
  function ganarExperiencia(xp) {
    if (g.nivel >= P.nivelMaximo) return;
    g.experiencia += xp;
    const antes = g.nivel;
    while (g.nivel < P.nivelMaximo && g.experiencia >= j.experienciaParaSubir()) {
      g.experiencia -= j.experienciaParaSubir();
      g.nivel++;
    }
    if (g.nivel >= P.nivelMaximo) g.experiencia = 0;
    if (g.nivel > antes) {
      const hpAntes = j.stats.hp;
      j.calcularStats();
      j.abejaHp = Math.min(j.stats.hp, j.abejaHp + (j.stats.hp - hpAntes));
      anotar("¡La abeja subió a nivel " + g.nivel + "!");
      if (j.necesitaElegirClase()) anotar("¡Nivel " + P.nivelElegirClase + "! Elegí tu clase.");
    }
  }

  j.danoRecibido = function (atkMonstruo) {
    return (atkMonstruo * CONSTANTE_DEFENSA) / (CONSTANTE_DEFENSA + j.stats.def);
  };

  // Avanza el juego "dt" segundos. Se llama una vez por frame.
  j.avanzar = function (dt) {
    if (j.necesitaElegirClase()) return; // pausa hasta elegir clase
    if (g.colmenaPagada && g.colmenaEspera > 0) g.colmenaEspera = Math.max(0, g.colmenaEspera - dt); // espera de la mejora
    // Auto de la colmena: abre un ítem cada 0,3 s, equipa si es mejor y si no lo descarta
    if (g.autoColmena) {
      j._timerAutoColmena += dt;
      while (j._timerAutoColmena >= 0.3) {
        j._timerAutoColmena -= 0.3;
        if (g.itemNuevo || j.tocarColmena()) { if (j.itemNuevoEsMejor()) j.equipar(); else j.descartar(); }
        if (!j.puedeTocarColmena()) { j._timerAutoColmena = 0; break; }
      }
    }
    if (j.descansando > 0) { j.descansando -= dt; return; }

    // La abeja ataca al monstruo de adelante
    j._timerAbeja += dt;
    const intervaloAbeja = 1 / Math.max(0.01, j.stats.velocidad);
    while (j._timerAbeja >= intervaloAbeja && j.monstruosRestantes > 0) {
      j._timerAbeja -= intervaloAbeja;
      const critico = azar() < j.stats.critico;
      golpear(j.stats.atk * (critico ? j.stats.danoCritico : 1), critico ? "critico" : "abeja");
    }

    // Los compañeros pegan todos juntos, varias veces por segundo
    j._timerCompaneros += dt;
    const intervaloComp = 1 / Math.max(0.01, P.companeroGolpesPorSeg);
    while (j._timerCompaneros >= intervaloComp && j.monstruosRestantes > 0) {
      j._timerCompaneros -= intervaloComp;
      golpear(j.danoCompaneros(), "companero");
    }

    // Habilidades: con AUTO se usan solas cuando termina su enfriamiento; sin AUTO esperan un toque
    const habilidades = g.equipados.habilidades;
    for (let i = 0; i < habilidades.length && j.monstruosRestantes > 0; i++) {
      if (habilidades[i] < 0) continue;
      const enfr = H[habilidades[i]].enfriamiento;
      if (j._timerHabilidades[i] === undefined) j._timerHabilidades[i] = (i * enfr) / habilidades.length;
      j._timerHabilidades[i] += dt;
      if (j._timerHabilidades[i] >= enfr) {
        if (g.autoHabilidades) usarHabilidad(i);
        else j._timerHabilidades[i] = enfr;
      }
    }
    if (j.monstruosRestantes <= 0) return ganarOleada();

    // Solo el monstruo de adelante le pega a la abeja
    j._timerMonstruo += dt;
    const intervaloMonstruo = 1 / ATAQUES_MONSTRUO_POR_SEG;
    while (j._timerMonstruo >= intervaloMonstruo) {
      j._timerMonstruo -= intervaloMonstruo;
      j.abejaHp -= j.danoRecibido(j.oleada.atk);
      if (j.abejaHp <= 0) return perderOleada();
    }
  };

  function usarHabilidad(i) {
    const k = g.equipados.habilidades[i];
    j._timerHabilidades[i] -= H[k].enfriamiento;
    golpear(j.danoHabilidad(k), "habilidad");
  }
  // Carga de la habilidad del lugar i: 0 = recién usada, 1 = lista
  j.cargaHabilidad = function (i) {
    if (g.equipados.habilidades[i] < 0) return 0;
    return Math.min(1, Math.max(0, (j._timerHabilidades[i] || 0) / H[g.equipados.habilidades[i]].enfriamiento));
  };
  // Usar a mano (cuando AUTO está apagado). Devuelve true si se usó.
  j.usarHabilidad = function (i) {
    if (g.equipados.habilidades[i] < 0 || j.cargaHabilidad(i) < 1 || j.monstruosRestantes <= 0 || j.descansando > 0) return false;
    usarHabilidad(i);
    if (j.monstruosRestantes <= 0) ganarOleada();
    return true;
  };

  // Daño al monstruo de adelante (si muere, pasa el siguiente; el daño de más se pierde)
  function golpear(dano, tipo) {
    if (j.monstruosRestantes <= 0) return;
    if (dano <= 0) return;
    j.golpes.push({ dano: dano, tipo: tipo || "abeja" });
    if (j.golpes.length > 30) j.golpes.shift();
    j.monstruoHp -= dano;
    if (j.monstruoHp <= 0) {
      j.monstruosRestantes--;
      j.monstruoHp = j.oleada.hp;
      j._timerMonstruo = 0;
    }
  }

  function ganarOleada() {
    g.oro += j.oleada.oro;
    g.taps += j.oleada.taps;
    if (j.oleada.jefe) {
      g.tickets.companeros += P.ticketsCompaneroJefe;
      g.tickets.habilidades += P.ticketsHabilidadJefe;
      g.diamantes += P.diamantesJefe;
      g.ticketsTiempo = (g.ticketsTiempo || 0) + (P.ticketsTiempoJefe || 0);
    }
    if (g.etapa > g.etapaMaxima) g.etapaMaxima = g.etapa;
    anotar("¡Etapa " + g.etapa + " vencida! +" + j.formato(j.oleada.oro) + " oro, +" + j.oleada.taps + " taps");
    g.etapa++;
    j.descansando = PAUSA_ENTRE_OLEADAS;
    empezarOleada();
  }

  function perderOleada() {
    const tieneTickets = g.tickets.companeros >= P.tiradaChica || g.tickets.habilidades >= P.tiradaChica;
    anotar("La abeja cayó en la etapa " + g.etapa + ". " +
      (tieneTickets ? "¡Usá tus tickets en Compañeros o Habilidades!" : "¡Buscá mejor equipo en la colmena!"));
    if (g.etapa > 1) g.etapa--;
    j.descansando = PAUSA_ENTRE_OLEADAS;
    empezarOleada();
  }

  // ------------------------------------------------------------ Colmena
  j.colmenaAlMaximo = function () { return g.colmena >= P.colmenaNivelMaximo; };
  j.costoMejora = function () {
    return j.colmenaAlMaximo() ? 0 : Math.round(P.colmenaCosto * Math.pow(1 + P.colmenaCostoCrecimiento, g.colmena - 1));
  };
  j.puedeMejorar = function () { return !j.colmenaAlMaximo() && g.oro >= j.costoMejora(); };
  // La mejora se paga en cuotas (como LoM: de 2 a 3 se paga 2 veces); máximo 5 (dato de Macarena)
  j.pagosColmena = function () { return j.colmenaAlMaximo() ? 0 : Math.max(1, (B.pagosColmena && B.pagosColmena[g.colmena - 1]) || 1); };
  j.pagosHechosColmena = function () { return g.colmenaPagada ? j.pagosColmena() : (g.colmenaPagos || 0); };
  j.puedeTocarColmena = function () { return g.taps > 0 && !g.itemNuevo; };
  j.nivelItem = function () { return g.colmena * P.nivelItemPorColmena; };

  // Probabilidad de cada rareza en un nivel de colmena (igual que la hoja Colmena)
  j.probabilidades = function (nivelColmena) {
    // si la planilla trae la tabla por nivel (hoja Colmena), se usa tal cual
    if (B.probColmena && B.probColmena[nivelColmena - 1]) return B.probColmena[nivelColmena - 1].slice();
    const pesos = B.rarezas.map(function (r) {
      if (nivelColmena < r.aparece || nivelColmena >= r.dejaDeSalir) return 0;
      return r.peso * Math.pow(1 + r.cambioPeso, nivelColmena - r.aparece);
    });
    const total = pesos.reduce(function (a, b) { return a + b; }, 0);
    return pesos.map(function (p) { return total > 0 ? p / total : 0; });
  };

  j.valorItem = function (espacio, rareza, nivel) {
    return B.equipo[espacio].base * B.rarezas[rareza].mult * Math.pow(1 + P.itemCrecimiento, nivel - 1);
  };

  j.tocarColmena = function () {
    if (!j.puedeTocarColmena()) return null;
    g.taps--;
    ganarExperiencia(j.experienciaPorTap());
    const prob = j.probabilidades(g.colmena);
    let tirada = azar(), acumulado = 0, rareza = 0;
    for (let i = 0; i < prob.length; i++) {
      if (prob[i] <= 0) continue;
      rareza = i;
      acumulado += prob[i];
      if (tirada < acumulado) break;
    }
    const espacio = Math.floor(azar() * B.equipo.length);
    const nivel = j.nivelItem();
    g.itemNuevo = { espacio: espacio, rareza: rareza, nivel: nivel, valor: j.valorItem(espacio, rareza, nivel) };
    return g.itemNuevo;
  };

  j.oroAlDescartar = function (item) { return item ? B.rarezas[item.rareza].oroDescartar : 0; };

  j.itemNuevoEsMejor = function () {
    const n = g.itemNuevo;
    if (!n) return false;
    const actual = g.equipo[n.espacio];
    return !actual || n.valor > actual.valor;
  };

  // Equipa el ítem nuevo. El que estaba en ese espacio se vende por oro.
  j.equipar = function () {
    const n = g.itemNuevo;
    if (!n) return;
    const viejo = g.equipo[n.espacio];
    if (viejo) g.oro += j.oroAlDescartar(viejo);
    g.equipo[n.espacio] = n;
    g.itemNuevo = null;
    const hpAntes = j.stats.hp;
    j.calcularStats();
    j.abejaHp = Math.min(j.stats.hp, j.abejaHp + (j.stats.hp - hpAntes));
  };

  j.descartar = function () {
    const n = g.itemNuevo;
    if (!n) return;
    g.oro += j.oroAlDescartar(n);
    g.itemNuevo = null;
  };

  j.mejorarColmena = function () { // paga todas las cuotas que faltan y sube ya (lo usa la simulación)
    if (g.colmenaPagada) return j.terminarMejoraColmena();
    const faltan = j.pagosColmena() - (g.colmenaPagos || 0);
    if (j.colmenaAlMaximo() || g.oro < j.costoMejora() * faltan) return false;
    g.oro -= j.costoMejora() * faltan;
    g.colmenaPagos = 0;
    g.colmena++;
    anotar("¡Colmena mejorada a nivel " + g.colmena + "!");
    return true;
  };
  // Ventana "Mejora de Colmena" (como la lámpara de LoM): primero se paga con "Comprar"
  // (la barra se llena) y después el botón "Mejorar" sube el nivel.
  j.mejoraColmenaPagada = function () { return !!g.colmenaPagada; };
  // Espera (en minutos) para subir la colmena AL nivel indicado
  j.minutosEsperaColmena = function (nivelDestino) {
    return (B.esperaColmena && B.esperaColmena[nivelDestino - 1]) || 0; // tabla de la hoja Colmena (dato de Macarena)
  };
  j.esperaColmena = function () { return g.colmenaPagada ? Math.max(0, g.colmenaEspera || 0) : 0; }; // segundos que faltan
  j.mejoraColmenaLista = function () { return !!g.colmenaPagada && j.esperaColmena() <= 0; };
  j.pagarMejoraColmena = function () {
    if (g.colmenaPagada || !j.puedeMejorar()) return false;
    g.oro -= j.costoMejora(); // una cuota
    g.colmenaPagos = (g.colmenaPagos || 0) + 1;
    if (g.colmenaPagos >= j.pagosColmena()) { // última cuota: empieza la espera
      g.colmenaPagos = 0;
      g.colmenaPagada = true;
      g.colmenaEspera = j.minutosEsperaColmena(g.colmena + 1) * 60;
    }
    return true;
  };
  // Ticket de tiempo: baja la espera (5 min cada uno)
  j.usarTicketTiempo = function () {
    if (!g.colmenaPagada || j.esperaColmena() <= 0 || !(g.ticketsTiempo > 0)) return false;
    g.ticketsTiempo--;
    g.colmenaEspera = Math.max(0, g.colmenaEspera - (P.minutosPorTicketTiempo || 5) * 60);
    return true;
  };
  // Terminar la espera ya, pagando diamantes por cada minuto que falta
  j.diamantesParaTerminar = function () { return Math.ceil(j.esperaColmena() / 60) * (P.diamantesPorMinuto || 1); };
  j.terminarEsperaConDiamantes = function () {
    const costo = j.diamantesParaTerminar();
    if (j.esperaColmena() <= 0 || g.diamantes < costo) return false;
    g.diamantes -= costo;
    g.colmenaEspera = 0;
    return true;
  };
  j.terminarMejoraColmena = function () {
    if (!j.mejoraColmenaLista()) return false;
    g.colmenaPagada = false;
    g.colmena++;
    anotar("¡Colmena mejorada a nivel " + g.colmena + "!");
    return true;
  };

  // ------------------------------------------------------------ Compañeros y habilidades
  // tipo = "companeros" o "habilidades"

  j.lugares = function (tipo) { return tipo === "companeros" ? P.companerosEquipados : P.habilidadesEquipadas; };

  // Rarezas equipadas (sin los lugares vacíos)
  j.equipados = function (tipo) {
    return g.equipados[tipo].filter(function (r) { return r >= 0; });
  };

  // Cuántos de una rareza tenés sin equipar.
  // En habilidades, "rareza" es el n° de habilidad: 1 si la tenés y no está equipada.
  j.libres = function (tipo, rareza) {
    if (tipo === "habilidades") return j.tieneHabilidad(rareza) && g.equipados.habilidades.indexOf(rareza) < 0 ? 1 : 0;
    const usados = g.equipados[tipo].filter(function (r) { return r === rareza; }).length;
    return g.coleccion[tipo][rareza] - usados;
  };

  // Equipa uno de esa rareza en el primer lugar vacío. false si no hay lugar o no te quedan libres.
  j.equiparGacha = function (tipo, rareza) {
    const lugar = g.equipados[tipo].indexOf(-1);
    if (lugar < 0 || j.libres(tipo, rareza) <= 0) return false;
    g.equipados[tipo][lugar] = rareza;
    if (tipo === "habilidades") j._timerHabilidades[lugar] = 0;
    return true;
  };

  // Saca el que está en ese lugar
  j.quitarGacha = function (tipo, lugar) {
    if (g.equipados[tipo][lugar] === undefined || g.equipados[tipo][lugar] < 0) return false;
    g.equipados[tipo][lugar] = -1;
    return true;
  };

  // Llena los lugares vacíos con los mejores que tengas libres
  j.rellenarVacios = function (tipo) {
    if (tipo === "habilidades") {
      j.habilidadesPorPoder().forEach(function (k) { j.equiparGacha(tipo, k); });
      return;
    }
    for (let r = B.rarezasGacha.length - 1; r >= 0; r--) {
      while (j.libres(tipo, r) > 0 && j.equiparGacha(tipo, r)) {}
    }
  };

  // Saca todo y equipa los mejores
  j.equiparMejores = function (tipo) {
    g.equipados[tipo] = g.equipados[tipo].map(function () { return -1; });
    j.rellenarVacios(tipo);
  };

  // Daño de un golpe de todos los compañeros juntos
  j.danoCompaneros = function () {
    return j.equipados("companeros").reduce(function (suma, r) {
      return suma + P.companeroDano * B.rarezasGacha[r].mult * j.stats.atk;
    }, 0);
  };

  j.dpsCompaneros = function () { return j.danoCompaneros() * P.companeroGolpesPorSeg; };
  j.dpsHabilidades = function () {
    return j.equipados("habilidades").reduce(function (suma, k) { return suma + j.dpsHabilidad(k); }, 0);
  };

  // ---- Habilidades (como Legend of Mushroom) ----
  j.miHabilidad = function (k) { return g.misHabilidades[k]; };
  j.tieneHabilidad = function (k) { return !!g.misHabilidades[k] && g.misHabilidades[k].nivel > 0; };
  j.nivelHabilidad = function (k) { return g.misHabilidades[k] ? g.misHabilidades[k].nivel : 0; };
  // Copias que pide para subir al siguiente nivel (nivel 0 = no la tenés: pide 1)
  j.copiasParaSubir = function (k) {
    const n = j.nivelHabilidad(k);
    return n === 0 ? 1 : P.habilidadCopiasBase + (n - 1);
  };
  j.habilidadAlMaximo = function (k) { return j.nivelHabilidad(k) >= H[k].nivelMaximo; };
  j.puedeSubirHabilidad = function (k) { return j.tieneHabilidad(k) && !j.habilidadAlMaximo(k) && g.misHabilidades[k].copias >= j.copiasParaSubir(k); };
  // Daño de un uso (× ATK actual). Si no la tenés, como si fuera nivel 1.
  j.danoHabilidad = function (k, nivel) {
    const n = nivel || Math.max(1, j.nivelHabilidad(k));
    return H[k].dano * (1 + P.habilidadDanoPorNivel * (n - 1)) * j.stats.atk;
  };
  j.dpsHabilidad = function (k) { return j.danoHabilidad(k) / H[k].enfriamiento; };
  // Posesión total: suma de (posesión × nivel) de todas las que tenés. 0.08 = +8 %
  j.posesionTotal = function () {
    let total = 0;
    for (let k = 0; k < H.length; k++) total += H[k].posesion * j.nivelHabilidad(k);
    return total;
  };
  // Las que tenés, de más fuerte a más débil (daño por segundo)
  j.habilidadesPorPoder = function () {
    const tengo = [];
    for (let k = 0; k < H.length; k++) if (j.tieneHabilidad(k)) tengo.push(k);
    return tengo.sort(function (a, b) { return j.dpsHabilidad(b) - j.dpsHabilidad(a) || b - a; });
  };
  // Recibir una copia: la primera la desbloquea (nivel 1); las demás se juntan para subir
  function recibirHabilidad(k) {
    const m = g.misHabilidades[k];
    if (m.nivel === 0) m.nivel = 1; else m.copias++;
  }
  // Sube un nivel gastando copias
  j.subirHabilidad = function (k) {
    if (!j.puedeSubirHabilidad(k)) return false;
    const m = g.misHabilidades[k];
    m.copias -= j.copiasParaSubir(k);
    m.nivel++;
    j.calcularStats();
    return true;
  };
  // "Mejora automática": sube todo lo que se pueda. Devuelve cuántos niveles subió.
  j.subirTodas = function () {
    let subidas = 0;
    for (let k = 0; k < H.length; k++) while (j.subirHabilidad(k)) subidas++;
    return subidas;
  };
  // Una habilidad al azar de esa rareza
  function habilidadDeRareza(r) {
    const lista = [];
    for (let k = 0; k < H.length; k++) if (H[k].rareza === r) lista.push(k);
    return lista.length ? lista[Math.floor(azar() * lista.length) % lista.length] : -1;
  }
  j.dpsTotal = function () { return j.stats.dps + j.dpsCompaneros() + j.dpsHabilidades(); };

  // Precio de una tirada. repetida = tirada grande repetida desde la pantalla de resultados.
  j.precioSorteo = function (cantidad, repetida) {
    const grande = cantidad === P.tiradaGrande;
    return {
      tickets: grande ? (repetida ? P.tiradaGrandeRepetidaTickets : P.tiradaGrande) : P.tiradaChica,
      diamantes: grande ? P.tiradaGrandeDiamantes : P.tiradaChicaDiamantes,
    };
  };

  // Con qué se paga: primero tickets; si no alcanzan, diamantes. null = no alcanza.
  j.comoPagar = function (tipo, cantidad, repetida) {
    const precio = j.precioSorteo(cantidad, repetida);
    if (g.tickets[tipo] >= precio.tickets) return { moneda: "tickets", precio: precio.tickets };
    if (g.diamantes >= precio.diamantes) return { moneda: "diamantes", precio: precio.diamantes };
    return null;
  };

  // ---- Nivel de cada tienda: sube con las tiradas hechas en esa tienda ----
  j.nivelTienda = function (tipo) {
    const niveles = B.nivelesTienda[tipo];
    let n = niveles[0];
    for (let i = 0; i < niveles.length; i++) if (g.tiradas[tipo] >= niveles[i].tiradas) n = niveles[i];
    return n;
  };
  // Siguiente nivel (o null si está al máximo)
  j.siguienteNivelTienda = function (tipo) {
    const actual = j.nivelTienda(tipo);
    return B.nivelesTienda[tipo].filter(function (n) { return n.nivel === actual.nivel + 1; })[0] || null;
  };

  function sortearUna(tipo) {
    const prob = j.nivelTienda(tipo).prob;
    g.tiradas[tipo]++;
    g.garantia[tipo]++;
    // Garantía: Mítico o mejor; si el nivel de la tienda todavía no da Mítico, la mejor rareza que da
    let mejorPosible = 0;
    for (let i = 0; i < prob.length; i++) if (prob[i] > 0) mejorPosible = i;
    const MITICO = 3; // índice de Mítico en rarezasGacha
    const piso = Math.min(MITICO, mejorPosible);
    const garantizada = g.garantia[tipo] >= P.garantiaCada;
    let total = 0;
    for (let i = 0; i < prob.length; i++) if (!garantizada || i >= piso) total += prob[i];
    let tirada = azar() * total, rareza = mejorPosible;
    for (let i = 0; i < prob.length; i++) {
      if (garantizada && i < piso) continue;
      if (prob[i] <= 0) continue;
      if (tirada < prob[i]) { rareza = i; break; }
      tirada -= prob[i];
    }
    if (rareza >= piso && garantizada || rareza >= MITICO) g.garantia[tipo] = 0;
    return rareza;
  }

  // Hace una tirada de 15 o 35. Devuelve los resultados o null si no alcanza.
  // moneda (opcional): "tickets" o "diamantes" para pagar sí o sí con esa (botones separados de la Tienda)
  j.sortear = function (tipo, cantidad, repetida, moneda) {
    let pago = j.comoPagar(tipo, cantidad, repetida);
    if (moneda) {
      const precio = j.precioSorteo(cantidad, repetida)[moneda];
      pago = (moneda === "tickets" ? g.tickets[tipo] : g.diamantes) >= precio ? { moneda: moneda, precio: precio } : null;
    }
    if (!pago) return null;
    if (pago.moneda === "tickets") g.tickets[tipo] -= pago.precio;
    else g.diamantes -= pago.precio;
    const resultados = B.rarezasGacha.map(function () { return 0; });
    const nivelAntes = j.nivelTienda(tipo).nivel;
    const nuevas = [];
    for (let k = 0; k < cantidad; k++) {
      const r = sortearUna(tipo);
      resultados[r]++;
      g.coleccion[tipo][r]++;
      if (tipo === "habilidades") {
        const h = habilidadDeRareza(r);
        if (h >= 0) { if (!j.tieneHabilidad(h)) nuevas.push(h); recibirHabilidad(h); }
      }
    }
    const nivelDespues = j.nivelTienda(tipo).nivel;
    j.ultimoSorteo = { tipo: tipo, cantidad: cantidad, resultados: resultados, subioA: nivelDespues > nivelAntes ? nivelDespues : 0, nuevas: nuevas };
    j.rellenarVacios(tipo); // si tenías lugares vacíos, se llenan solos con lo mejor que salió
    if (tipo === "habilidades") j.calcularStats(); // la posesión suma Vida, Ataque y Defensa
    return resultados;
  };

  // ------------------------------------------------------------ Clase y stats
  j.clase = function () { return B.clases[Math.min(g.clase, B.clases.length - 1)]; };

  // 1 = Mago, 2 = Arquero, 3 = Espadachín. Se elige una sola vez.
  j.elegirClase = function (indice) {
    if (!j.necesitaElegirClase() || indice <= 0 || indice >= B.clases.length) return false;
    g.clase = indice;
    j.calcularStats();
    j.abejaHp = j.stats.hp;
    anotar("¡Ahora sos " + B.clases[indice].nombre + "!");
    return true;
  };

  // Apariencia de la abeja según nivel y clase (dato de Macarena):
  // "base" hasta elegir clase; después <clase>_15, <clase>_30 y <clase>_70 (abeja reina).
  j.skinAbeja = function () {
    if (g.clase === 0) return "base";
    const clase = ["", "mago", "arquero", "espadachin"][g.clase];
    return clase + "_" + (g.nivel >= 70 ? 70 : g.nivel >= 30 ? 30 : 15);
  };

  // Supuesto: la clase y el nivel multiplican el total (base + equipo).
  j.calcularStats = function () {
    let hp = P.abejaHp, atk = P.abejaAtk, def = P.abejaDef;
    for (let i = 0; i < g.equipo.length; i++) {
      const it = g.equipo[i];
      if (!it) continue;
      const stat = B.equipo[i].stat;
      if (stat === "ATK") atk += it.valor;
      else if (stat === "HP") hp += it.valor;
      else if (stat === "DEF") def += it.valor;
    }
    // Posesión de habilidades: suma % a Vida, Ataque y Defensa (como el nivel)
    const c = j.clase(), n = (1 + (g.nivel - 1) * P.nivelBonus) * (1 + j.posesionTotal());
    j.stats = {
      hp: hp * c.hp * n,
      atk: atk * c.atk * n,
      def: def * c.def * n,
      velocidad: P.abejaVelocidad * c.velocidad,
      critico: P.abejaCritico + c.critico,
      danoCritico: P.abejaDanoCritico + c.danoCritico,
    };
    j.stats.dps = j.stats.atk * j.stats.velocidad * (1 + j.stats.critico * (j.stats.danoCritico - 1));
  };

  // ------------------------------------------------------------ Utilidades
  function anotar(texto) {
    j.registro.push(texto);
    if (j.registro.length > 5) j.registro.shift();
  }

  // Números cortos: 1234 → "1,2K", 5600000 → "5,6M"
  j.formato = function (n) {
    const sufijos = ["", "K", "M", "B", "T", "aa", "ab", "ac", "ad", "ae"];
    let i = 0;
    while (Math.abs(n) >= 1000 && i < sufijos.length - 1) { n /= 1000; i++; }
    const s = i === 0 ? String(Math.floor(n)) : n < 10 ? n.toFixed(1) : String(Math.floor(n));
    return s.replace(".", ",") + sufijos[i];
  };

  // Partidas guardadas antes de los niveles de tienda: las tiradas hechas = lo que tenés
  if (!g.tiradas) {
    const suma = function (l) { return l.reduce(function (a, b) { return a + b; }, 0); };
    g.tiradas = { companeros: suma(g.coleccion.companeros), habilidades: suma(g.coleccion.habilidades) };
  }

  // Habilidades con nombre. Partidas guardadas antes: las copias por rareza se reparten
  // entre las habilidades de esa rareza (una por vez, en orden) y se equipan las mejores.
  if (!g.misHabilidades) {
    g.misHabilidades = H.map(function () { return { nivel: 0, copias: 0 }; });
    const viejas = (g.coleccion && g.coleccion.habilidades) || [];
    for (let r = 0; r < viejas.length; r++) {
      const lista = [];
      for (let k = 0; k < H.length; k++) if (H[k].rareza === r) lista.push(k);
      for (let c = 0; c < viejas[r] && lista.length; c++) recibirHabilidad(lista[c % lista.length]);
    }
    j.calcularStats();
    if (g.equipados) { g.equipados.habilidades = g.equipados.habilidades.map(function () { return -1; }); j.rellenarVacios("habilidades"); }
  }
  while (g.misHabilidades.length < H.length) g.misHabilidades.push({ nivel: 0, copias: 0 });
  j.calcularStats();

  // Partidas guardadas antes de poder equipar a mano: se equipan los mejores
  if (!g.equipados) {
    g.equipados = {
      companeros: Array(j.lugares("companeros")).fill(-1),
      habilidades: Array(j.lugares("habilidades")).fill(-1),
    };
    j.equiparMejores("companeros");
    j.equiparMejores("habilidades");
  }

  j.calcularStats();
  empezarOleada();
  return j;
};
