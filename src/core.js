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
// 9. Compañeros como Legend of Mushroom: 61 compañeros con nombre, raza y efecto de despliegue.
//    Fragmentos: el 1° desbloquea, los demás suben de nivel; al máximo, 3 iguales → síntesis.
//    5 lugares que se abren con la fase. Efectos de la misma raza no se suman (vale el de mayor rareza).
// Todas las fórmulas son las mismas de la planilla de balance.
// =====================================================================
gdjs.abeja = gdjs.abeja || {};
gdjs.abeja.crearJuego = function (B, guardado, aleatorio) {
  const P = B.parametros;
  const azar = aleatorio || Math.random;
  const PAUSA_ENTRE_OLEADAS = 1.5; // segundos de "caminar" entre oleadas (el fondo se mueve y la abeja da pasitos)
  const CONSTANTE_DEFENSA = P.constanteDefensa || 100; // daño recibido = ATK × K / (K + DEF)
  // Ficha "Detalles de Atributo" (como Legend of Mushroom): valores base de la abeja y del monstruo
  const ATR = B.atributos || [];
  const MONSTRUO = {}; // atributos del monstruo (Vida y ATK salen de la oleada)
  ATR.forEach(function (a) { MONSTRUO[a.codigo] = a.monstruo; });
  if (MONSTRUO.velocidad === undefined) MONSTRUO.velocidad = 1;
  if (MONSTRUO.danoCritico === undefined) MONSTRUO.danoCritico = 2;
  const DURACION_DERRIBO = 0.5;      // dato del Consejo de LoM
  const ESCUDO_PASIVA = 5;           // segundos que dura el escudo de las pasivas "cada N habilidades" (como LoM)
  // Cómo pega cada habilidad según su ficha de LoM (tabla habilidades_legend_of_mushroom.xlsx): golpes = varios seguidos;
  // seg = dura esos segundos y pega porSeg veces por segundo (el daño de la planilla es el total)
  const FORMA_HAB = {
    "Doble Aguijón": { golpes: 2 }, "Ráfaga de Polen": { golpes: 5 }, "Lluvia de Panales": { golpes: 5 }, "Castañas Espinosas": { golpes: 3 },
    "Charco de Miel": { seg: 5 }, "Granizo de Cera": { seg: 5 }, "Enjambre de Obreras": { seg: 5 }, "Avispas Aliadas": { seg: 5 },
    "Guardia de Zánganos": { seg: 10, porSeg: 3 }, // fantasmas con velocidad de ataque 3, 148 % por golpe, 10 s (44,4 = 1,48 × 30)
  };
  // Habilidades de ÁREA (como LoM: "en área", "a los objetivos a su alcance"; decidido con Macarena 15-dic):
  // pegan a todos los bichos de la tanda que están en pantalla (2 y después 3; el jefe va solo)
  const AREA_HAB = ["Gota de Miel Gigante", "Charco de Miel", "Granizo de Cera", "Trampa de Cera", "Enjambre de Obreras", "Lluvia de Panales",
    "Raíces de Flor", "Néctar Pegajoso", "Avispas Aliadas", "Estrellas de Miel", "Llamado de la Colmena", "Castañas Espinosas", "Cardo Punzante",
    "Zumbido Ensordecedor", "Moneda de Miel", "Chorro de Rocío", "Polen Dormilón", "Humo del Apicultor", "Tornado de Alas"];
  const TANDAS = [3, 3, 2]; // los 8 menores salen en 3 tandas: 3, 3 y 2 (igual que la pantalla; Agustin 18-dic pidió más bichos; antes 2 y 3). Más de 3 a la vez matan a la abeja en Normal 1-1
  const EN_TANDAS = TANDAS.reduce(function (a, b) { return a + b; }, 0);
  const DURAN_PRIMERO = 0.6; // el primer golpe de las que duran sale cuando llega la animación
  const CLON_SEG = 10, CLON_BASICO = 0.1, CLON_VIDA = 0.3; // Abeja Espejo (LoM "Ataque Clon"): clon 10 s; cada básico del clon = 10 % del daño de la habilidad (20 → 200 % en nivel 1, sube con el nivel)
  const DURACION_ATURDIMIENTO = 1;   // supuesto mío (LoM no lo dice)
  const POR_PUNTO = 0.0001;          // perforar, bloqueo, inspiración y resistencia de compañero: 0,01 % por punto
  const TOPE_PUNTOS = 0.5;           // ... hasta 50 %
  const PENETRACION_CADA = 1000;     // penetración: cada 1000 puntos de diferencia, +10 % (o ×0,9 recibido)

  const j = {
    B: B,
    guardado: Object.assign(
      {
        etapa: 1, ola: 1, farmeo: false, etapaMaxima: 0, oro: 0, taps: 0, colmena: 1, clase: 0, camino: 0, nivel: 1, experiencia: 0, autoHabilidades: true, autoColmena: false, equipo: [], itemNuevo: null,
        diamantes: 0,
        ticketsTiempo: P.ticketsTiempoIniciales || 0, // cada uno baja la espera de la mejora de colmena
        colmenaEspera: 0, // segundos que faltan para poder terminar la mejora ya pagada
        tickets: { companeros: P.ticketsIniciales, habilidades: P.ticketsIniciales },
        coleccion: { companeros: B.rarezasGacha.map(function () { return 0; }), habilidades: B.rarezasGacha.map(function () { return 0; }) },
        garantia: { companeros: 0, habilidades: 0 }, // tiradas desde el último Mítico o mejor
        equipados: null, // { companeros: [rareza o -1 por lugar], habilidades: [n° de habilidad o -1 por lugar] }
        misHabilidades: null, // [{ nivel (0 = no la tenés), copias }] una por habilidad de B.habilidades
        misCompaneros: null,  // [{ nivel (0 = no lo tenés), copias }] uno por compañero de B.companeros (copias = fragmentos)
        tiradas: null,   // { companeros, habilidades }: tiradas hechas en cada tienda (suben su nivel)
        eventoInicio: 0, eventoCobrados: [], // evento de apertura: cuándo empezó (ms) y qué premios ya se cobraron
        mision: 0,       // n° de la misión actual de la cadena (hoja Misiones)
        misionRepetida: null, // pasada la última: la misión repetida en curso, con su meta fija (ej. Nv.123)
        misionDesde: 0,  // cuánto marcaba su contador cuando empezó (las "xN" cuentan desde ahí)
        contadores: {},  // { enemigos, colmena, mejorarHabilidad, mejorarCompanero }: totales de toda la partida
        mina: null,      // Mina de las Termitas: { ambar, dia, picos, vida, cuevas, elegida }
        tecnologia: null, // Centro de Tecnología: { niveles: { n° de la mejora: nivel } }
        jefeInfinito: null, // Escarabajo Infinito: { dia, intentos, mejorDano, mejorNivel }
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
    _timerCompaneros: [],
    _basicos: 0,          // ataques básicos seguidos (para el efecto "cada 3 ataques")
    _escudoUsado: false,  // el escudo de Bicho Bolita sale 1 vez por oleada
    _timerHabilidades: [],
    _timerPoder: 0,       // carga del poder de la clase (habilidad activa)
    _lanzadas: 0,         // habilidades lanzadas (poder + gacha), para las pasivas "cada N habilidades"
    _buffs: [],           // efectos con duración del poder: { codigo, valor, resta }
    _lento: { valor: 0, resta: 0 },      // el monstruo pega más lento
    _vulnerable: { valor: 0, resta: 0 }, // el monstruo recibe más daño de habilidades
    escudo: { hp: 0, resta: 0 },         // escudo de la abeja (absorbe daño)
    _tramoVida: 0,        // tramos de 10 % de vida perdida (para las pasivas "por cada 10 % de vida perdida")
    _timerAutoColmena: 0,
    golpes: [], // últimos golpes { dano, tipo } para los números de daño de la pantalla
    lanzamientos: [], // habilidades y poderes recién lanzados { id, hab (n° de B.habilidades) o poder (nombre) }: la pantalla los anima
    clon: { resta: 0, dano: 0, hp: 0, hpMax: 0, escudo: 0, escudoResta: 0 },
    _duran: [], // habilidades que pegan durante unos segundos (trampas, rocas, invocaciones): { resta, cada, timer, dano } // Abeja Espejo: clon que pega con ataques básicos (como el "Ataque Clon" de LoM)
    _idLanz: 0, _lanzActual: 0, // los golpes de un lanzamiento llevan su id (golpe.lanz) para salir cuando llega la animación
  };
  const g = j.guardado;
  const H = B.habilidades;
  const CP = B.companeros || [], RZ = B.razasCompaneros || [];
  const LISTA = { habilidades: H, companeros: CP };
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
      mapaNumero: Math.min(mapaIndice, ultimo) + 1, // 1 Normal … 10 Infinito
      nivel: nivel,
      jefe: jefe,
      monstruos: jefe ? 1 : P.monstruosPorOleada,
      hp: P.monstruoHp * Math.pow(1 + P.monstruoHpCrecimiento, nivel - 1) * multHp * (jefe ? P.jefeHp : 1),
      atk: P.monstruoAtk * Math.pow(1 + P.monstruoAtkCrecimiento, nivel - 1) * multAtk * (jefe ? P.jefeAtk : 1),
      oro: Math.round(P.oro * Math.pow(1 + P.oroCrecimiento, nivel - 1) * multOro * (jefe ? P.jefeOro : 1)),
      taps: Math.round(P.taps + P.tapsPorNivel * nivel) + mapa.tapsExtra + (jefe ? P.jefeTaps : 0),
    };
  };

  // Cada etapa (Normal 1-1, 1-2 … 10-10) tiene 5 oleadas: 4 de bichos menores (5 cada una, salen 2 y después 3)
  // y la 5.ª con el jefe (pedido de Macarena, 14-dic). "Grupo" = primer número (1..10): elige fondo, bicho menor y jefe.
  const OLAS_POR_ETAPA = 5;
  // Colmenas por oleada de bichos: 1, 2 o 3 con estas probabilidades (supuesto mío, promedio 1,5); el jefe da 3.
  const PROB_COLMENAS = [0.6, 0.3, 0.1], COLMENAS_JEFE = 3;
  const TIEMPO_JEFE = 40; // segundos para vencer al jefe (dato de Macarena)
  j.tiempoJefeTotal = TIEMPO_JEFE;
  // Supuestos míos (ajustables): vida de cada bicho menor y del jefe de etapa contra la vida de la planilla;
  // el jefe de X-10 es el jefe de siempre (vida ×jefeHp, oro ×jefeOro, tickets y diamantes).
  const HP_MENOR = 0.2, HP_JEFE_ETAPA = 2, ATK_JEFE_ETAPA = 1.5, ORO_JEFE_CHICO = 2;
  j.olasPorEtapa = OLAS_POR_ETAPA;
  j.datosOla = function (etapa, ola) {
    const base = j.datosOleada(etapa); // datos de la etapa según la planilla (jefe = las X-10)
    const grande = base.jefe; // jefe grande en X-10
    const hpN = grande ? base.hp / P.jefeHp : base.hp, atkN = grande ? base.atk / P.jefeAtk : base.atk;
    const oroN = grande ? base.oro / P.jefeOro : base.oro;
    const o = Object.assign({}, base, {
      ola: ola, olas: OLAS_POR_ETAPA,
      grupo: Math.floor((base.nivel - 1) / 10) + 1, sub: (base.nivel - 1) % 10 + 1,
      jefeGrande: false,
      oro: Math.round(oroN / OLAS_POR_ETAPA), taps: 1, tapsMax: PROB_COLMENAS.length, // colmenas de la oleada: 1 seguro, a veces 2 o 3 (se tiran al ganarla)
    });
    if (ola < OLAS_POR_ETAPA) return Object.assign(o, { jefe: false, monstruos: P.monstruosPorOleada, hp: hpN * HP_MENOR, atk: atkN });
    return Object.assign(o, {
      jefe: true, jefeGrande: grande, monstruos: 1,
      hp: grande ? base.hp : hpN * HP_JEFE_ETAPA, atk: grande ? base.atk : atkN * ATK_JEFE_ETAPA,
      // jefe chico: el doble que una oleada de bichos (pedido de Macarena: más oro por jefe; el ×2 es supuesto mío)
      oro: grande ? base.oro - 4 * Math.round(oroN / OLAS_POR_ETAPA) : ORO_JEFE_CHICO * Math.round(oroN / OLAS_POR_ETAPA), taps: COLMENAS_JEFE, tapsMax: COLMENAS_JEFE,
    });
  };
  j.nombreEtapa = function (o) { return o.mapa + " " + o.grupo + "-" + o.sub; };

  // Qué bicho es el monstruo número k de la oleada actual: el jefe es el del grupo (1-1 a 1-10 = jefe 1, …) y cada grupo tiene
  // una pareja de bichos menores (pedido de Agustin 17-dic: 10 de cerca y 10 de lejos): el bicho N y el N+10, que se turnan
  // en la oleada (k par: N, k impar: N+10). Sin k: el bicho N.
  const N_BICHOS = 10;
  j.bicho = function (k) {
    const o = j.oleada, n = (o.grupo - 1) % N_BICHOS + 1;
    return { jefe: !!o.jefe, numero: !o.jefe && k % 2 === 1 ? n + N_BICHOS : n };
  };
  // El monstruo que está peleando ahora (0 = el primero de la oleada)
  j.frente = function () { return Math.max(0, Math.min(j.oleada.monstruos - 1, j.oleada.monstruos - j.monstruosRestantes)); };

  function empezarOleada() {
    g.ola = Math.max(1, Math.min(OLAS_POR_ETAPA, g.ola || 1));
    j.oleada = j.datosOla(g.etapa, g.ola);
    j.monstruosRestantes = j.oleada.monstruos;
    j.monstruoHp = j.oleada.hp;
    j.hpAtras = []; // vida de los que esperan atrás en la tanda (los golpea el daño en área)
    j.tiempoJefe = TIEMPO_JEFE;
    // REGLA de Agustin (19-dic): la vida de la abeja NO se llena entre las oleadas de bichos de una etapa;
    // se llena al empezar la etapa (oleada 1: etapa nueva, después de perder o al dar la vuelta juntando oro) y antes del jefe.
    const llenar = g.ola === 1 || g.ola >= OLAS_POR_ETAPA || !(j.abejaHp > 0);
    if (llenar && j._tramoVida) { j._tramoVida = 0; j.calcularStats(); }
    j.abejaHp = llenar ? j.stats.hp : Math.min(j.stats.hp, j.abejaHp);
    j._timerAbeja = 0;
    j._timerMonstruo = 0;
    j._escudoUsado = false;
    j.monstruoQuieto = 0; // segundos que el monstruo no puede actuar (aturdido o derribado)
    j.abejaQuieta = 0;
    // Al entrar a la oleada del jefe se reinician las esperas (pedido de Macarena, como LoM): habilidades y poder
    // quedan listos para usar (con AUTO salen enseguida)
    if (j.oleada.jefe) {
      (g.equipados.habilidades || []).forEach(function (k, i) { if (k >= 0 && H[k]) j._timerHabilidades[i] = H[k].enfriamiento; });
      const pod = j.poder();
      if (pod) j._timerPoder = pod.espera;
    }
  }

  j.empezarOleada = empezarOleada; // vuelve a empezar la oleada de la etapa actual

  j.necesitaElegirClase = function () {
    return g.clase === 0 && g.nivel >= P.nivelElegirClase;
  };
  // En nivel 50 (dato de Macarena) se elige el camino de la clase: 1 = luz, 2 = oscuridad
  j.necesitaElegirCamino = function () {
    return g.clase > 0 && !g.camino && !!P.nivelElegirCamino && g.nivel >= P.nivelElegirCamino;
  };
  j.eligiendo = function () { return j.necesitaElegirClase() || j.necesitaElegirCamino(); };

  // ------------------------------------------------------------ Nivel de la abeja (solo sube con la colmena)
  j.experienciaParaSubir = function () {
    if (g.nivel >= P.nivelMaximo) return 0;
    const q = P.experienciaQuiebre || Infinity; // curva más suave desde el nivel 50 (elegido por Macarena)
    if (g.nivel < q) return Math.round(P.experienciaBase * Math.pow(1 + P.experienciaCrecimiento, g.nivel - 1));
    return Math.round(P.experienciaBase * Math.pow(1 + P.experienciaCrecimiento, q - 1)) + P.experienciaExtraPorNivel * (g.nivel - q);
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
      if (j.necesitaElegirCamino()) anotar("¡Nivel " + P.nivelElegirCamino + "! Elegí luz u oscuridad.");
      const f = j.fase();
      if (f && f.nivel === g.nivel && g.nivel > antes) anotar("¡Evolucionaste a " + f.nombre + "!");
    }
  }

  j.danoRecibido = function (atkMonstruo) {
    return (atkMonstruo * CONSTANTE_DEFENSA) / (CONSTANTE_DEFENSA + j.stats.def);
  };

  // Avanza el juego "dt" segundos. Se llama una vez por frame.
  j.avanzar = function (dt) {
    if (j.eligiendo()) return; // pausa hasta elegir clase o camino
    j.tecAvanzar(dt);  // investigación del Centro de Tecnología
    if (g.colmenaPagada && g.colmenaEspera > 0) g.colmenaEspera = Math.max(0, g.colmenaEspera - dt); // espera de la mejora
    // Auto de la colmena (como la lámpara de LoM): cada j.AUTO_CADA s abre "colmenas a la vez" ítems; lo que no cumple
    // los filtros se vende solo; si cumple (rareza mínima y filtros) se frena y espera que equipes o vendas, sea mejor o no
    // (Agustin 19-dic: "tiene que ir por rareza, no por si es mejor"; antes seguía abriendo hasta uno mejor y gastaba muchas colmenas)
    if (g.autoColmena) {
      j._timerAutoColmena += dt;
      while (j._timerAutoColmena >= j.AUTO_CADA) {
        j._timerAutoColmena -= j.AUTO_CADA;
        if (g.itemNuevo) { j._timerAutoColmena = 0; break; } // esperando que decidas
        for (let k = 0; k < j.colmenasALaVez() && j.puedeTocarColmena(); k++) {
          j.tocarColmena();
          if (j.cumpleFiltros(g.itemNuevo)) break; // se frena y te lo muestra
          j.descartar();
        }
        if (!j.puedeTocarColmena()) { j._timerAutoColmena = 0; break; }
      }
    }
    if (j.descansando > 0) { j.descansando -= dt; return; }

    // Pelea con el jefe: 40 segundos (pedido de Macarena, como LoM). Si se acaba el tiempo, cuenta como derrota (supuesto mío).
    if (j.oleada.jefe) {
      j.tiempoJefe = Math.max(0, j.tiempoJefe - dt);
      if (j.tiempoJefe <= 0) { anotar("¡Se acabó el tiempo contra el jefe!"); return perderOleada(); }
    }

    // Efectos con duración (poder y escudo); si cambia algo, se recalcula la ficha
    let recalcular = false;
    j._buffs = j._buffs.filter(function (b) { b.resta -= dt; if (b.resta <= 0) recalcular = true; return b.resta > 0; });
    [j._lento, j._vulnerable, j.escudo].forEach(function (e) { if (e.resta > 0) e.resta -= dt; });
    if (j.escudo.resta <= 0) j.escudo.hp = 0;
    const tramo = j.stats.porVida ? tramoVida() : 0;
    if (tramo !== j._tramoVida) { j._tramoVida = tramo; recalcular = true; }
    if (recalcular) j.calcularStats();

    const s = j.stats, M = MONSTRUO;
    // Recuperación: % de la vida máxima por segundo (Oruga la aumenta)
    const recAbeja = Math.max(0, s.recuperacion - M.ignorarRecuperacion);
    if (recAbeja > 0) j.abejaHp = Math.min(s.hp, j.abejaHp + s.hp * recAbeja * dt);
    const recMonstruo = Math.max(0, M.recuperacion - s.ignorarRecuperacion);
    if (recMonstruo > 0 && j.monstruosRestantes > 0) j.monstruoHp = Math.min(j.oleada.hp, j.monstruoHp + j.oleada.hp * recMonstruo * dt);

    // La abeja ataca al monstruo de adelante (si no está aturdida o derribada)
    if (j.abejaQuieta > 0) j.abejaQuieta = Math.max(0, j.abejaQuieta - dt);
    else j._timerAbeja += dt;
    const intervaloAbeja = 1 / Math.max(0.01, s.velocidad);
    while (j._timerAbeja >= intervaloAbeja && j.monstruosRestantes > 0) {
      j._timerAbeja -= intervaloAbeja;
      ataqueBasicoAbeja();
      if (j.clon && j.clon.resta > 0 && j.monstruosRestantes > 0) ataqueClon(); // Abeja Espejo: el clon pega a la vez que la abeja
      if (j.abejaHp <= 0) return perderOleada(); // contraataque del monstruo
    }

    // Habilidades que duran (trampas, rocas, avispas, zánganos): pegan cada tanto hasta terminar
    j._duran = j._duran.filter(function (d) {
      d.timer += dt;
      while (d.timer >= d.cada && d.resta > 0 && j.monstruosRestantes > 0) {
        d.timer -= d.cada; d.resta--;
        const cr = sale(s.criticoHab - M.ignorarCriticoHab);
        j._area = d.area;
        pegarAlMonstruo(d.dano * (cr ? 1 + s.danoCriticoHab : 1) * multVulnerable(), "hab", "habilidad", undefined, 0, cr);
        j._area = false;
      }
      return d.resta > 0;
    });
    // Abeja Espejo: el clon dura CLON_SEG (pega junto con cada básico de la abeja, ver arriba)
    if (j.clon && j.clon.resta > 0) {
      j.clon.resta -= dt;
      if (j.clon.escudoResta > 0) { j.clon.escudoResta -= dt; if (j.clon.escudoResta <= 0) j.clon.escudo = 0; }
    }

    // Cada compañero pega solo, con su velocidad de ataque
    const comp = g.equipados.companeros, abiertos = j.lugaresAbiertos("companeros");
    for (let i = 0; i < abiertos && j.monstruosRestantes > 0; i++) {
      const k = comp[i];
      if (k === undefined || k < 0) continue;
      j._timerCompaneros[i] = (j._timerCompaneros[i] || 0) + dt;
      const intervaloComp = 1 / Math.max(0.01, CP[k].velocidad * (1 + (j.bonosTecnologia().velCompaneros || 0))); // Centro de Tecnología
      while (j._timerCompaneros[i] >= intervaloComp && j.monstruosRestantes > 0) {
        j._timerCompaneros[i] -= intervaloComp;
        pegarAlMonstruo(j.danoCompanero(k), "comp", "companero", i); // i = lugar del compañero (para la animación)
      }
    }

    // Poder de la clase: con AUTO se lanza solo cuando termina su espera; sin AUTO espera un toque
    const pod = j.poder();
    if (pod && j.monstruosRestantes > 0) {
      j._timerPoder += dt * j.stats.energia;
      if (j._timerPoder >= pod.espera) {
        if (g.autoHabilidades) usarPoder();
        else j._timerPoder = pod.espera;
      }
    }
    if (j.monstruosRestantes <= 0) return ganarOleada();

    // Habilidades: con AUTO se usan solas cuando termina su enfriamiento; sin AUTO esperan un toque
    const habilidades = g.equipados.habilidades, habAbiertas = j.lugaresAbiertos("habilidades");
    for (let i = 0; i < Math.min(habilidades.length, habAbiertas) && j.monstruosRestantes > 0; i++) {
      if (habilidades[i] < 0) continue;
      const enfr = H[habilidades[i]].enfriamiento;
      if (j._timerHabilidades[i] === undefined) j._timerHabilidades[i] = (i * enfr) / habilidades.length;
      j._timerHabilidades[i] += dt * j.stats.energia; // Rocío: las habilidades se recargan más rápido
      if (j._timerHabilidades[i] >= enfr) {
        if (g.autoHabilidades) usarHabilidad(i);
        else j._timerHabilidades[i] = enfr;
      }
    }
    if (j.monstruosRestantes <= 0) return ganarOleada();

    // Solo el monstruo de adelante le pega a la abeja (si no está aturdido o derribado)
    const intervaloMonstruo = 1 / (Math.max(0.01, M.velocidad) * Math.max(0.05, 1 - s.lentitud - (j._lento.resta > 0 ? j._lento.valor : 0))); // Escarcha: el monstruo pega más lento
    if (j.monstruoQuieto > 0) j.monstruoQuieto = Math.max(0, j.monstruoQuieto - dt);
    else if (j.monstruoCaminando) j._timerMonstruo = intervaloMonstruo * 0.97; // camina (lo dice la pantalla): no pega, pero llega listo y pega enseguida (Agustin 19-dic)
    else j._timerMonstruo += dt;
    while (j._timerMonstruo >= intervaloMonstruo && j.monstruosRestantes > 0) {
      j._timerMonstruo -= intervaloMonstruo;
      j.ataquesMonstruo = (j.ataquesMonstruo || 0) + 1; // la pantalla lo usa para animar el ataque
      // los menores no hacen fila (pedido de Macarena 15-dic): todos los de la tanda en pantalla pegan a la vez
      for (let a = 0, n = 1 + j.atrasEnTanda(); a < n && j.abejaHp > 0 && j.monstruosRestantes > 0; a++) ataqueBasicoMonstruo();
      if (j.abejaHp <= 0) return perderOleada();
    }
    if (j.monstruosRestantes <= 0) return ganarOleada(); // lo mató un contraataque
  };

  // ------------------------------------------------------------ Atributos en la pelea
  // Supuestos míos donde el Consejo de LoM no dice la cuenta exacta:
  // - Probabilidades: la propia menos el "ignorar" del rival (ej.: crítico − ignorar crítico).
  // - Crítico: pega × (daño crítico − (RES crítica del rival − 100 %)), nunca menos que ×1.
  // - Crítico de habilidad: pega × (1 + daño crítico de habilidad).
  // - Reducciones: la específica (básico, combo, contraataque, habilidad, compañero) + jefe + bloqueo
  //   (tope 90 %), después Reduc. Daño y Reducción de daño final. Perforar/inspiración las bajan.
  // - Bloqueo, perforar, inspiración y resistencia de compañero siempre activos (LoM no dice la probabilidad).
  // - Aturdimiento dura 1 s (Avispa lo alarga); derribo 0,5 s (dato). Un combo por ataque básico.
  function sale(prob) { return prob > 0 && azar() < prob; } // solo tira el dado si hay chance
  function puntos(propio, ignorar) { return Math.min(TOPE_PUNTOS, Math.max(0, propio - ignorar) * POR_PUNTO); }
  function porPenetracion(pen, res) { return Math.floor(Math.max(0, pen - res) / PENETRACION_CADA); }
  const REDUC = { basico: "reducBasico", combo: "reducCombo", contra: "reducContraataque", hab: "reducHab", comp: "reducCompanero" };
  const PEN = { basico: ["penetracion", "resPenetracion"], combo: ["penetracion", "resPenetracion"], contra: ["penetracion", "resPenetracion"],
    hab: ["penetracionHab", "resPenetracionHab"], comp: ["penetracionComp", "resPenetracionComp"] };
  // Daño que hace "atacante" a "defensor" (los dos son fichas de atributos). clase: basico, combo, contra, hab, comp
  function danoContra(base, clase, atacante, defensor, contraJefe) {
    let d = base * (1 + (atacante.danoFinal || 0)) * (contraJefe ? 1 + (atacante.danoJefe || 0) : 1);
    const pen = PEN[clase];
    d *= Math.pow(1.1, porPenetracion(atacante[pen[0]] || 0, defensor[pen[1]] || 0));
    d *= Math.pow(0.9, porPenetracion(defensor[pen[1]] || 0, atacante[pen[0]] || 0));
    const ignora = clase === "comp" ? puntos(atacante.inspiracion || 0, defensor.ignorarInspiracion || 0) : puntos(atacante.perforar || 0, defensor.ignorarPerforar || 0);
    const extra = clase === "comp" ? puntos(defensor.resCompanero || 0, atacante.ignorarResCompanero || 0) : puntos(defensor.bloqueo || 0, atacante.ignorarBloqueo || 0);
    const reduc = Math.min(0.9, (defensor[REDUC[clase]] || 0) + extra) * (1 - ignora);
    d *= Math.max(0, 1 - reduc) * Math.max(0, 1 - (defensor.reduccion || 0)) * Math.max(0, 1 - (defensor.reducFinal || 0));
    return d;
  }
  function multCritico(atacante, defensor) { return Math.max(1, atacante.danoCritico - ((defensor.resCritica || 1) - 1)); }
  // Golpe de la abeja al monstruo (aplica atributos del monstruo y daño a jefe)
  function pegarAlMonstruo(base, clase, tipo, lugar, ignorarDef, crit) {
    const def = (MONSTRUO.def || 0) * (1 - (ignorarDef || 0));
    marcaGolpe = { clase: clase, crit: !!crit || tipo === "critico" }; // para los números de la pantalla (combo, contraataque, crítico)
    golpear(danoContra(base, clase, j.stats, MONSTRUO, j.oleada.jefe) * CONSTANTE_DEFENSA / (CONSTANTE_DEFENSA + def), tipo, lugar);
    marcaGolpe = null;
  }
  let marcaGolpe = null;
  // Lo que le pasa a la abeja (y avisos) para los números de la pantalla: {quien: "abeja"|"bicho"|"clon", dano, clase, crit, esquiva, cura, aturde}
  j.avisos = [];
  function avisar(a) { a.atras = 0; j.avisos.push(a); if (j.avisos.length > 30) j.avisos.shift(); }
  // Golpe del monstruo a la abeja (defensa, reducciones, jefe, escudo del Bicho Bolita)
  function ataqueClon() { // básico del clon (hereda el crítico de la abeja)
    const cc = sale(j.stats.critico - MONSTRUO.ignorarCritico);
    pegarAlMonstruo(j.clon.dano * (cc ? multCritico(j.stats, MONSTRUO) : 1) * multVulnerable(), "hab", "clon", undefined, 0, cc);
  }
  function pegarALaAbeja(base, clase, crit) {
    const s = j.stats;
    let d = danoContra(j.danoRecibido(base), clase, MONSTRUO, s, false);
    if (j.oleada.jefe) d *= Math.max(0, 1 - (s.reducJefe || 0));
    const enClon = !!(j.clon && j.clon.resta > 0 && j.clon.hp > 0);
    avisar({ quien: enClon ? "clon" : "abeja", dano: d, clase: clase, crit: !!crit });
    if (enClon) { // el clon está adelante: los bichos le pegan primero a él
      if (j.clon.escudo > 0) { const a = Math.min(j.clon.escudo, d); j.clon.escudo -= a; d -= a; }
      j.clon.hp -= d;
      if (j.clon.hp <= 0) { j.clon.hp = 0; j.clon.resta = 0; } // se rompe el clon
      return;
    }
    if (j.escudo.hp > 0) { const a = Math.min(j.escudo.hp, d); j.escudo.hp -= a; d -= a; } // el escudo absorbe primero
    j.abejaHp -= d;
    if (s.escudo && !j._escudoUsado && j.abejaHp > 0 && j.abejaHp < s.hp * s.escudo.limite) {
      j._escudoUsado = true;
      j.abejaHp += s.hp * s.escudo.valor;
      avisar({ quien: "abeja", cura: s.hp * s.escudo.valor });
    }
  }
  function ataqueBasicoAbeja() {
    const s = j.stats, M = MONSTRUO;
    const critico = azar() < Math.max(0, s.critico - M.ignorarCritico);
    // REGLA de Agustin (19-dic): los bichos y jefes NO tienen crítico, combo, contraataque, esquiva, aturdimiento ni derribo
    pegarAlMonstruo(s.atk * s.basico * (critico ? multCritico(s, M) : 1), "basico", critico ? "critico" : "abeja");
    if (sale(s.aturdimiento - M.ignorarAturdimiento)) { j.monstruoQuieto = Math.max(j.monstruoQuieto, DURACION_ATURDIMIENTO * s.duracionAturdimiento); avisar({ quien: "bicho", aturde: true }); }
    if (sale(s.derribo - M.ignorarDerribo)) j.monstruoQuieto = Math.max(j.monstruoQuieto, DURACION_DERRIBO);
    if (sale(s.tasaCuracion)) { j.abejaHp = Math.min(s.hp, j.abejaHp + s.hp * s.cantidadCuracion); avisar({ quien: "abeja", cura: s.hp * s.cantidadCuracion }); }
    // Combo: un ataque extra
    if (j.monstruosRestantes > 0 && sale(s.combo - M.ignorarCombo)) {
      const c2 = sale(s.critico - M.ignorarCritico);
      pegarAlMonstruo(s.atk * s.coefCombo * (c2 ? multCritico(s, M) : 1), "combo", c2 ? "critico" : "abeja");
    }
    // Cactus: cada 3 ataques básicos, daño extra a distancia
    if (s.cadaTres > 0 && ++j._basicos >= 3) { j._basicos = 0; pegarAlMonstruo(s.atk * s.cadaTres, "basico", "companero"); }
  }
  function ataqueBasicoMonstruo() {
    const s = j.stats, M = MONSTRUO;
    if (sale(s.evasion - M.ignorarEvasion)) { avisar({ quien: "abeja", esquiva: true }); return; } // la abeja esquivó
    pegarALaAbeja(j.oleada.atk * M.basico, "basico", false); // sin crítico, aturdimiento, derribo ni combo (Agustin 19-dic)
    // Contraataque de la abeja (Grillo: además recupera un % de la vida perdida)
    if (j.abejaHp > 0 && sale(s.contraataque - M.ignorarContraataque)) {
      const c2 = sale(s.critico - M.ignorarCritico);
      pegarAlMonstruo(s.atk * s.coefContraataque * (c2 ? multCritico(s, M) : 1), "contra", c2 ? "critico" : "abeja");
      if (s.curaContraataque > 0 && j.abejaHp < s.hp) { const c = (s.hp - j.abejaHp) * s.curaContraataque; j.abejaHp = Math.min(s.hp, j.abejaHp + c); avisar({ quien: "abeja", cura: c }); }
    }
  }

  function usarHabilidad(i) {
    const k = g.equipados.habilidades[i];
    j._timerHabilidades[i] -= H[k].enfriamiento;
    lanzar({ hab: k });
    if (H[k].nombre === "Abeja Espejo") { // no pega de una: aparece un clon que pega con ataques básicos durante CLON_SEG
      const vida = j.stats.hp * CLON_VIDA; // clon con 30 % de la vida de la abeja (tabla LoM); si la abeja tiene escudo, el clon también
      j.clon = { resta: CLON_SEG, dano: j.danoHabilidad(k) * CLON_BASICO, hp: vida, hpMax: vida, escudo: j.escudo.hp > 0 ? j.escudo.hp : 0, escudoResta: j.escudo.hp > 0 ? j.escudo.resta : 0 };
      j._lanzActual = 0;
      return habilidadLanzada();
    }
    const forma = FORMA_HAB[H[k].nombre] || {};
    if (forma.seg) { // como LoM: el daño total se reparte en golpes durante unos segundos (el primero cuando cae la animación)
      const n = Math.round(forma.seg * (forma.porSeg || 1));
      j._duran.push({ resta: n, cada: 1 / (forma.porSeg || 1), timer: 1 / (forma.porSeg || 1) - DURAN_PRIMERO, dano: j.danoHabilidad(k) / n, area: AREA_HAB.indexOf(H[k].nombre) >= 0 });
    } else for (let g2 = 0, n = forma.golpes || 1; g2 < n && j.monstruosRestantes > 0; g2++) { // varios golpes seguidos (2 aguijones, 5 esporas...)
      const critico = sale(j.stats.criticoHab - MONSTRUO.ignorarCriticoHab); // crítico de habilidad
      j._area = AREA_HAB.indexOf(H[k].nombre) >= 0;
      pegarAlMonstruo(j.danoHabilidad(k) / n * (critico ? 1 + j.stats.danoCriticoHab : 1) * multVulnerable(), "hab", "habilidad", undefined, 0, critico);
      j._area = false;
    }
    if (j.stats.explosion > 0) pegarAlMonstruo(j.stats.atk * j.stats.explosion, "comp", "companero"); // Luciérnaga: explota el enemigo
    j._lanzActual = 0;
    habilidadLanzada();
  }
  // Avisa a la pantalla qué se lanzó; los golpes que siguen llevan su id hasta que se ponga _lanzActual = 0
  function lanzar(l) {
    l.id = ++j._idLanz;
    j.lanzamientos.push(l);
    if (j.lanzamientos.length > 10) j.lanzamientos.shift();
    j._lanzActual = l.id;
  }
  function multVulnerable() { return 1 + (j._vulnerable.resta > 0 ? j._vulnerable.valor : 0); }
  function tramoVida() { return Math.max(0, Math.min(9, Math.floor((1 - j.abejaHp / j.stats.hp) * 10 + 1e-9))); }
  function curar(fraccion) { j.abejaHp = Math.min(j.stats.hp, j.abejaHp + j.stats.hp * fraccion); }
  function darEscudo(fraccion, segundos) {
    j.escudo.hp = Math.max(j.escudo.hp, j.stats.hp * fraccion);
    j.escudo.resta = Math.max(j.escudo.resta, segundos);
    if (j.clon && j.clon.resta > 0) { j.clon.escudo = Math.max(j.clon.escudo, j.stats.hp * fraccion); j.clon.escudoResta = Math.max(j.clon.escudoResta, segundos); } // el clon recibe el mismo escudo
  }
  // Pasivas "cada N habilidades lanzadas" (cuentan el poder y las del gacha)
  function habilidadLanzada() {
    j._lanzadas++;
    (j.stats.cadaN || []).forEach(function (c) {
      if (j._lanzadas % c.cada !== 0) return;
      if (c.tipo === "escudoCada") darEscudo(c.valor, ESCUDO_PASIVA);
      else curar(c.valor);
    });
  }

  // ------------------------------------------------------------ Poder de la clase (habilidad activa)
  // Cada fase tiene su poder (hoja Personajes). Daño = golpes × daño por golpe × ATK × daño de habilidad.
  j.poder = function () { const f = j.fase(); return f && f.poder ? f.poder : null; };
  function usarPoder() {
    const p = j.poder(), s = j.stats;
    j._timerPoder = Math.max(0, j._timerPoder - p.espera);
    const ign = p.efectos.reduce(function (a, e) { return e.efecto === "ignorarDef" ? a + e.valor : a; }, 0);
    lanzar({ poder: p.nombre, golpes: p.golpes });
    for (let i = 0; i < p.golpes && j.monstruosRestantes > 0; i++) {
      const critico = sale(s.criticoHab - MONSTRUO.ignorarCriticoHab);
      pegarAlMonstruo(p.dano * s.atk * (s.danoHab || 1) * (critico ? 1 + s.danoCriticoHab : 1) * multVulnerable(), "hab", "poder", -1, ign, critico);
    }
    j._lanzActual = 0;
    let recalcular = false;
    p.efectos.forEach(function (e) {
      if (e.efecto === "cura") curar(e.valor);
      else if (e.efecto === "escudo") darEscudo(e.valor, e.duracion);
      else if (e.efecto === "lento") j._lento = { valor: e.valor, resta: e.duracion };
      else if (e.efecto === "vulnerable") j._vulnerable = { valor: e.valor, resta: e.duracion };
      else if (e.efecto !== "ignorarDef") { // atributo por unos segundos (no se acumula: se renueva)
        j._buffs = j._buffs.filter(function (b) { return b.codigo !== e.efecto; });
        j._buffs.push({ codigo: e.efecto, valor: e.valor, resta: e.duracion });
        recalcular = true;
      }
    });
    if (recalcular) j.calcularStats();
    j.poderesLanzados = (j.poderesLanzados || 0) + 1; // la pantalla lo usa para animar
    habilidadLanzada();
  }
  // Carga del poder: 0 = recién usado, 1 = listo
  j.cargaPoder = function () { const p = j.poder(); return p ? Math.min(1, j._timerPoder / p.espera) : 0; };
  // Usar el poder a mano (con AUTO apagado). Devuelve true si se usó.
  j.usarPoder = function () {
    if (!j.poder() || j.cargaPoder() < 1 || j.monstruosRestantes <= 0 || j.descansando > 0) return false;
    usarPoder();
    if (j.monstruosRestantes <= 0) ganarOleada();
    return true;
  };
  j.dpsPoder = function () {
    const p = j.poder(), s = j.stats;
    if (!p) return 0;
    return p.golpes * p.dano * s.atk * (s.danoHab || 1) * (1 + Math.min(1, s.criticoHab || 0) * (s.danoCriticoHab || 0)) / p.espera * (s.energia || 1);
  };
  // Texto del poder para la pantalla Clase (sale de los números de la planilla)
  j.textoPoder = function (p) {
    if (!p) return "";
    const pc = function (v) { return String(Math.round(v * 1000) / 10).replace(".", ","); };
    let t = p.golpes > 1 ? "Lanza " + p.golpes + " ataques a distancia de " + pc(p.dano) + " % de daño cada uno."
      : "Causa " + pc(p.dano) + " % de daño a distancia.";
    const ef = p.efectos.map(function (e) {
      const d = e.duracion ? " por " + e.duracion + " s" : "";
      if (e.efecto === "cura") return "te cura " + pc(e.valor) + " % de tu vida máxima";
      if (e.efecto === "escudo") return "escudo del " + pc(e.valor) + " % de tu vida máxima" + d;
      if (e.efecto === "lento") return "el enemigo ataca " + pc(e.valor) + " % más lento" + d;
      if (e.efecto === "vulnerable") return "el enemigo recibe " + pc(e.valor) + " % más daño de habilidades" + d;
      if (e.efecto === "ignorarDef") return "ignora " + pc(e.valor) + " % de la defensa";
      const a = ATR.find(function (x) { return x.codigo === e.efecto; });
      const nombre = { bonusAtk: "ataque", bonusVelocidad: "velocidad de ataque", criticoHab: "crítico de habilidad" }[e.efecto] || (a ? a.nombre.toLowerCase() : e.efecto);
      return "+" + pc(e.valor) + " % de " + nombre + d;
    });
    if (ef.length) t += " Además: " + ef.join(" y ") + ".";
    return t;
  };
  // Pasivas ganadas: todas las fases ya alcanzadas del camino (se suman, como LoM)
  j.pasivasGanadas = function () {
    return j.fasesDe(g.clase, g.camino || 0).filter(function (x) { return x.nivel <= g.nivel && x.efectosPasiva; });
  };
  // Carga de la habilidad del lugar i: 0 = recién usada, 1 = lista
  j.cargaHabilidad = function (i) {
    if (g.equipados.habilidades[i] < 0) return 0;
    return Math.min(1, Math.max(0, (j._timerHabilidades[i] || 0) / H[g.equipados.habilidades[i]].enfriamiento));
  };
  // Usar a mano (cuando AUTO está apagado). Devuelve true si se usó.
  j.usarHabilidad = function (i) {
    if (i >= j.lugaresAbiertos("habilidades") || g.equipados.habilidades[i] < 0 || j.cargaHabilidad(i) < 1 || j.monstruosRestantes <= 0 || j.descansando > 0) return false;
    usarHabilidad(i);
    if (j.monstruosRestantes <= 0) ganarOleada();
    return true;
  };

  // Cuántos esperan atrás del de adelante en su tanda (los que se ven en pantalla)
  j.atrasEnTanda = function () {
    const o = j.oleada, frente = j.frente();
    if (!o || o.jefe || j.monstruosRestantes <= 1) return 0;
    if (o.monstruos !== EN_TANDAS) return j.monstruosRestantes - 1;
    let fin = 0;
    for (let k = 0; k < TANDAS.length && fin <= frente; k++) fin += TANDAS[k];
    return Math.max(0, Math.min(j.monstruosRestantes, fin - frente) - 1);
  };
  // Daño en área a los de atrás (antes de pegarle al de adelante); el que muere sale de la fila
  function golpearAtras(dano, tipo, lugar) {
    const n = j.atrasEnTanda();
    j.hpAtras = (j.hpAtras || []).slice(0, n);
    while (j.hpAtras.length < n) j.hpAtras.push(j.oleada.hp); // tanda nueva: entran con la vida llena
    for (let i = j.hpAtras.length - 1; i >= 0; i--) {
      const golpe = { dano: dano, tipo: tipo || "habilidad", lugar: lugar === undefined ? -1 : lugar, mata: false, atras: i + 1, lanz: j._lanzActual || 0, clase: marcaGolpe ? marcaGolpe.clase : "", crit: !!(marcaGolpe && marcaGolpe.crit) };
      j.golpes.push(golpe);
      j.hpAtras[i] -= dano;
      if (j.hpAtras[i] <= 0) { golpe.mata = true; j.hpAtras.splice(i, 1); j.monstruosRestantes--; contar("enemigos"); }
    }
    if (j.golpes.length > 30) j.golpes.splice(0, j.golpes.length - 30);
  }
  // Daño al monstruo de adelante (si muere, pasa el siguiente; el daño de más se pierde)
  function golpear(dano, tipo, lugar) {
    if (j.monstruosRestantes <= 0) return;
    if (dano <= 0) return;
    if (j._area) golpearAtras(dano, tipo, lugar);
    const golpe = { dano: dano, tipo: tipo || "abeja", lugar: lugar === undefined ? -1 : lugar, mata: false, lanz: j._lanzActual || 0, clase: marcaGolpe ? marcaGolpe.clase : "", crit: !!(marcaGolpe && marcaGolpe.crit) };
    j.golpes.push(golpe);
    if (j.golpes.length > 30) j.golpes.shift();
    j.monstruoHp -= dano;
    if (j.monstruoHp <= 0) {
      golpe.mata = true; // para la animación de muerte del monstruo
      j.monstruosRestantes--;
      contar("enemigos");
      j.monstruoHp = j.hpAtras && j.hpAtras.length ? j.hpAtras.shift() : j.oleada.hp; // pasa el que esperaba (con el daño de área que ya recibió)
      // el que pasa adelante ya estaba pegando: sigue al mismo ritmo, sin esperar de nuevo (Agustin 19-dic)
    }
  }

  // Colmenas que caen (pedido de Macarena, 14-dic): cada oleada de bichos (1-4) suelta 1 colmena seguro y a veces 2 o 3;
  // el jefe vencido suelta 3 siempre; juntando oro después de perder con el jefe NO caen colmenas (solo oro).
  // Probabilidades en PROB_COLMENAS (arriba, junto a OLAS_POR_ETAPA).
  j.probColmenas = PROB_COLMENAS; j.colmenasJefe = COLMENAS_JEFE;
  j.colmenasCaidas = { n: 0, vez: 0 }; // para la animación de las colmenitas
  function colmenasDeOla(o) {
    if (g.farmeo) return 0;
    if (o.ola >= OLAS_POR_ETAPA) return COLMENAS_JEFE;
    let t = azar(), n = 1;
    for (let k = 0; k < PROB_COLMENAS.length - 1 && t >= PROB_COLMENAS[k]; k++) { t -= PROB_COLMENAS[k]; n = k + 2; }
    return n;
  }

  function ganarOleada() {
    g.oro += Math.round(j.oleada.oro * (1 + (j.bonosTecnologia().oroExtra || 0))); // Centro de Tecnología: más oro
    const colmenas = colmenasDeOla(j.oleada);
    g.taps += colmenas;
    if (colmenas > 0) j.colmenasCaidas = { n: colmenas, vez: j.colmenasCaidas.vez + 1 };
    j.descansando = PAUSA_ENTRE_OLEADAS;
    // Juntando oro (después de perder con el jefe): las oleadas de bichos 1-4 se repiten hasta tocar "Desafiar"
    if (g.farmeo && j.oleada.ola < OLAS_POR_ETAPA) { g.ola = j.oleada.ola % (OLAS_POR_ETAPA - 1) + 1; empezarOleada(); return; }
    if (j.oleada.ola < OLAS_POR_ETAPA) { g.ola = j.oleada.ola + 1; empezarOleada(); return; } // sigue la próxima oleada de la etapa
    if (j.oleada.jefeGrande) {
      g.tickets.companeros += P.ticketsCompaneroJefe;
      g.tickets.habilidades += P.ticketsHabilidadJefe;
      g.diamantes += P.diamantesJefe;
      g.ticketsTiempo = (g.ticketsTiempo || 0) + (P.ticketsTiempoJefe || 0);
    }
    if (g.etapa > g.etapaMaxima) {
      const antes = j.lugaresAbiertos("companeros"), antesHab = j.lugaresAbiertos("habilidades");
      g.etapaMaxima = g.etapa;
      if (j.lugaresAbiertos("companeros") > antes) {
        anotar("¡Se abrió el lugar " + j.lugaresAbiertos("companeros") + " de compañero!");
        j.rellenarVacios("companeros");
      }
      if (j.lugaresAbiertos("habilidades") > antesHab) {
        anotar("¡Se abrió el lugar " + j.lugaresAbiertos("habilidades") + " de habilidad!");
        j.rellenarVacios("habilidades");
      }
    }
    anotar("¡" + j.nombreEtapa(j.oleada) + " vencida! +" + colmenas + " colmenas");
    g.etapa++;
    g.ola = 1;
    empezarOleada();
  }

  // Volver a pelear con el jefe (botón "Desafiar", pedido de Macarena)
  j.desafiarJefe = function () {
    if (!g.farmeo) return false;
    g.farmeo = false;
    g.ola = OLAS_POR_ETAPA;
    j.descansando = PAUSA_ENTRE_OLEADAS;
    empezarOleada();
    return true;
  };

  function perderOleada() {
    // Con el jefe (se acabó el tiempo o te ganó) no se retrocede: se quedan saliendo bichos para juntar oro
    // hasta que toques "Desafiar" (pedido de Macarena, como LoM)
    if (j.oleada.jefe) {
      anotar("¡El jefe de " + j.nombreEtapa(j.oleada) + " ganó! Juntá oro y tocá Desafiar.");
      g.farmeo = true;
      g.ola = 1;
      j.descansando = PAUSA_ENTRE_OLEADAS;
      empezarOleada();
      return;
    }
    const tieneTickets = g.tickets.companeros >= P.tiradaChica || g.tickets.habilidades >= P.tiradaChica;
    anotar("La abeja cayó en " + j.nombreEtapa(j.oleada) + ". " +
      (tieneTickets ? "¡Usá tus tickets en Compañeros o Habilidades!" : "¡Buscá mejor equipo en la colmena!"));
    // REGLA de Agustin (19-dic): perder con bichos (oleadas 1 a 4) no hace retroceder ni pasa a juntar oro:
    // la MISMA etapa vuelve a la oleada 1 y los bichos siguen pudiendo dar colmenas.
    // Supuesto: si ya estaba juntando oro por haber perdido con el jefe, sigue así hasta tocar Desafiar.
    g.ola = 1;
    j.descansando = PAUSA_ENTRE_OLEADAS;
    empezarOleada();
  }

  // ------------------------------------------------------------ Colmena
  j.colmenaAlMaximo = function () { return g.colmena >= P.colmenaNivelMaximo; };
  j.costoMejora = function () {
    if (j.colmenaAlMaximo()) return 0;
    if (g.colmena === 1 && P.colmenaCostoPrimerNivel) return Math.round(P.colmenaCostoPrimerNivel); // primer nivel más barato (dato de Macarena)
    return Math.round(P.colmenaCosto * Math.pow(1 + P.colmenaCostoCrecimiento, g.colmena - 1));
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

  // ---- Equipo como LoM: cada ítem da Vida + ATK + DEF, y desde Calidad superior trae extras al azar ----
  const RAREZA_EXTRAS = 2; // Calidad superior (supuesto mío)
  // Cuántos extras trae según la rareza: 1 (Calidad superior–Muy bien), 2 (Excelente–Mítico), 3 (Misterioso–Legendario), 4 (Exótico)
  j.cantidadExtras = function (rareza) { return rareza < RAREZA_EXTRAS ? 0 : Math.min(4, 1 + Math.floor((rareza - RAREZA_EXTRAS) / 3)); };
  // Vida, ATK y DEF del ítem
  j.statsItem = function (espacio, rareza, nivel) {
    const e = B.equipo[espacio], m = B.rarezas[rareza].mult * Math.pow(1 + P.itemCrecimiento, nivel - 1);
    return { hp: e.hp * m, atk: e.atk * m, def: e.def * m };
  };
  // "Poder" del ítem para comparar (como el poder de LoM): ATK + Vida/18 + DEF×3 (las proporciones de la abeja
  // nivel 1: 60 ATK = 1080 Vida = 20 DEF), y cada extra suma un 5 % por cada "valor de Calidad superior".
  j.poderItem = function (it) {
    const base = it.atk + it.hp / 18 + it.def * 3;
    const extras = (it.extras || []).reduce(function (a, x) {
      const ref = (B.extrasEquipo || []).find(function (e) { return e.codigo === x.codigo; });
      return a + (ref ? x.valor / ref.valor : 0);
    }, 0);
    return base * (1 + 0.05 * extras);
  };
  j.valorItem = function (espacio, rareza, nivel) { // poder de un ítem sin extras (para planilla y pruebas)
    return j.poderItem(j.statsItem(espacio, rareza, nivel));
  };
  // Nombre del ítem: 4 nombres por pieza (Normal–Calidad superior, Bien–Excelente, Épico–Misterioso, Ancestral–Exótico)
  j.nombreItem = function (espacio, rareza) {
    const e = B.equipo[espacio], n = e.nombres || [];
    return n.length ? n[Math.min(n.length - 1, Math.floor(rareza / 3))] : e.nombre;
  };
  // Extras que puede traer cada pieza (hoja Equipamiento); si no hay lista, cualquiera
  j.extrasPosibles = function (espacio) {
    const p = B.equipo[espacio].extrasPosibles || [], todos = B.extrasEquipo || [];
    const lista = p.length ? todos.filter(function (x) { return p.indexOf(x.codigo) >= 0; }) : todos;
    return lista.length ? lista : todos;
  };
  j.extraMaximo = function (codigo, rareza) {
    const x = (B.extrasEquipo || []).find(function (e) { return e.codigo === codigo; });
    return x ? x.valor * Math.pow(x.mult, rareza - RAREZA_EXTRAS) : 0;
  };
  function crearItem(espacio, rareza, nivel) {
    const it = Object.assign({ espacio: espacio, rareza: rareza, nivel: nivel, nombre: j.nombreItem(espacio, rareza), extras: [] }, j.statsItem(espacio, rareza, nivel));
    const e = B.equipo[espacio];
    if (e.extra) it.extras.push({ codigo: e.extra, valor: e.extraValor * (1 + 0.1 * rareza) }); // Arma: Vel. ATK (LoM: Normal 0,1, Superior 0,11)
    const lista = j.extrasPosibles(espacio).slice();
    const minimo = P.extraMinimo === undefined ? 1 : P.extraMinimo; // cada extra sale entre el mínimo y el 100 % de su valor
    for (let k = 0; k < j.cantidadExtras(rareza) && lista.length > 0; k++) {
      const x = lista.splice(Math.floor(azar() * lista.length), 1)[0];
      it.extras.push({ codigo: x.codigo, valor: j.extraMaximo(x.codigo, rareza) * (minimo + (1 - minimo) * azar()) });
    }
    it.valor = j.poderItem(it);
    it.diseno = Math.floor(azar() * 12); // dibujo al azar (la pantalla usa diseno % cantidad de dibujos de esa pieza)
    return it;
  }
  // Familia de armas del personaje (hilo de arte): aguijon hasta elegir clase; después clase y camino
  j.familiaArma = function () {
    if (!g.clase) return "aguijon";
    return ["", "mago", "arquero", "espadachin"][g.clase] + (g.camino ? ["", "_luz", "_oscuridad"][g.camino] : "");
  };
  // Partidas viejas: ítems con un solo stat → se recalculan con Vida + ATK + DEF (sin extras)
  function arreglarItem(it) {
    if (it && it.hp !== undefined && !it.nombre && B.equipo[it.espacio]) it.nombre = j.nombreItem(it.espacio, it.rareza); // ítems sin nombre
    if (!it || it.hp !== undefined) return it;
    const nuevo = Object.assign({ espacio: it.espacio, rareza: it.rareza, nivel: it.nivel, nombre: j.nombreItem(it.espacio, it.rareza), extras: [] }, j.statsItem(it.espacio, it.rareza, it.nivel));
    nuevo.valor = j.poderItem(nuevo);
    return nuevo;
  }

  j.tocarColmena = function () {
    if (!j.puedeTocarColmena()) return null;
    g.taps--;
    contar("colmena");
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
    g.itemNuevo = crearItem(espacio, rareza, nivel);
    return g.itemNuevo;
  };

  // ---- Ajustes del auto de la colmena (como "Iluminación automática" de la lámpara de LoM) ----
  j.CUALQUIERA = "";
  // Cada cuántos segundos el Auto abre la colmena (Agustin 19-dic: gastaba muy rápido; antes 0,3 s). Supuesto: 1 s, como el ritmo de la lámpara de LoM
  j.AUTO_CADA = 1;
  j.ajustesAuto = function () {
    const a = g.autoAjustes = g.autoAjustes || {};
    if (a.rarezaMinima === undefined) a.rarezaMinima = 0;
    if (!a.filtros) a.filtros = [{ activo: true, extras: ["", ""] }, { activo: true, extras: ["", ""] }];
    if (!a.cantidad) a.cantidad = 1;
    if (a.afk === undefined) a.afk = false;
    a.cantidad = Math.max(1, Math.min(a.cantidad, j.colmenasALaVezMaximo()));
    return a;
  };
  // Opciones de los filtros: "Cualquiera" y los extras que pueden salir en el equipo
  j.opcionesFiltro = function () { return [""].concat((B.extrasEquipo || []).map(function (x) { return x.codigo; })); };
  // 1 al principio y 1 más cada 10 niveles de colmena (supuesto mío)
  j.colmenasALaVezMaximo = function () { return 1 + Math.floor(g.colmena / 10); };
  j.colmenasALaVez = function () { return j.ajustesAuto().cantidad; };
  // ¿El ítem cumple? Rareza mínima y, si hay filtros prendidos, alguno de ellos (cada filtro pide sus 2 extras)
  j.cumpleFiltros = function (it) {
    if (!it) return false;
    const a = j.ajustesAuto();
    if (it.rareza < a.rarezaMinima) return false;
    const activos = a.filtros.filter(function (f) { return f.activo; });
    if (!activos.length) return true;
    const tiene = function (c) { return c === "" || (it.extras || []).some(function (x) { return x.codigo === c; }); };
    return activos.some(function (f) { return tiene(f.extras[0]) && tiene(f.extras[1]); });
  };
  // Modo AFK: mientras no jugás abre 1 cada 120 s (empieza 5 min después de salir) y se apaga al volver.
  // Como no estás para decidir, lo que cumple y es mejor se equipa solo (supuesto mío); el resto se vende.
  j.AFK_CADA = 120; j.AFK_ESPERA = 300;
  j.procesarAfk = function (segundosFuera) {
    const a = j.ajustesAuto();
    if (!a.afk) return null;
    a.afk = false;
    const r = { abiertos: 0, equipados: 0, vendidos: 0, oro: 0 };
    let n = Math.floor(Math.max(0, segundosFuera - j.AFK_ESPERA) / j.AFK_CADA);
    if (g.itemNuevo) return r;
    while (n-- > 0 && j.puedeTocarColmena()) {
      j.tocarColmena(); r.abiertos++;
      if (j.cumpleFiltros(g.itemNuevo) && j.itemNuevoEsMejor()) { j.equipar(); r.equipados++; }
      else { r.oro += j.oroAlDescartar(g.itemNuevo); j.descartar(); r.vendidos++; }
    }
    if (r.abiertos) anotar("Mientras no estabas la colmena abrió " + r.abiertos + ": equipó " + r.equipados + " y vendió " + r.vendidos + " (+" + r.oro + " oro)");
    return r;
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
  // tipo = "companeros" o "habilidades". Las dos funcionan igual que en Legend of Mushroom:
  // cada una tiene nombre, sube de nivel juntando copias (fragmentos) y suma posesión.

  j.lugares = function (tipo) { return tipo === "companeros" ? P.companerosEquipados : P.habilidadesEquipadas; };
  // Lugares que ya se pueden usar. Los de compañero se abren al vencer ciertas etapas (Parametros).
  // Los de habilidad también (Agustin 19-dic: Normal 1-5, 2-10, 3-10, 5-10 y 9-10; filas lugarHabilidad1..5).
  j.lugaresAbiertos = function (tipo) {
    const clave = tipo === "companeros" ? "lugarCompanero" : "lugarHabilidad";
    let n = 0;
    for (let i = 1; i <= j.lugares(tipo); i++) if (g.etapaMaxima >= (P[clave + i] || 0)) n = i;
    return n;
  };
  // Etapa que hay que vencer para abrir el lugar i (0 = primero). Dato de Macarena: Normal 1-10, 2-10, 3-10, 5-10, 9-10.
  j.etapaParaLugar = function (tipo, i) { return P[(tipo === "companeros" ? "lugarCompanero" : "lugarHabilidad") + (i + 1)] || 0; };

  // Pantallas que se abren al superar una etapa (Agustin 19-dic; filas "Etapa vencida para abrir ..." de Parametros)
  j.DESBLOQUEO = { Mazmorras: "desbloqueoMazmorras", Habilidades: "desbloqueoHabilidades", Companeros: "desbloqueoCompaneros",
    Pueblo: "desbloqueoPueblo", Mina: "desbloqueoMina", Tecnologia: "desbloqueoTecnologia", JefeInfinito: "desbloqueoJefeInfinito" };
  j.etapaDesbloqueo = function (escena) { const k = j.DESBLOQUEO[escena]; return k ? P[k] || 0 : 0; };
  j.desbloqueada = function (escena) { return (g.etapaMaxima || 0) >= j.etapaDesbloqueo(escena); };
  j.textoDesbloqueo = function (escena) { return "Se abre al superar " + j.nombreEtapa(j.datosOla(j.etapaDesbloqueo(escena), 1)); };

  // Números (de B.habilidades o B.companeros) equipados, sin lugares vacíos ni cerrados
  j.equipados = function (tipo) {
    const abiertos = j.lugaresAbiertos(tipo);
    return g.equipados[tipo].filter(function (k, i) { return k >= 0 && i < abiertos; });
  };

  // 1 si lo tenés y no está equipado
  j.libres = function (tipo, k) {
    return j.tiene(tipo, k) && g.equipados[tipo].indexOf(k) < 0 ? 1 : 0;
  };

  // Equipa ese en el primer lugar abierto vacío. false si no hay lugar o no lo tenés libre.
  j.equiparGacha = function (tipo, k) {
    const lugares = g.equipados[tipo];
    let lugar = -1;
    for (let i = 0; i < j.lugaresAbiertos(tipo); i++) if (lugares[i] < 0) { lugar = i; break; }
    if (lugar < 0 || j.libres(tipo, k) <= 0) return false;
    lugares[lugar] = k;
    if (tipo === "habilidades") j._timerHabilidades[lugar] = 0; else { j._timerCompaneros[lugar] = 0; j.calcularStats(); }
    return true;
  };

  // Saca el que está en ese lugar
  j.quitarGacha = function (tipo, lugar) {
    if (g.equipados[tipo][lugar] === undefined || g.equipados[tipo][lugar] < 0) return false;
    g.equipados[tipo][lugar] = -1;
    if (tipo === "companeros") j.calcularStats();
    return true;
  };

  // Llena los lugares vacíos con los mejores que tengas libres
  j.rellenarVacios = function (tipo) {
    j.porPoder(tipo).forEach(function (k) { j.equiparGacha(tipo, k); });
  };

  // Saca todo y equipa los mejores
  j.equiparMejores = function (tipo) {
    g.equipados[tipo] = g.equipados[tipo].map(function () { return -1; });
    j.rellenarVacios(tipo);
    j.calcularStats();
  };

  // ---- Colección (habilidades y compañeros) ----
  const mios = function (tipo) { return (tipo === "companeros" ? g.misCompaneros : g.misHabilidades) || []; };
  j.mia = function (tipo, k) { return mios(tipo)[k]; };
  j.tiene = function (tipo, k) { const m = mios(tipo)[k]; return !!m && m.nivel > 0; };
  j.nivelDe = function (tipo, k) { const m = mios(tipo)[k]; return m ? m.nivel : 0; };
  // Copias que pide para subir al siguiente nivel (nivel 0 = no lo tenés: pide 1)
  j.copiasPara = function (tipo, k) {
    const n = j.nivelDe(tipo, k);
    return n === 0 ? 1 : (tipo === "companeros" ? P.companeroCopiasBase : P.habilidadCopiasBase) + (n - 1);
  };
  j.alMaximo = function (tipo, k) { return j.nivelDe(tipo, k) >= LISTA[tipo][k].nivelMaximo; };
  j.puedeSubir = function (tipo, k) { return j.tiene(tipo, k) && !j.alMaximo(tipo, k) && mios(tipo)[k].copias >= j.copiasPara(tipo, k); };
  // Sube un nivel gastando copias
  j.subir = function (tipo, k) {
    if (!j.puedeSubir(tipo, k)) return false;
    const m = mios(tipo)[k];
    m.copias -= j.copiasPara(tipo, k);
    m.nivel++;
    contar(tipo === "companeros" ? "mejorarCompanero" : "mejorarHabilidad");
    j.calcularStats();
    return true;
  };
  // "Mejorar automático": sube todo lo que se pueda (y en compañeros hace las síntesis). Devuelve cuántas mejoras hizo.
  j.subirTodo = function (tipo) {
    let subidas = 0;
    for (let k = 0; k < LISTA[tipo].length; k++) while (j.subir(tipo, k)) subidas++;
    if (tipo === "companeros") for (let k = CP.length - 1; k >= 0; k--) while (j.sintetizar(k) >= 0) subidas++;
    return subidas;
  };
  // Daño por segundo de uno (si no lo tenés, como si fuera nivel 1)
  j.dpsDe = function (tipo, k) { return tipo === "companeros" ? j.danoCompanero(k) * CP[k].velocidad : j.dpsHabilidad(k); };
  // Los que tenés, de más fuerte a más débil
  j.porPoder = function (tipo) {
    const tengo = [];
    for (let k = 0; k < LISTA[tipo].length; k++) if (j.tiene(tipo, k)) tengo.push(k);
    return tengo.sort(function (a, b) { return j.dpsDe(tipo, b) - j.dpsDe(tipo, a) || b - a; });
  };
  // Recibir una copia: la primera lo desbloquea (nivel 1); las demás se juntan para subir
  function recibir(tipo, k) {
    const m = mios(tipo)[k];
    if (m.nivel === 0) m.nivel = 1; else m.copias++;
  }
  // Uno al azar de esa rareza (los de evento no salen en la tienda)
  function deRareza(tipo, r) {
    const lista = [];
    for (let k = 0; k < LISTA[tipo].length; k++) if (LISTA[tipo][k].rareza === r && !LISTA[tipo][k].evento) lista.push(k);
    return lista.length ? lista[Math.floor(azar() * lista.length) % lista.length] : -1;
  }
  // Posesión total: suma de (posesión × nivel) de todas las habilidades y compañeros que tenés. 0.08 = +8 %
  j.posesionDe = function (tipo) {
    let total = 0;
    for (let k = 0; k < LISTA[tipo].length; k++) total += LISTA[tipo][k].posesion * j.nivelDe(tipo, k);
    return total;
  };
  j.posesionTotal = function () { return j.posesionDe("habilidades") + j.posesionDe("companeros"); };

  // ---- Compañeros ----
  // Daño de un golpe: ATK × factor × mejora por nivel × atributo de daño de compañeros (Camaleón)
  j.danoCompanero = function (k, nivel) {
    const n = nivel || Math.max(1, j.nivelDe("companeros", k));
    return j.stats.atk * CP[k].factor * (1 + P.companeroDanoPorNivel * (n - 1)) * (j.stats.atributo || 1);
  };
  j.danoCompaneros = function () { // un golpe de cada uno, sumados
    return j.equipados("companeros").reduce(function (suma, k) { return suma + j.danoCompanero(k); }, 0);
  };
  j.dpsCompaneros = function () {
    return j.equipados("companeros").reduce(function (suma, k) { return suma + j.dpsDe("companeros", k); }, 0);
  };
  // Efectos de despliegue activos: por raza vale solo el de mayor rareza (Consejo de LoM).
  // Devuelve { código: { valor, valor2, companeros: [n°] } }
  j.efectosDespliegue = function () {
    const ef = {};
    if (!g.equipados || !g.misCompaneros) return ef;
    const mejor = {};
    j.equipados("companeros").forEach(function (k) {
      const r = CP[k].raza, m = mejor[r];
      if (m === undefined || CP[k].rareza > CP[m].rareza || (CP[k].rareza === CP[m].rareza && CP[k].valor > CP[m].valor)) mejor[r] = k;
    });
    Object.keys(mejor).forEach(function (r) {
      const k = mejor[r], c = RZ[r].efecto;
      if (!ef[c]) ef[c] = { valor: 0, valor2: 0, companeros: [] };
      ef[c].valor += CP[k].valor; ef[c].valor2 += CP[k].valor2; ef[c].companeros.push(k);
    });
    return ef;
  };
  // ¿El efecto de este compañero está activo? (equipado y es el mejor de su raza)
  j.efectoActivo = function (k) {
    const e = j.efectosDespliegue()[RZ[CP[k].raza].efecto];
    return !!e && e.companeros.indexOf(k) >= 0;
  };
  // Texto del efecto con sus números
  j.textoEfecto = function (k) {
    const c = CP[k], pc = function (x) { return String(Math.round(x * 1000) / 10).replace(".", ","); };
    return RZ[c.raza].texto.replace("{x}", pc(c.valor)).replace("{y}", pc(c.valor2));
  };
  // Síntesis: al nivel máximo, 3 fragmentos iguales → 1 fragmento de un compañero ya desbloqueado
  // de la rareza siguiente (si no tenés ninguno de esa, de una más alta). Exótico no se sintetiza.
  j.destinosSintesis = function (k) {
    const r = CP[k].rareza;
    for (let rr = r + 1; rr < B.rarezasGacha.length; rr++) {
      const lista = [];
      for (let d = 0; d < CP.length; d++) if (CP[d].rareza === rr && j.tiene("companeros", d)) lista.push(d);
      if (lista.length) return lista;
    }
    return [];
  };
  j.puedeSintetizar = function (k) {
    return j.tiene("companeros", k) && j.alMaximo("companeros", k) && CP[k].rareza < B.rarezasGacha.length - 1 &&
      g.misCompaneros[k].copias >= P.sintesisFragmentos && j.destinosSintesis(k).length > 0;
  };
  // Hace una síntesis. Devuelve el n° del compañero que recibió el fragmento (o -1).
  j.sintetizar = function (k) {
    if (!j.puedeSintetizar(k)) return -1;
    const lista = j.destinosSintesis(k), d = lista[Math.floor(azar() * lista.length) % lista.length];
    g.misCompaneros[k].copias -= P.sintesisFragmentos;
    recibir("companeros", d);
    return d;
  };

  j.dpsHabilidades = function () {
    return j.equipados("habilidades").reduce(function (suma, k) { return suma + j.dpsHabilidad(k); }, 0);
  };

  // ---- Habilidades (nombres de antes, siguen sirviendo) ----
  j.miHabilidad = function (k) { return g.misHabilidades[k]; };
  j.tieneHabilidad = function (k) { return j.tiene("habilidades", k); };
  j.nivelHabilidad = function (k) { return j.nivelDe("habilidades", k); };
  j.copiasParaSubir = function (k) { return j.copiasPara("habilidades", k); };
  j.habilidadAlMaximo = function (k) { return j.alMaximo("habilidades", k); };
  j.puedeSubirHabilidad = function (k) { return j.puedeSubir("habilidades", k); };
  j.subirHabilidad = function (k) { return j.subir("habilidades", k); };
  j.subirTodas = function () { return j.subirTodo("habilidades"); };
  j.habilidadesPorPoder = function () { return j.porPoder("habilidades"); };
  // Daño de un uso (× ATK actual). Si no la tenés, como si fuera nivel 1. Hada: + daño de habilidades.
  j.danoHabilidad = function (k, nivel) {
    const n = nivel || Math.max(1, j.nivelHabilidad(k));
    return H[k].dano * (1 + P.habilidadDanoPorNivel * (n - 1)) * j.stats.atk * (j.stats.danoHab || 1);
  };
  j.dpsHabilidad = function (k) { return j.danoHabilidad(k) * (1 + (j.stats.criticoHab || 0) * (j.stats.danoCriticoHab || 0)) / H[k].enfriamiento * (j.stats.energia || 1); };
  function recibirHabilidad(k) { recibir("habilidades", k); }
  j.dpsTotal = function () { return j.stats.dps + j.dpsCompaneros() + j.dpsHabilidades() + (j.dpsPoder ? j.dpsPoder() : 0); };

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
    const nuevas = [], items = []; // items: cada tirada en orden {k, rareza, nuevo} para la grilla de "Enhorabuena"
    for (let k = 0; k < cantidad; k++) {
      const r = sortearUna(tipo);
      resultados[r]++;
      g.coleccion[tipo][r]++;
      const h = deRareza(tipo, r);
      const nuevo = h >= 0 && !j.tiene(tipo, h);
      if (h >= 0) { if (nuevo) nuevas.push(h); recibir(tipo, h); }
      items.push({ k: h, rareza: r, nuevo: nuevo });
    }
    const nivelDespues = j.nivelTienda(tipo).nivel;
    j.ultimoSorteo = { tipo: tipo, cantidad: cantidad, resultados: resultados, subioA: nivelDespues > nivelAntes ? nivelDespues : 0, nuevas: nuevas, items: items };
    j.rellenarVacios(tipo); // si tenías lugares vacíos, se llenan solos con lo mejor que salió
    j.calcularStats(); // la posesión suma Vida, Ataque y Defensa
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

  j.elegirCamino = function (camino) {
    if (!j.necesitaElegirCamino() || (camino !== 1 && camino !== 2)) return false;
    g.camino = camino;
    j.calcularStats();
    j.abejaHp = j.stats.hp;
    anotar("¡Ahora sos " + j.fase().nombre + "!");
    return true;
  };

  // ---- Árbol de personajes (dato de Macarena, hoja Personajes) ----
  // Abeja 1-15 → Abeja Aventurera 15-30 → clase en 30 → camino luz u oscuridad en 50 → 70, 100, 150, 200 → despertar.
  const PJ = B.personajes || [];
  // Fases del camino actual (clase 0 + la clase elegida + el camino elegido), de menor a mayor nivel
  j.fasesDe = function (clase, camino) {
    return PJ.filter(function (f) {
      return f.clase === 0 || (f.clase === clase && (f.camino === 0 || f.camino === camino));
    }).sort(function (a, b) { return a.nivel - b.nivel || a.camino - b.camino; });
  };
  // Fase actual (la última alcanzada por nivel). Una partida vieja con clase antes de nivel 30 usa la de su clase.
  j.fase = function () {
    let f = null;
    j.fasesDe(g.clase, g.camino || 0).forEach(function (x) { if (x.nivel <= g.nivel) f = x; });
    if (g.clase > 0 && (!f || f.clase === 0)) f = PJ.find(function (x) { return x.clase === g.clase && x.camino === 0; }) || f;
    return f;
  };
  j.nombrePersonaje = function () { const f = j.fase(); return f ? f.nombre : j.clase().nombre; };
  // Primera fase de cada camino (para la ventana de elegir) y la del despertar
  j.caminos = function () {
    return [1, 2].map(function (c) {
      const fs = PJ.filter(function (f) { return f.clase === g.clase && f.camino === c; }).sort(function (a, b) { return a.nivel - b.nivel; });
      return { camino: c, primera: fs[0], despertar: fs[fs.length - 1] };
    });
  };

  // Apariencia de la abeja = dibujo de la fase (abeja_<skin>.png). Si todavía no está, la pantalla prueba
  // en orden con esta lista: las fases anteriores del mismo camino y después los dibujos viejos (_70, _30, _15).
  j.skinAbeja = function () { const f = j.fase(); return f ? f.skin : "base"; };
  j.skinsAlternativas = function () {
    const f = j.fase(), lista = [];
    j.fasesDe(g.clase, g.camino || 0).forEach(function (x) { if (!f || x.nivel <= f.nivel || x === f) lista.unshift(x.skin); });
    if (g.clase > 0) {
      const clase = ["", "mago", "arquero", "espadachin"][g.clase];
      const viejas = [70, 30, 15].filter(function (n) { return n <= g.nivel; }).map(function (n) { return clase + "_" + n; });
      lista.splice.apply(lista, [lista.indexOf("aventurera") >= 0 ? lista.indexOf("aventurera") : lista.length, 0].concat(viejas.length ? viejas : [clase + "_15"]));
    }
    return lista.filter(function (x, i) { return lista.indexOf(x) === i; });
  };

  // Supuesto: la clase y el nivel multiplican el total (base + equipo).
  j.calcularStats = function () {
    const TB = j.bonosTecnologia(); // Centro de Tecnología: vida, ataque y defensa básicos (los de la abeja sin equipo)
    let hp = P.abejaHp * (1 + (TB.hpBasica || 0)), atk = P.abejaAtk * (1 + (TB.atkBasica || 0)), def = P.abejaDef * (1 + (TB.defBasica || 0));
    const X = {}; // extras del equipo, por código de atributo
    for (let i = 0; i < g.equipo.length; i++) {
      const it = g.equipo[i] = arreglarItem(g.equipo[i]);
      if (!it) continue;
      hp += it.hp; atk += it.atk; def += it.def;
      (it.extras || []).forEach(function (x) { X[x.codigo] = (X[x.codigo] || 0) + x.valor; });
    }
    if (g.itemNuevo) g.itemNuevo = arreglarItem(g.itemNuevo);
    // La fase del personaje suma sus atributos (hoja Personajes)
    const fase = j.fase();
    if (fase) Object.keys(fase.atributos || {}).forEach(function (cod) { X[cod] = (X[cod] || 0) + fase.atributos[cod]; });
    // Pasivas: se suman las de todas las fases ganadas. "<código>PorVida" = por cada 10 % de vida perdida.
    const cadaN = []; let porVida = false;
    (j.pasivasGanadas ? j.pasivasGanadas() : []).forEach(function (f) {
      const e = f.efectosPasiva;
      Object.keys(e).forEach(function (cod) {
        if (cod === "cada") return;
        if (cod === "escudoCada" || cod === "curaCada") { cadaN.push({ tipo: cod, valor: e[cod], cada: e.cada || 6 }); return; }
        if (/PorVida$/.test(cod)) { porVida = true; const b = cod.replace(/PorVida$/, ""); X[b] = (X[b] || 0) + e[cod] * (j._tramoVida || 0); return; }
        X[cod] = (X[cod] || 0) + e[cod];
      });
    });
    // Centro de Tecnología: las mejoras suman a la ficha
    Object.keys(j.bonosTecnologia()).forEach(function (cod) { X[cod] = (X[cod] || 0) + j.bonosTecnologia()[cod]; });
    // Efectos del poder que duran unos segundos
    (j._buffs || []).forEach(function (b) { X[b.codigo] = (X[b.codigo] || 0) + b.valor; });
    const x = function (cod) { return X[cod] || 0; };
    // Posesión de habilidades: suma % a Vida, Ataque y Defensa (como el nivel)
    // Posesión de habilidades y compañeros: suma % a Vida, Ataque y Defensa (como el nivel)
    const c = j.clase(), n = (1 + (g.nivel - 1) * P.nivelBonus) * (1 + j.posesionTotal());
    // Efectos de despliegue de los compañeros (por raza, vale el de mayor rareza)
    const E = j.efectosDespliegue ? j.efectosDespliegue() : {};
    const v = function (cod) { return E[cod] ? E[cod].valor : 0; };
    const v2 = function (cod) { return E[cod] ? E[cod].valor2 : 0; };
    // Ficha completa de atributos: arranca con los valores base de la hoja Atributos
    const st = {};
    ATR.forEach(function (a) { st[a.codigo] = a.abeja; });
    Object.keys(X).forEach(function (cod) { if (st[cod] !== undefined) st[cod] += X[cod]; }); // extras del equipo
    const base0 = function (cod, def) { return st[cod] === undefined ? def + x(cod) : st[cod]; };
    const regen = 1 + v("regen"); // Oruga: más recuperación y curación
    // Bonificaciones % (Bonificación de vida, ataque, defensa y velocidad) van al final, sobre el total
    Object.assign(st, {
      hp: hp * c.hp * n * (1 + base0("bonusHp", 0)),
      atk: atk * c.atk * n * (1 + base0("bonusAtk", 0)),
      def: def * c.def * n * (1 + base0("bonusDef", 0)),
      velocidad: (P.abejaVelocidad + 0.1 * x("velItem")) * c.velocidad * (1 + v("velAtaque")) * (1 + base0("bonusVelocidad", 0)), // Colibrí
      critico: P.abejaCritico + c.critico + v("critico") + x("critico"),                 // Rábano
      danoCritico: P.abejaDanoCritico + c.danoCritico + v("danoCritico") + x("danoCritico"), // Escarabajo
      basico: base0("basico", 1) + v("ataqueBasico") + v("ataqueBasico2"), // Mariquita y Libélula: ataque básico
      criticoHab: base0("criticoHab", 0) + v2("ataqueBasico2"),          // Libélula: crítico de habilidad
      danoHab: base0("danoHab", 1) + v("danoHabilidades"),                 // Hada
      reduccion: Math.min(0.9, base0("reduccion", 0) + v("reduccionDano")), // Ciervo Volante
      atributo: base0("atributo", 1) + v("atributo"),                      // Camaleón: daño de compañero
      combo: base0("combo", 0) + v("combo"),                               // Girasol
      coefCombo: base0("coefCombo", 1) + v("comboDano"),                   // Araña
      contraataque: base0("contraataque", 0) + v("contraataque"),         // Hongo
      coefContraataque: base0("coefContraataque", 1) + v("contraataqueDano"), // Grillo
      curaContraataque: v2("contraataqueDano"),                            // Grillo: recupera % de la vida perdida
      duracionAturdimiento: 1 + v("aturdimiento"),                         // Avispa
      recuperacion: base0("recuperacion", 0) * regen,
      cantidadCuracion: base0("cantidadCuracion", 0) * regen,
      cadaTres: v("cadaTres"),                                             // Cactus
      energia: 1 + v("energia"),                                           // Rocío
      explosion: v("explosion"),                                           // Luciérnaga
      lentitud: v("lentitud"),                                             // Escarcha
      escudo: E.escudo ? { valor: E.escudo.valor, limite: E.escudo.valor2 } : null, // Bicho Bolita
    });
    ["danoCriticoHab", "coefCombo", "coefContraataque", "resCritica"].forEach(function (cod) { if (st[cod] === undefined) st[cod] = 1; });
    st.cadaN = cadaN; st.porVida = porVida;
    j.stats = st;
    const critProm = 1 + Math.min(1, st.critico) * (st.danoCritico - 1);
    st.dps = st.atk * st.velocidad * (critProm * (st.basico + Math.min(1, st.combo) * st.coefCombo) + st.cadaTres / 3) * (1 + (st.danoFinal || 0));
  };

  // Valor de un atributo para mostrar en la ficha (por código)
  j.atributo = function (cod) { return j.stats[cod] === undefined ? 0 : j.stats[cod]; };
  j.atributosMonstruo = function () { return Object.assign({}, MONSTRUO, { hp: j.oleada ? j.oleada.hp : 0, atk: j.oleada ? j.oleada.atk : 0 }); };

  // ------------------------------------------------------------ Mina de las Termitas (modo de Agustin, 17-dic)
  // Hay 2 cuevas y se elige una. En cada cueva sale al azar (hoja Mina, columna Probabilidad):
  //   soldado: pelea contra un Soldado Termita → oro; quita un cuarto de la vida
  //   mena:    una mena para picar → ámbar (el mineral); gasta 1 pico, no quita vida
  //   rey:     (pocas chances) el Rey Termita → más ámbar, más oro y un compañero de rareza baja o media; quita la mitad de la vida
  //   oso:     (muy pocas chances, jackpot) el Oso Mielero → más oro, más ámbar, colmenas, un compañero y una habilidad
  //            de rareza media-alta (no las más altas)
  // El día se termina al quedarse sin picos (15 por día) o sin vida (100 %). Todo se repone al cambiar el día.
  // Agustin: la vida es solo de la mina y vuelve cada día; solo la mena gasta pico; las peleas siempre se ganan si te queda
  // algo de vida (con 25 % igual peleás contra el Rey, ganás y quedás en 0); antes de cada pelea se elige Pelear o Huir.
  // Supuestos míos: el oro es "tantas oleadas" de la etapa actual; las 2 cuevas se ven tapadas (se descubren al elegir);
  // huir no cuesta nada.
  // Profundidad (pedido de Agustin): ganar una pelea o picar una mena baja 1 capa; huir sube 1 a 5 capas; el oso baja 2 a 5
  // de golpe (tabla Capas de la hoja Mina). A más capa, más premios: +minaPorCapa por capa (Agustin: 1 %), y cada
  // minaCapasRareza capas los compañeros y habilidades salen 1 rareza mejor, hasta la rareza tope de la hoja Mina.
  // Supuestos míos: la capa nunca se reinicia (Agustin, 17-dic; se guarda la más honda); 1 rareza cada 5 capas.
  const MINA = B.mina || [];
  const minaOpcion = function (codigo) { return MINA.filter(function (o) { return o.codigo === codigo; })[0]; };
  j.minaOpcion = minaOpcion;
  function minaSortear() {
    let r = azar();
    for (let k = 0; k < MINA.length; k++) { r -= MINA[k].prob; if (r < 0) return MINA[k].codigo; }
    return MINA.length ? MINA[MINA.length - 1].codigo : "mena";
  }
  j.minaPicosDia = function () { return (P.picosPorDia || 15) + (j.bonosTecnologia().piquetasMax || 0); };
  // la hora del celular en milisegundos (las pruebas la cambian para adelantar el reloj)
  j.ahoraMs = function () { return Date.now(); };
  // recarga de la mina (pedido de Agustin, 17-dic): la vida vuelve de a 25 % cada 2 horas y los picos de a 1 cada 30 minutos,
  // con el reloj del celular (también con el juego cerrado). Hasta el máximo; con todo lleno, el reloj no corre.
  function minaRecargar(m) {
    const ahora = j.ahoraMs(), maxP = j.minaPicosDia();
    const cadaV = (P.minaVidaMinutos || 120) * 60000, cuantoV = P.minaVidaRecarga || 0.25, cadaP = (P.minaPicoMinutos || 30) * 60000;
    if (typeof m.vidaT !== "number" || m.vida >= 1 - 1e-9 || m.vidaT > ahora) m.vidaT = ahora;
    else { const n = Math.floor((ahora - m.vidaT) / cadaV); if (n > 0) { m.vida = Math.min(1, m.vida + n * cuantoV); m.vidaT += n * cadaV; if (m.vida >= 1 - 1e-9) { m.vida = 1; m.vidaT = ahora; } } }
    // dinamita (pedido de Agustin): 3 al empezar; después 1 gratis cada 24 h mientras tengas menos que el tope de la recarga
    const cadaD = (P.minaDinamitaHoras || 24) * 3600000, topeD = P.minaDinamitaTope || 1;
    if (typeof m.dinamitaT !== "number" || m.dinamitas >= topeD || m.dinamitaT > ahora) m.dinamitaT = ahora;
    else { const n = Math.floor((ahora - m.dinamitaT) / cadaD); if (n > 0) { m.dinamitas = Math.min(topeD, m.dinamitas + n); m.dinamitaT += n * cadaD; if (m.dinamitas >= topeD) m.dinamitaT = ahora; } }
    if (typeof m.picosT !== "number" || m.picos >= maxP || m.picosT > ahora) m.picosT = ahora;
    else { const n = Math.floor((ahora - m.picosT) / cadaP); if (n > 0) { m.picos = Math.min(maxP, m.picos + n); m.picosT += n * cadaP; if (m.picos >= maxP) m.picosT = ahora; } }
  }
  // segundos que faltan para la próxima recarga de vida / de pico (0 si está lleno)
  j.minaFaltaVida = function () { const m = j.mina(); return m.vida >= 1 - 1e-9 ? 0 : Math.max(0, ((P.minaVidaMinutos || 120) * 60000 - (j.ahoraMs() - m.vidaT)) / 1000); };
  j.minaFaltaDinamita = function () { const m = j.mina(); return m.dinamitas >= (P.minaDinamitaTope || 1) ? 0 : Math.max(0, ((P.minaDinamitaHoras || 24) * 3600000 - (j.ahoraMs() - m.dinamitaT)) / 1000); };
  j.minaFaltaPico = function () { const m = j.mina(); return m.picos >= j.minaPicosDia() ? 0 : Math.max(0, ((P.minaPicoMinutos || 30) * 60000 - (j.ahoraMs() - m.picosT)) / 1000); };
  // { ambar, dia, picos, vida (0 a 1), vidaT, picosT, cuevas: [código, código], elegida (0/1 o -1), capa, capaMax }
  j.mina = function () {
    if (!g.mina || g.mina.filas !== undefined) g.mina = { ambar: (g.mina && g.mina.ambar) || 0, dia: "" }; // partidas viejas: se queda el ámbar
    const m = g.mina, hoy = j.hoy();
    if (typeof m.picos !== "number") { m.picos = j.minaPicosDia(); m.vida = 1; } // mina nueva: llena
    if (typeof m.dinamitas !== "number") m.dinamitas = P.minaDinamitasInicio === undefined ? 3 : P.minaDinamitasInicio; // la primera vez
    m.dia = hoy; // la capa nunca se reinicia: queda donde la dejaste (pedido de Agustin, 17-dic)
    minaRecargar(m);
    if (!m.capa) m.capa = 1;
    if (!m.cuevas) { m.cuevas = [minaSortear(), minaSortear()]; m.elegida = -1; }
    return m;
  };
  j.minaTerminada = function () { const m = j.mina(); return m.picos <= 0 || m.vida <= 1e-9; };
  // oro de una opción: tantas oleadas de bichos de la etapa actual (con el oro extra de la tecnología)
  j.minaMult = function (capa) { return 1 + (P.minaPorCapa || 0) * (Math.min(Math.max(1, capa || j.mina().capa), P.minaCapaTope || Infinity) - 1); }; // hasta la capa tope (Agustin: 300) // premios según la profundidad
  j.minaOro = function (o, capa) { return Math.round((o.oro || 0) * j.datosOla(Math.max(1, g.etapa), 1).oro * (1 + (j.bonosTecnologia().oroExtra || 0)) * j.minaMult(capa)); };
  j.minaAmbar = function (o, capa) { return Math.round((o.ambar || 0) * (1 + (j.bonosTecnologia().ambarExtra || 0)) * j.minaMult(capa)); };
  j.minaColmenas = function (o, capa) { return Math.round((o.colmenas || 0) * j.minaMult(capa)); };
  function sortearCapas(chances) { let r = azar(); for (let k = 0; k < chances.length; k++) { r -= chances[k]; if (r < 0) return k + 1; } return chances.length; }
  // vida del rival para que la pelea dure lo que dice la hoja (con todo el daño de la abeja)
  j.minaVidaRival = function (o) { return Math.max(1, Math.round(j.dpsTotal() * (1 + (j.stats.danoJefe || 0)) * (o.segundos || 1))); };
  // elegir una cueva (0 = izquierda, 1 = derecha). Devuelve la opción o "" con el motivo
  j.minaElegir = function (i) {
    const m = j.mina();
    if (j.minaTerminada()) return "Sin vida o sin picos: esperá a que se recarguen";
    if (m.elegida >= 0) return "";
    m.elegida = i;
    return minaOpcion(m.cuevas[i]);
  };
  // Huir (pedido de Agustin: antes de cada pelea se elige Pelear o Huir): no cuesta nada ni da nada; salen 2 cuevas nuevas
  // huir sube de 1 a 5 capas (nunca más arriba de la 1). Devuelve { subio, capa } o null si no había nada elegido
  j.minaHuir = function () {
    const m = j.mina(); if (m.elegida < 0) return null;
    const k = sortearCapas(B.minaHuirSube || [1]), antes = m.capa;
    m.capa = Math.max(1, m.capa - k); m.cuevas = null; j.mina();
    return { subio: antes - m.capa, capa: m.capa };
  };
  // rarezas de compañeros y habilidades de una opción en esa capa: { min, max } (suben con la profundidad hasta el tope)
  j.minaRarezas = function (o, capa) {
    const sube = Math.floor((Math.max(1, capa || j.mina().capa) - 1) / Math.max(1, P.minaCapasRareza || 5)), tope = Math.max(o.rarezaMax || 0, o.rarezaTope || 0);
    return { min: Math.min((o.rarezaMin || 0) + sube, tope), max: Math.min((o.rarezaMax || 0) + sube, tope) };
  };
  // una rareza entre la mínima y la máxima, con las chances de la tienda (las bajas salen más)
  function rarezaMina(tipo, min, max) {
    const prob = B.rarezasGacha.map(function (x) { return tipo === "companeros" ? x.probCompanero : x.probHabilidad; });
    let total = 0; for (let r = min; r <= max; r++) total += prob[r];
    let t = azar() * total;
    for (let r = min; r <= max; r++) { if (t < prob[r]) return r; t -= prob[r]; }
    return max;
  }
  // terminó la cueva elegida (pelea ganada o mena picada): da los premios, cobra la vida o el pico y abre 2 cuevas nuevas
  // conDinamita: la mena se rompió con una dinamita (no gasta picos)
  j.minaCobrar = function (conDinamita) {
    const m = j.mina();
    if (m.elegida < 0) return null;
    const o = minaOpcion(m.cuevas[m.elegida]), otra = m.cuevas[1 - m.elegida];
    const usoDinamita = !!conDinamita && o.codigo === "mena" && m.dinamitas > 0;
    const capa = m.capa;
    const pr = { codigo: o.codigo, nombre: o.nombre, oro: j.minaOro(o, capa), ambar: j.minaAmbar(o, capa), colmenas: j.minaColmenas(o, capa), items: [], otra: otra, capa: capa };
    g.oro += pr.oro; m.ambar += pr.ambar; g.taps += pr.colmenas;
    [["companeros", o.companeros || 0], ["habilidades", o.habilidades || 0]].forEach(function (d) {
      for (let n = 0; n < d[1]; n++) {
        const rz = j.minaRarezas(o, capa), r = rarezaMina(d[0], rz.min, rz.max), k = deRareza(d[0], r);
        if (k < 0) continue;
        const nuevo = !j.tiene(d[0], k);
        g.coleccion[d[0]][r]++; recibir(d[0], k);
        pr.items.push({ tipo: d[0], k: k, rareza: r, nuevo: nuevo });
      }
    });
    if (pr.items.length) { j.rellenarVacios("companeros"); j.rellenarVacios("habilidades"); j.calcularStats(); }
    m.vida = Math.max(0, m.vida - (o.vida || 0));
    if (usoDinamita) { m.dinamitas--; pr.dinamita = true; } else m.picos = Math.max(0, m.picos - (o.picos || 0));
    if (o.dinamita && azar() < o.dinamita) { m.dinamitas++; pr.dinamitaGanada = 1; } // a veces los jefes y el oso dan 1 dinamita
    pr.bajo = o.codigo === "oso" ? sortearCapas(B.minaOsoBaja || [0, 1]) : 1; // el oso baja de golpe 2 a 5 capas
    m.capa = capa + pr.bajo; m.capaMax = Math.max(m.capaMax || 0, m.capa);
    m.cuevas = null; j.mina();
    return pr;
  };

  // ------------------------------------------------------------ Centro de Tecnología de la Reina Abeja (como el de LoM)
  // Un árbol largo de mejoras (hoja Tecnologia, fichas de LoM). Cada nivel se paga con ámbar de la mina y después
  // se investiga un rato (una mejora a la vez, como LoM). Se abre cuando las que pide están al máximo.
  const TEC = B.tecnologia || [];
  j.TECNOLOGIA = TEC;
  j.tec = function () { if (!g.tecnologia) g.tecnologia = { niveles: {}, investigando: null }; return g.tecnologia; };
  j.nivelTec = function (t) { return j.tec().niveles[t.n] || 0; };
  // Costo y tiempo del próximo nivel: suben un % por nivel (crecimiento) o, si la hoja tiene "suma por nivel", una cantidad fija (como LoM)
  j.costoTec = function (t) { const n = j.nivelTec(t); return n >= t.niveles ? 0 : Math.round(t.sumaCosto ? t.costo + t.sumaCosto * n : t.costo * Math.pow(1 + t.crecimiento, n)); };
  const minutosTec = function (t, n) { return t.sumaMinutos ? (t.minutos || 0) + t.sumaMinutos * n : (t.minutos || 0) * Math.pow(1 + t.crecimiento, n); };
  j.velInvestigacion = function () { return 1 + (j.bonosTecnologia().velInvestigacion || 0); };
  // segundos de investigación del próximo nivel (ya con la velocidad de investigación)
  j.tiempoTec = function (t) { return minutosTec(t, j.nivelTec(t)) * 60 / j.velInvestigacion(); };
  j.tecAbierta = function (t) {
    return t.pide.every(function (n) { const o = TEC.filter(function (x) { return x.n === n; })[0]; return !o || j.nivelTec(o) >= o.niveles; });
  };
  j.investigando = function () { const i = j.tec().investigando; return i ? TEC.filter(function (t) { return t.n === i.n; })[0] : null; };
  j.restaTec = function () { const i = j.tec().investigando; return i ? i.resta / j.velInvestigacion() : 0; }; // segundos reales que faltan
  function terminarTec() {
    const T = j.tec(), t = j.investigando();
    T.investigando = null;
    if (!t) return;
    T.niveles[t.n] = j.nivelTec(t) + 1;
    j._bonosTec = null;
    j.calcularStats();
    anotar("¡Tecnología lista: " + t.nombre + " Nv " + T.niveles[t.n] + "!");
  }
  // devuelve "" si se pudo, o el motivo
  j.mejorarTec = function (t) {
    if (j.nivelTec(t) >= t.niveles) return "Ya está al máximo";
    if (!j.tecAbierta(t)) return "Primero completá las mejoras de arriba";
    if (j.tec().investigando) return "Ya se está investigando " + j.investigando().nombre;
    const costo = j.costoTec(t), m = j.mina();
    if (m.ambar < costo) return "Te falta ámbar: cavá en la Mina de las Termitas";
    m.ambar -= costo;
    const seg = minutosTec(t, j.nivelTec(t)) * 60; // en segundos "sin velocidad"
    j.tec().investigando = { n: t.n, resta: seg };
    if (seg <= 0) terminarTec();
    return "";
  };
  // terminar ya con diamantes (como la espera de la colmena: diamantes por minuto que falta)
  j.diamantesTec = function () { return j.tec().investigando ? Math.max(1, Math.ceil(j.restaTec() / 60 * (P.diamantesPorMinuto || 1))) : 0; };
  j.terminarTecYa = function () {
    const d = j.diamantesTec();
    if (!d) return "No hay nada investigándose";
    if (g.diamantes < d) return "Te faltan diamantes";
    g.diamantes -= d; terminarTec(); return "";
  };
  j.tecAvanzar = function (dt) {
    const i = g.tecnologia && g.tecnologia.investigando;
    if (!i) return;
    i.resta -= dt * j.velInvestigacion();
    if (i.resta <= 0) terminarTec();
  };
  j.bonosTecnologia = function () {
    if (j._bonosTec) return j._bonosTec;
    const b = {};
    if (g.tecnologia) TEC.forEach(function (t) { const n = j.nivelTec(t); if (n > 0) b[t.codigo] = (b[t.codigo] || 0) + n * t.valor; });
    return (j._bonosTec = b);
  };

  // ------------------------------------------------------------ Jefe infinito: Escarabajo Infinito
  // Como "Combate contra las Bestias de Lava" de LoM: un jefe que no se muere. Le pegás 30 s; cada vez que se le vacía
  // la barra sube de nivel (y tiene más vida). Los premios dependen del nivel al que llegaste (hoja Jefe infinito).
  // Hay 2 intentos por día: "Desafío" (pelear) o "Superar" (los premios de tu daño más alto, sin pelear).
  // Huir no gasta el intento ni da premios.
  const JI = B.jefeInfinito || [];
  j.hoy = function () { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }; // día del celular
  j.jefeInf = function () {
    if (!g.jefeInfinito) g.jefeInfinito = { dia: "", intentos: 0, mejorDano: 0, mejorNivel: 0 };
    const x = g.jefeInfinito, hoy = j.hoy();
    if (x.dia !== hoy) { x.dia = hoy; x.intentos = P.jefeInfIntentos || 2; } // se reponen cada día
    return x;
  };
  j.jefeInfVida = function (nivel) { return Math.round((P.jefeInfVida || 1000) * Math.pow(1 + (P.jefeInfCrecimiento || 0.12), nivel - 1)); };
  // Con ese daño total: en qué nivel está el jefe y cuánto de la barra de ese nivel ya perdió (0 a 1)
  j.jefeInfNivel = function (dano) {
    let n = 1, d = Math.max(0, dano || 0);
    while (n < 100000) { const v = j.jefeInfVida(n); if (d < v) return { nivel: n, barra: d / v }; d -= v; n++; }
    return { nivel: n, barra: 0 };
  };
  j.jefeInfPremios = function (nivel) {
    let fila = JI[0] || {};
    JI.forEach(function (f) { if (nivel >= f.desde) fila = f; });
    return { oro: fila.oro || 0, diamantes: fila.diamantes || 0, colmenas: fila.colmenas || 0,
      ticketsCompanero: fila.ticketsCompanero || 0, ticketsHabilidad: fila.ticketsHabilidad || 0, ambar: fila.ambar || 0,
      companeros: fila.companeros || 0, habilidades: fila.habilidades || 0 };
  };
  // Un golpe durante el desafío (cada "seg" segundos): el daño por segundo de todo (abeja, compañeros, habilidades y poder),
  // con daño a jefe, un poco de azar y críticos (el promedio queda igual al daño por segundo).
  // base: daño por segundo a usar (por defecto el de todo junto; las mazmorras pasan solo el de la abeja porque
  // ahí los compañeros, habilidades y poder pegan aparte, src/pelea_extras.js)
  j.jefeInfGolpe = function (seg, base) {
    const st = j.stats, p = Math.min(1, Math.max(0, st.critico || 0)), dc = Math.max(1, st.danoCritico || 1);
    const medio = (base === undefined ? j.dpsTotal() : base) * seg * (1 + (st.danoJefe || 0));
    const critico = azar() < p;
    const dano = medio / (1 + p * (dc - 1)) * (critico ? dc : 1) * (0.85 + 0.3 * azar());
    return { dano: Math.max(1, Math.round(dano)), critico: critico };
  };
  // Una rareza al azar con las probabilidades del nivel actual de esa tienda (sin contar como tirada ni para la garantía)
  function rarezaComoTienda(tipo) {
    const prob = j.nivelTienda(tipo).prob;
    let total = 0; for (let i = 0; i < prob.length; i++) total += prob[i];
    let t = azar() * total;
    for (let i = 0; i < prob.length; i++) { if (prob[i] <= 0) continue; if (t < prob[i]) return i; t -= prob[i]; }
    return 0;
  }
  // Da los premios. Los compañeros y habilidades (pedido de Agustin) salen al azar como en la tienda; devuelve cuáles salieron
  function darPremiosJefeInf(pr) {
    g.oro += pr.oro; g.diamantes += pr.diamantes; g.taps += pr.colmenas;
    g.tickets.companeros += pr.ticketsCompanero; g.tickets.habilidades += pr.ticketsHabilidad;
    j.mina().ambar += pr.ambar;
    const items = [];
    [["companeros", pr.companeros || 0], ["habilidades", pr.habilidades || 0]].forEach(function (d) {
      for (let n = 0; n < d[1]; n++) {
        // tope de rareza (pedido de Agustin: las últimas rarezas son muy preciadas para darlas acá)
        const r = Math.min(rarezaComoTienda(d[0]), Math.max(1, P.jefeInfRarezaMax || 4) - 1), k = deRareza(d[0], r);
        if (k < 0) continue;
        const nuevo = !j.tiene(d[0], k);
        g.coleccion[d[0]][r]++; recibir(d[0], k);
        items.push({ tipo: d[0], k: k, rareza: r, nuevo: nuevo });
      }
    });
    items.sort(function (a, b) { return b.rareza - a.rareza; }); // los mejores primero
    if (items.length) { j.rellenarVacios("companeros"); j.rellenarVacios("habilidades"); j.calcularStats(); }
    return items;
  }
  // Terminó el desafío (se acabó el tiempo): gasta 1 intento, guarda el récord y da los premios
  j.jefeInfTerminar = function (dano) {
    const x = j.jefeInf();
    if (x.intentos <= 0) return null;
    x.intentos--;
    const nivel = j.jefeInfNivel(dano).nivel;
    if (dano > x.mejorDano) { x.mejorDano = Math.round(dano); x.mejorNivel = nivel; }
    const premios = j.jefeInfPremios(nivel);
    const items = darPremiosJefeInf(premios);
    return { dano: Math.round(dano), mejor: x.mejorDano, nivel: nivel, premios: premios, items: items };
  };
  // "Superar" (barrido): los premios de tu daño más alto, sin pelear
  j.jefeInfSuperar = function () {
    const x = j.jefeInf();
    if (x.intentos <= 0 || !(x.mejorDano > 0)) return null;
    x.intentos--;
    const premios = j.jefeInfPremios(x.mejorNivel);
    const items = darPremiosJefeInf(premios);
    return { dano: x.mejorDano, mejor: x.mejorDano, nivel: x.mejorNivel, premios: premios, items: items, superar: true };
  };

  // ------------------------------------------------------------ Cámara de Mazmorras: Caza del Oso Mielero
  // Como "A la caza del ladrón de lámparas" de LoM (video de Agustin): elegís la dificultad, tenés 30 s para vencer al
  // oso (que corre asustado) y si lo vencés das 1 llave y ganás colmenas. A más dificultad, más vida y más colmenas.
  // Perder o huir no gasta la llave. "Superar" da los premios de la dificultad más alta vencida sin pelear (gasta 1 llave).
  // Supuestos míos (Agustin los puede cambiar): 3 llaves por día, dificultad máxima 150, vida = 6 veces la del jefe de la
  // etapa con ese número (dificultad 25 = jefe de la etapa 25), colmenas = 20 + 2 x dificultad.
  const MAZ = { llavesPorDia: 3, maxima: 150, osoMultVida: 3, osoColmenasBase: 20, osoColmenasPorNivel: 2, osoSegundos: 30 };
  j.MAZ = MAZ;
  j.mazmorra = function (id) { // { llaves, mejor } de esa mazmorra; las llaves se reponen cada día
    if (!g.mazmorras) g.mazmorras = { dia: "" };
    const m = g.mazmorras, hoy = j.hoy();
    if (m.dia !== hoy) { m.dia = hoy; ["oso", "termitas"].forEach(function (k) { m[k] = m[k] || { mejor: 0 }; m[k].llaves = MAZ.llavesPorDia; }); }
    if (!m[id]) m[id] = { llaves: MAZ.llavesPorDia, mejor: 0 };
    return m[id];
  };
  j.osoVida = function (d) { return Math.max(1, Math.round(j.datosOla(Math.max(1, d), OLAS_POR_ETAPA).hp * MAZ.osoMultVida)); };
  j.osoPremio = function (d) { return { colmenas: MAZ.osoColmenasBase + MAZ.osoColmenasPorNivel * d }; };
  j.osoMaxElegible = function () { return Math.min(MAZ.maxima, j.mazmorra("oso").mejor + 1); };
  // lo venciste en la dificultad d: gasta 1 llave, guarda la más alta y da las colmenas
  j.osoGanar = function (d) {
    const m = j.mazmorra("oso");
    if (m.llaves <= 0) return null;
    m.llaves--; m.mejor = Math.max(m.mejor, d);
    const pr = j.osoPremio(d); g.taps += pr.colmenas;
    return { dificultad: d, premios: pr };
  };
  j.osoSuperar = function () {
    const m = j.mazmorra("oso");
    if (m.llaves <= 0 || !(m.mejor > 0)) return null;
    m.llaves--;
    const pr = j.osoPremio(m.mejor); g.taps += pr.colmenas;
    return { dificultad: m.mejor, premios: pr, superar: true };
  };

  // ------------------------------------------------------------ Cámara de Mazmorras: Tesoro de las Termitas
  // Como "Ruinas Llameantes" de LoM (video de Agustin, 17-dic): 5 jefes seguidos con un solo reloj de 1:20 para los 5.
  // Los jefes también le pegan a la abeja; si se acaba el reloj o la abeja cae, es Derrota (no gasta la llave).
  // Premios como LoM (leídos del video, dificultades 1 a 108):
  //   diamantes: 40 en la 1 y +2 por dificultad hasta la 99; desde la 100, +4 (100 = 240, 108 = 272)
  //   tickets de Habilidades = tickets de Compañeros = (dificultad + 13) / 4 sin decimales (1 = 3, 50 = 15, 100 = 28)
  // Jefes (pedido de Agustin 17-dic): los 4 primeros son el mismo Soldado Termita y el 5.º, el jefe final, es el Rey Termita.
  // Supuestos míos: la vida del jefe k es la del jefe de la etapa con ese número por termVida[k] y su ataque por termAtaque[k]
  // (suben jefe a jefe).
  Object.assign(MAZ, { termSegundos: 80, termJefes: 5, termVida: [1, 1.25, 1.5, 1.75, 2.5], termAtaque: [0.6, 0.7, 0.8, 0.9, 1.1], termCadaGolpe: 1.5 });
  j.termJefe = function (d, k) { return k >= MAZ.termJefes - 1 ? "rey" : "soldado"; }; // qué jefe es el k-ésimo (0-4)
  j.termJefeZona = function (d, k) { return (Math.max(1, d) - 1 + k) % 10 + 1; };        // jefe de zona provisorio mientras falte un dibujo
  j.termVida = function (d, k) { return Math.max(1, Math.round(j.datosOla(Math.max(1, d), OLAS_POR_ETAPA).hp * MAZ.termVida[k])); };
  // daño de un golpe del jefe k a la abeja (con su defensa y su reducción contra jefes)
  j.termGolpe = function (d, k) {
    const atk = j.datosOla(Math.max(1, d), OLAS_POR_ETAPA).atk * MAZ.termAtaque[k];
    return Math.max(1, Math.round(j.danoRecibido(atk) * Math.max(0, 1 - (j.stats.reducJefe || 0))));
  };
  j.termPremio = function (d) {
    d = Math.max(1, d);
    return { diamantes: d < 100 ? 38 + 2 * d : 4 * d - 160, ticketsHabilidad: Math.floor((d + 13) / 4), ticketsCompanero: Math.floor((d + 13) / 4) };
  };
  j.termMaxElegible = function () { return Math.min(MAZ.maxima, j.mazmorra("termitas").mejor + 1); };
  function darPremioTerm(pr) { g.diamantes += pr.diamantes; g.tickets.habilidades += pr.ticketsHabilidad; g.tickets.companeros += pr.ticketsCompanero; }
  // venciste a los 5 jefes en la dificultad d: gasta 1 llave, guarda la más alta y da los premios
  j.termGanar = function (d) {
    const m = j.mazmorra("termitas");
    if (m.llaves <= 0) return null;
    m.llaves--; m.mejor = Math.max(m.mejor, d);
    const pr = j.termPremio(d); darPremioTerm(pr);
    return { dificultad: d, premios: pr };
  };
  // "Superar": los premios de la dificultad más alta vencida, sin pelear (gasta 1 llave)
  j.termSuperar = function () {
    const m = j.mazmorra("termitas");
    if (m.llaves <= 0 || !(m.mejor > 0)) return null;
    m.llaves--;
    const pr = j.termPremio(m.mejor); darPremioTerm(pr);
    return { dificultad: m.mejor, premios: pr, superar: true };
  };

  // ------------------------------------------------------------ Utilidades
  // ------------------------------------------------------------ Misiones (cadena de misiones como la de LoM)
  // Una misión a la vez (hoja Misiones). Derrotar enemigos y abrir colmena cuentan desde que empieza la misión;
  // las demás (etapa, nivel de colmena, nivel de abeja, tiradas y mejoras) miran el total de la partida.
  // Pasada la última, se repiten las de "misionesRepetidas" (como el final de LoM: subir de nivel, etapas…, sin tienda).
  const MIS = B.misiones || [], REP = B.misionesRepetidas || [];
  function contar(cual) { g.contadores[cual] = (g.contadores[cual] || 0) + 1; }
  function crearRepetida() {
    const r = REP[(g.mision - MIS.length) % REP.length];
    if (!r) return null;
    // etapa: la etapa entera siguiente, hasta su jefe X-10 (Agustin: "superar Infinito 1-10")
    const n = r.tipo === "nivelAbeja" ? g.nivel + r.paso : r.tipo === "etapa" ? Math.ceil((g.etapaMaxima + r.paso) / 10) * 10 : r.paso;
    let texto = String(r.texto).replace("{n}", n);
    if (texto.indexOf("{etapa}") >= 0) texto = texto.replace("{etapa}", j.nombreEtapa(j.datosOla(n, 1)));
    return { texto: texto, tipo: r.tipo, cantidad: n, premio: r.premio, premioCantidad: r.premioCantidad, repetida: true };
  }
  j.mision = function () {
    if (MIS[g.mision]) return MIS[g.mision];
    if (!REP.length) return null;
    if (!g.misionRepetida || g.misionRepetida.n !== g.mision) {
      g.misionRepetida = Object.assign(crearRepetida(), { n: g.mision });
      g.misionDesde = g.contadores[g.misionRepetida.tipo] || 0;
    }
    return g.misionRepetida;
  };
  j.metaMision = function (m) { m = m || j.mision(); return !m ? 0 : m.tipo === "etapa" ? 1 : m.cantidad; };
  j.progresoMision = function (m) {
    m = m || j.mision();
    if (!m) return 0;
    const t = g.tiradas || {};
    let n;
    switch (m.tipo) {
      case "etapa": n = g.etapaMaxima >= m.cantidad ? 1 : 0; break; // "Superar Normal 1-9": (0/1) o (1/1), como LoM
      case "nivelColmena": n = g.colmena; break;
      case "nivelAbeja": n = g.nivel; break;
      case "tiradasHabilidad": n = t.habilidades || 0; break;
      case "tiradasCompanero": n = t.companeros || 0; break;
      case "mejorarHabilidad": case "mejorarCompanero": n = g.contadores[m.tipo] || 0; break; // mejoras de toda la partida (si ya mejoraste antes, cuenta)
      default: n = (g.contadores[m.tipo] || 0) - (g.misionDesde || 0);
    }
    return Math.max(0, Math.min(n, j.metaMision(m)));
  };
  j.misionCumplida = function () { const m = j.mision(); return !!m && j.progresoMision(m) >= j.metaMision(m); };
  j.darPremio = function (premio, cantidad) {
    if (premio === "oro") g.oro += cantidad;
    else if (premio === "diamantes") g.diamantes += cantidad;
    else if (premio === "ticketsCompanero") g.tickets.companeros += cantidad;
    else if (premio === "ticketsHabilidad") g.tickets.habilidades += cantidad;
    else if (premio === "ticketsTiempo") g.ticketsTiempo = (g.ticketsTiempo || 0) + cantidad;
    else return false;
    return true;
  };
  // Cobra el premio de la misión cumplida y pasa a la siguiente. Devuelve la misión cobrada (o null).
  j.cobrarMision = function () {
    if (!j.misionCumplida()) return null;
    const m = j.mision();
    j.darPremio(m.premio, m.premioCantidad);
    g.mision++;
    g.misionRepetida = null;
    const sig = j.mision();
    g.misionDesde = sig ? g.contadores[sig.tipo] || 0 : 0;
    anotar("¡Misión cumplida! +" + j.formato(m.premioCantidad) + " " + j.nombrePremio(m.premio));
    return m;
  };
  j.nombrePremio = function (premio) {
    return { oro: "oro", diamantes: "diamantes", ticketsCompanero: "tickets de compañero", ticketsHabilidad: "tickets de habilidad", ticketsTiempo: "tickets de tiempo" }[premio] || premio;
  };

  // ------------------------------------------------------------ Evento de apertura (como "Impulso de Apertura de Servidor" de LoM)
  // Lista fija (hoja Evento apertura): superar etapas da tickets. Cada premio se cobra una vez, tocando "Reclamar".
  // Dura P.eventoAperturaDias desde la primera vez que se juega (hora real: "ahora" en ms, lo pasa la pantalla).
  const EVT = B.eventoApertura || [];
  j.eventoApertura = EVT;
  j.estadoEvento = function (i) { // "falta", "listo" (se puede reclamar) o "cobrado"
    if (!EVT[i]) return null;
    if ((g.eventoCobrados || []).indexOf(i) >= 0) return "cobrado";
    return g.etapaMaxima >= EVT[i].etapa ? "listo" : "falta";
  };
  j.eventoParaCobrar = function () { let n = 0; for (let i = 0; i < EVT.length; i++) if (j.estadoEvento(i) === "listo") n++; return n; };
  j.cobrarEvento = function (i) {
    if (j.estadoEvento(i) !== "listo") return null;
    g.eventoCobrados = (g.eventoCobrados || []).concat([i]);
    j.darPremio(EVT[i].premio, EVT[i].premioCantidad);
    anotar("¡Evento de apertura! +" + j.formato(EVT[i].premioCantidad) + " " + j.nombrePremio(EVT[i].premio));
    return EVT[i];
  };
  // milisegundos que le quedan al evento (la primera vez que se pregunta, empieza a correr)
  j.eventoRestante = function (ahora) {
    if (!EVT.length) return 0;
    if (!(g.eventoInicio > 0)) g.eventoInicio = ahora;
    return Math.max(0, g.eventoInicio + (P.eventoAperturaDias || 14) * 86400000 - ahora);
  };
  j.eventoActivo = function (ahora) { return j.eventoRestante(ahora) > 0; };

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
  if (!g.contadores) g.contadores = {}; // partidas guardadas antes de las misiones
  if (!(g.mision >= 0)) { g.mision = 0; g.misionDesde = 0; }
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

  // Compañeros con nombre. Partidas guardadas antes: los de cada rareza se reparten
  // entre los compañeros de esa rareza (uno por vez, en orden) y se equipan los mejores.
  if (!g.misCompaneros) {
    g.misCompaneros = CP.map(function () { return { nivel: 0, copias: 0 }; });
    const viejos = (g.coleccion && g.coleccion.companeros) || [];
    for (let r = 0; r < viejos.length; r++) {
      const lista = [];
      for (let k = 0; k < CP.length; k++) if (CP[k].rareza === r && !CP[k].evento) lista.push(k);
      for (let c = 0; c < viejos[r] && lista.length; c++) recibir("companeros", lista[c % lista.length]);
    }
    if (g.equipados) g.equipados.companeros = g.equipados.companeros.map(function () { return -1; });
  }
  while (g.misCompaneros.length < CP.length) g.misCompaneros.push({ nivel: 0, copias: 0 });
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
  if (g.equipados.companeros.every(function (k) { return k < 0; })) j.rellenarVacios("companeros"); // partidas migradas

  j.calcularStats();
  empezarOleada();
  return j;
};
