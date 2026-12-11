// ARCHIVO GENERADO por tools/export_balance.py a partir de la planilla de balance.
// Podés cambiar los números acá mismo (en GDevelop) para probar, pero lo ideal es
// cambiarlos en la planilla y volver a exportar, así no se pierden.
gdjs.abeja = gdjs.abeja || {};
gdjs.abeja.BALANCE = {
  // ---- Parámetros generales (hoja Parametros) ----
  parametros: {
    abejaHp: 100,  // Vida de la abeja sin equipo
    abejaAtk: 10,  // Ataque de la abeja sin equipo
    abejaDef: 5,  // Defensa de la abeja sin equipo
    abejaVelocidad: 1,  // Ataques por segundo
    abejaCritico: 0.05,  // 0.05 = 5 %
    abejaDanoCritico: 1.5,  // 1.5 = el crítico pega 50 % más
    nivelElegirClase: 15,  // Al llegar a este nivel de abeja se elige clase
    monstruoHp: 40,
    monstruoHpCrecimiento: 0.048,  // 0.025 = +2,5 % por nivel
    monstruoAtk: 5,
    monstruoAtkCrecimiento: 0.035,
    monstruosPorOleada: 5,
    jefeCada: 10,
    jefeHp: 8,
    jefeAtk: 2,
    oro: 20,
    oroCrecimiento: 0.02,
    jefeOro: 5,
    taps: 2,
    tapsPorNivel: 0.02,
    jefeTaps: 5,
    colmenaCosto: 4666.67,  // Oro para pasar la colmena de nivel 1 a 2
    colmenaCostoCrecimiento: 0.5,  // 0.3 = cada nivel cuesta 30 % más
    nivelItemPorColmena: 5,  // Nivel del ítem = nivel de colmena × esto
    itemCrecimiento: 0.06,
    companerosEquipados: 5,
    companeroDano: 0.2,  // Daño por golpe de un compañero Normal, × ATK de la abeja
    companeroGolpesPorSeg: 1,
    habilidadesEquipadas: 5,
    habilidadDanoPorNivel: 0.025,  // 0.025 = +2,5 % del daño base por nivel (dato de LoM)
    habilidadCopiasBase: 2,  // Nivel N pide esto + (N − 1) copias
    tiradaChica: 15,
    tiradaGrande: 35,
    tiradaGrandeRepetidaTickets: 30,  // Precio en tickets de repetir la tirada grande
    tiradaChicaDiamantes: 300,
    tiradaGrandeDiamantes: 600,
    garantiaCada: 50,
    ticketsCompaneroJefe: 1,
    ticketsHabilidadJefe: 1,
    diamantesJefe: 5,
    experienciaPorTap: 1,  // La abeja sube de nivel solo con la colmena
    experienciaBase: 5,  // Experiencia del primer nivel
    experienciaCrecimiento: 0.15,  // Cada nivel pide este % más
    nivelBonus: 0.01,  // 0.01 = +1 % por nivel
    nivelMaximo: 100,  // Tope de nivel de la abeja
    ticketsIniciales: 15,
    minutosPorTicketTiempo: 5,
    diamantesPorMinuto: 1,  // para terminar la espera ya
    ticketsTiempoJefe: 1,
    ticketsTiempoIniciales: 3,
    colmenaNivelMaximo: 30,
  },
  // ---- Probabilidad de cada rareza por nivel de colmena (hoja Colmena; niveles 1-3 son datos de Macarena) ----
  // Minutos de espera para llegar a cada nivel de colmena (hoja Colmena, columna V; dato de Macarena)
  esperaColmena: [0, 1, 5, 10, 20, 30, 40, 50, 60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 1200, 1380, 1560, 1740, 1920, 2100, 2280, 2460, 2640, 2820, 3000, 3300],
  // Cuántas veces hay que pagar para subir de cada nivel de colmena al siguiente (hoja Colmena, columna X)
  pagosColmena: [1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 0],
  probColmena: [
    [0.8, 0.15, 0.05, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.735, 0.17, 0.08, 0.015, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.68, 0.2, 0.1, 0.02, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.568665, 0.267522, 0.117009, 0.046804, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.549082, 0.27266, 0.125533, 0.052724, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.517451, 0.271228, 0.131446, 0.057968, 0.021908, 0, 0, 0, 0, 0, 0, 0],
    [0.495777, 0.274305, 0.139934, 0.064796, 0.025188, 0, 0, 0, 0, 0, 0, 0],
    [0.473692, 0.276645, 0.148556, 0.072228, 0.028879, 0, 0, 0, 0, 0, 0, 0],
    [0.446587, 0.275305, 0.155617, 0.079444, 0.032672, 0.010374, 0, 0, 0, 0, 0, 0],
    [0.423439, 0.275537, 0.163945, 0.087881, 0.037174, 0.012023, 0, 0, 0, 0, 0, 0],
    [0.400121, 0.274829, 0.17213, 0.096882, 0.042153, 0.013885, 0, 0, 0, 0, 0, 0],
    [0.374941, 0.271841, 0.17922, 0.105916, 0.0474, 0.015903, 0.004779, 0, 0, 0, 0, 0],
    [0.351447, 0.268963, 0.186655, 0.115826, 0.053316, 0.018219, 0.005575, 0, 0, 0, 0, 0],
    [0.32813, 0.265069, 0.193635, 0.126164, 0.059734, 0.02079, 0.006477, 0, 0, 0, 0, 0],
    [0.304509, 0.259654, 0.199662, 0.136596, 0.066521, 0.023581, 0.00748, 0.001997, 0, 0, 0, 0],
    [0.281879, 0.253711, 0.20536, 0.147519, 0.073893, 0.026679, 0.008617, 0.002341, 0, 0, 0, 0],
    [0.259811, 0.24684, 0.210315, 0.158632, 0.08173, 0.030055, 0.009884, 0.002733, 0, 0, 0, 0],
    [0.238223, 0.238903, 0.214265, 0.169692, 0.089926, 0.033682, 0.011278, 0.003174, 0.000857, 0, 0, 0],
    [0.21762, 0.230366, 0.217483, 0.180852, 0.098578, 0.037606, 0.012821, 0.003673, 0.001, 0, 0, 0],
    [0.197914, 0.221145, 0.219766, 0.191888, 0.107582, 0.041801, 0.01451, 0.004231, 0.001163, 0, 0, 0],
    [0, 0.257371, 0.269227, 0.246829, 0.142339, 0.05633, 0.019909, 0.005909, 0.001638, 0.000449, 0, 0],
    [0, 0.239702, 0.263941, 0.254082, 0.150708, 0.060746, 0.02186, 0.006605, 0.001847, 0.00051, 0, 0],
    [0, 0, 0.331984, 0.335563, 0.204725, 0.084047, 0.030795, 0.00947, 0.002671, 0.000745, 0, 0],
    [0, 0, 0.317051, 0.336492, 0.211157, 0.088293, 0.032939, 0.01031, 0.002933, 0.000825, 0, 0],
    [0, 0, 0, 0.482887, 0.311681, 0.13274, 0.050421, 0.016064, 0.004611, 0.001308, 0.000289, 0],
    [0, 0, 0, 0.473151, 0.314123, 0.136257, 0.052698, 0.017089, 0.004948, 0.001416, 0.000318, 0],
    [0, 0, 0, 0, 0.589648, 0.260509, 0.102585, 0.033861, 0.00989, 0.002854, 0.000652, 0],
    [0, 0, 0, 0, 0.582892, 0.262293, 0.105166, 0.035333, 0.01041, 0.00303, 0.000705, 0.000172],
    [0, 0, 0, 0, 0, 0.623008, 0.254335, 0.086976, 0.02585, 0.00759, 0.001795, 0.000445],
    [0, 0, 0, 0, 0, 0, 0.669945, 0.233195, 0.069917, 0.020707, 0.004983, 0.001255],
  ],
  // ---- Rarezas (hoja Rarezas) ----
  // nombre, multiplicador de stats, aparece en colmena nivel, peso, cambio de peso por nivel, deja de salir en nivel, oro al descartar
  rarezas: [
    {"nombre": "Normal", "mult": 1, "aparece": 1, "peso": 1000, "cambioPeso": -0.1, "dejaDeSalir": 21, "oroDescartar": 5},
    {"nombre": "Útil", "mult": 1.25, "aparece": 1, "peso": 400, "cambioPeso": -0.05, "dejaDeSalir": 23, "oroDescartar": 7},
    {"nombre": "Calidad superior", "mult": 1.6, "aparece": 2, "peso": 150, "cambioPeso": 0, "dejaDeSalir": 25, "oroDescartar": 10},
    {"nombre": "Bien", "mult": 2, "aparece": 4, "peso": 60, "cambioPeso": 0.05, "dejaDeSalir": 27, "oroDescartar": 14},
    {"nombre": "Muy bien", "mult": 2.6, "aparece": 6, "peso": 25, "cambioPeso": 0.08, "dejaDeSalir": 29, "oroDescartar": 21},
    {"nombre": "Excelente", "mult": 3.4, "aparece": 9, "peso": 10, "cambioPeso": 0.1, "dejaDeSalir": 30, "oroDescartar": 31},
    {"nombre": "Épico", "mult": 4.5, "aparece": 12, "peso": 4, "cambioPeso": 0.12, "dejaDeSalir": 99, "oroDescartar": 48},
    {"nombre": "Mítico", "mult": 6, "aparece": 15, "peso": 1.5, "cambioPeso": 0.14, "dejaDeSalir": 99, "oroDescartar": 73},
    {"nombre": "Misterioso", "mult": 8, "aparece": 18, "peso": 0.6, "cambioPeso": 0.15, "dejaDeSalir": 99, "oroDescartar": 113},
    {"nombre": "Ancestral", "mult": 11, "aparece": 21, "peso": 0.25, "cambioPeso": 0.16, "dejaDeSalir": 99, "oroDescartar": 182},
    {"nombre": "Legendario", "mult": 15, "aparece": 25, "peso": 0.1, "cambioPeso": 0.18, "dejaDeSalir": 99, "oroDescartar": 290},
    {"nombre": "Exótico", "mult": 20, "aparece": 28, "peso": 0.04, "cambioPeso": 0.2, "dejaDeSalir": 99, "oroDescartar": 447},
  ],
  // ---- Clases (hoja Clases) ----
  // multiplicadores de hp, atk, def y velocidad; critico y danoCritico se suman
  clases: [
    {"nombre": "Abeja base", "hp": 1, "atk": 1, "def": 1, "velocidad": 1, "critico": 0, "danoCritico": 0, "rol": "Inicio. Sin especialidad."},
    {"nombre": "Mago", "hp": 0.8, "atk": 1.6, "def": 0.7, "velocidad": 0.9, "critico": 0.05, "danoCritico": 0.5, "rol": "Daño alto en área, frágil."},
    {"nombre": "Arquero", "hp": 0.9, "atk": 1.3, "def": 0.8, "velocidad": 1.4, "critico": 0.1, "danoCritico": 0.3, "rol": "Ataca rápido, mucho crítico."},
    {"nombre": "Espadachín", "hp": 1.5, "atk": 1.1, "def": 1.5, "velocidad": 1, "critico": 0.03, "danoCritico": 0.2, "rol": "Tanque, aguanta jefes."},
  ],
  // ---- Espacios de equipo (hoja Equipamiento) ----
  // nombre, stat principal, valor base
  equipo: [
    {"nombre": "Arma", "stat": "ATK", "base": 6},
    {"nombre": "Antifaz", "stat": "ATK", "base": 2},
    {"nombre": "Casco", "stat": "HP", "base": 30},
    {"nombre": "Pechera", "stat": "DEF", "base": 4},
    {"nombre": "Hombreras", "stat": "DEF", "base": 2},
    {"nombre": "Cinturón", "stat": "HP", "base": 20},
    {"nombre": "Guantes", "stat": "ATK", "base": 3},
    {"nombre": "Brazalete", "stat": "ATK", "base": 2},
    {"nombre": "Pantalones", "stat": "HP", "base": 25},
    {"nombre": "Zapatos", "stat": "DEF", "base": 2},
  ],
  // ---- Mapas de 100 niveles (hoja Mapas) ----
  // nombre, salto de HP/ATK/oro contra el mapa anterior, taps extra por oleada
  mapas: [
    {"nombre": "Normal", "saltoHp": 1, "saltoAtk": 1, "saltoOro": 1, "tapsExtra": 0},
    {"nombre": "Medio", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 3.5, "tapsExtra": 1},
    {"nombre": "Difícil", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 3.5, "tapsExtra": 2},
    {"nombre": "HARD", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 3.5, "tapsExtra": 3},
    {"nombre": "Infierno 1", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 3.5, "tapsExtra": 4},
    {"nombre": "Infierno 2", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 3.5, "tapsExtra": 5},
    {"nombre": "Infierno 3", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 3.5, "tapsExtra": 6},
    {"nombre": "Infierno 4", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 3.5, "tapsExtra": 7},
    {"nombre": "Infierno 5", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 3.5, "tapsExtra": 8},
    {"nombre": "Infinito", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 3.5, "tapsExtra": 9},
  ],
  // ---- Rarezas de compañeros y habilidades (hoja Compañeros y habilidades) ----
  // nombre, multiplicador de poder, probabilidad en la tienda de compañeros y en la de habilidades
  rarezasGacha: [
    {"nombre": "Normal", "mult": 1, "probCompanero": 0.5, "probHabilidad": 0.5},
    {"nombre": "Bien", "mult": 1.5, "probCompanero": 0.28, "probHabilidad": 0.28},
    {"nombre": "Excelente", "mult": 2.2, "probCompanero": 0.14, "probHabilidad": 0.14},
    {"nombre": "Mítico", "mult": 3.2, "probCompanero": 0.055, "probHabilidad": 0.055},
    {"nombre": "Misterioso", "mult": 4.5, "probCompanero": 0.018, "probHabilidad": 0.018},
    {"nombre": "Ancestral", "mult": 6.5, "probCompanero": 0.005, "probHabilidad": 0.005},
    {"nombre": "Legendario", "mult": 9, "probCompanero": 0.0017, "probHabilidad": 0.0017},
    {"nombre": "Exótico", "mult": 13, "probCompanero": 0.0003, "probHabilidad": 0.0003},
  ],
  // ---- Habilidades (38, como Legend of Mushroom) (hoja Habilidades) ----
  // nombre, nombre corto, rareza (0 = Normal ... 7 = Exótico), enfriamiento en seg, daño × ATK, posesión por nivel, efecto extra (todavía no se usa), nivel máximo
  habilidades: [
    {"nombre": "Doble Aguijón", "corto": "Aguijones", "rareza": 0, "enfriamiento": 7, "dano": 1.36, "posesion": 0.01, "efecto": "", "nivelMaximo": 300},
    {"nombre": "Ráfaga de Polen", "corto": "Polen", "rareza": 0, "enfriamiento": 7, "dano": 1.655, "posesion": 0.01, "efecto": "", "nivelMaximo": 300},
    {"nombre": "Gota de Miel Gigante", "corto": "Gota", "rareza": 0, "enfriamiento": 9, "dano": 1.94, "posesion": 0.01, "efecto": "", "nivelMaximo": 300},
    {"nombre": "Charco de Miel", "corto": "Charco", "rareza": 1, "enfriamiento": 8, "dano": 2.65, "posesion": 0.015, "efecto": "Ralentiza 40% por 5 s", "nivelMaximo": 250},
    {"nombre": "Grito de Guerra", "corto": "Grito", "rareza": 1, "enfriamiento": 14, "dano": 4.38, "posesion": 0.015, "efecto": "+30% daño propio por 5 s", "nivelMaximo": 250},
    {"nombre": "Granizo de Cera", "corto": "Granizo", "rareza": 1, "enfriamiento": 12, "dano": 3.8, "posesion": 0.015, "efecto": "", "nivelMaximo": 250},
    {"nombre": "Trampa de Cera", "corto": "Trampa", "rareza": 2, "enfriamiento": 8, "dano": 3.94, "posesion": 0.022, "efecto": "Aprisiona 1 s", "nivelMaximo": 200},
    {"nombre": "Vuelo Veloz", "corto": "Vuelo", "rareza": 2, "enfriamiento": 14, "dano": 6.56, "posesion": 0.022, "efecto": "+30% velocidad de ataque por 5 s", "nivelMaximo": 200},
    {"nombre": "Enjambre de Obreras", "corto": "Enjambre", "rareza": 2, "enfriamiento": 10, "dano": 4.8, "posesion": 0.022, "efecto": "", "nivelMaximo": 200},
    {"nombre": "Lluvia de Panales", "corto": "Panales", "rareza": 3, "enfriamiento": 11, "dano": 9.85, "posesion": 0.04, "efecto": "", "nivelMaximo": 160},
    {"nombre": "Raíces de Flor", "corto": "Raíces", "rareza": 3, "enfriamiento": 11, "dano": 7.89, "posesion": 0.04, "efecto": "Aprisiona 1 s", "nivelMaximo": 160},
    {"nombre": "Néctar Pegajoso", "corto": "Néctar", "rareza": 3, "enfriamiento": 11, "dano": 7.89, "posesion": 0.04, "efecto": "Ralentiza 40% por 5 s", "nivelMaximo": 160},
    {"nombre": "Jalea Real", "corto": "Jalea", "rareza": 4, "enfriamiento": 25, "dano": 17.75, "posesion": 0.08, "efecto": "Regenera 5% de la vida máxima durante 30 s", "nivelMaximo": 130},
    {"nombre": "Avispas Aliadas", "corto": "Avispas", "rareza": 4, "enfriamiento": 15, "dano": 15.75, "posesion": 0.08, "efecto": "", "nivelMaximo": 130},
    {"nombre": "Escudo de Panal", "corto": "Escudo", "rareza": 4, "enfriamiento": 19, "dano": 11.83, "posesion": 0.08, "efecto": "Escudo de 20% de vida máxima por 10 s", "nivelMaximo": 130},
    {"nombre": "Estrellas de Miel", "corto": "Estrellas", "rareza": 5, "enfriamiento": 13, "dano": 14.5, "posesion": 0.16, "efecto": "+20% daño de habilidades por 5 s", "nivelMaximo": 100},
    {"nombre": "Llamado de la Colmena", "corto": "Llamado", "rareza": 5, "enfriamiento": 13, "dano": 14.5, "posesion": 0.16, "efecto": "+20% daño de compañeros por 5 s", "nivelMaximo": 100},
    {"nombre": "Castañas Espinosas", "corto": "Castañas", "rareza": 5, "enfriamiento": 18, "dano": 26.64, "posesion": 0.16, "efecto": "Ralentiza 40% por 5 s", "nivelMaximo": 100},
    {"nombre": "Cardo Punzante", "corto": "Cardo", "rareza": 5, "enfriamiento": 15, "dano": 16.57, "posesion": 0.16, "efecto": "−20% ataque enemigo por 5 s", "nivelMaximo": 100},
    {"nombre": "Zumbido Ensordecedor", "corto": "Zumbido", "rareza": 5, "enfriamiento": 12, "dano": 16.35, "posesion": 0.16, "efecto": "−40% velocidad de ataque enemiga por 5 s", "nivelMaximo": 100},
    {"nombre": "Moneda de Miel", "corto": "Moneda", "rareza": 5, "enfriamiento": 13, "dano": 14.5, "posesion": 0.16, "efecto": "+35% daño de ataque básico por 5 s", "nivelMaximo": 100},
    {"nombre": "Chorro de Rocío", "corto": "Rocío", "rareza": 6, "enfriamiento": 16, "dano": 26.82, "posesion": 0.32, "efecto": "Desarma 3 s", "nivelMaximo": 80},
    {"nombre": "Polen Dormilón", "corto": "Dormilón", "rareza": 6, "enfriamiento": 19, "dano": 31.34, "posesion": 0.32, "efecto": "Aturde 1,5 s", "nivelMaximo": 80},
    {"nombre": "Aguijón Final", "corto": "Final", "rareza": 6, "enfriamiento": 9, "dano": 14.43, "posesion": 0.32, "efecto": "Mata directo si tiene menos de 5% de vida", "nivelMaximo": 80},
    {"nombre": "Humo del Apicultor", "corto": "Humo", "rareza": 6, "enfriamiento": 13, "dano": 21.76, "posesion": 0.32, "efecto": "−20% reducción de daño enemiga por 5 s", "nivelMaximo": 80},
    {"nombre": "Guardia de Zánganos", "corto": "Zánganos", "rareza": 6, "enfriamiento": 19, "dano": 44.4, "posesion": 0.32, "efecto": "No puede ser atacado", "nivelMaximo": 80},
    {"nombre": "Tornado de Alas", "corto": "Tornado", "rareza": 6, "enfriamiento": 16, "dano": 26.42, "posesion": 0.32, "efecto": "+15% ataque por 5 s", "nivelMaximo": 80},
    {"nombre": "Rayo de Sol Dorado", "corto": "Rayo Sol", "rareza": 7, "enfriamiento": 24, "dano": 58.29, "posesion": 0.64, "efecto": "Invulnerable 3 s", "nivelMaximo": 60},
    {"nombre": "Aguijón Perforante", "corto": "Perforante", "rareza": 7, "enfriamiento": 19, "dano": 46.63, "posesion": 0.64, "efecto": "Pierde 1,5% de vida máx. por segundo, 5 s", "nivelMaximo": 60},
    {"nombre": "Remolino de Aguijones", "corto": "Remolino", "rareza": 7, "enfriamiento": 19, "dano": 46.63, "posesion": 0.64, "efecto": "−20% daño de ataque básico recibido; +0,5% ataque según vida actual (mín. 10%…)", "nivelMaximo": 60},
    {"nombre": "Abeja Espejo", "corto": "Espejo", "rareza": 7, "enfriamiento": 29, "dano": 20, "posesion": 0.64, "efecto": "Hereda los demás atributos", "nivelMaximo": 60},
    {"nombre": "Flechas de Pétalo", "corto": "Pétalos", "rareza": 7, "enfriamiento": 19, "dano": 46.63, "posesion": 0.64, "efecto": "Cada ataque básico suma 10% del daño por combo…", "nivelMaximo": 60},
    {"nombre": "Rugido del Dragón de Miel", "corto": "Dragón", "rareza": 7, "enfriamiento": 15, "dano": 37.31, "posesion": 0.64, "efecto": "Bonus por cada 10% de reducción de daño…", "nivelMaximo": 60},
    {"nombre": "Luna de Miel Roja", "corto": "Luna Roja", "rareza": 7, "enfriamiento": 8, "dano": 20.98, "posesion": 0.64, "efecto": "Cada uso +50% de daño al siguiente, hasta 3 veces", "nivelMaximo": 60},
    {"nombre": "Cartas de la Reina", "corto": "Cartas", "rareza": 7, "enfriamiento": 19, "dano": 43.3, "posesion": 0.64, "efecto": "+10% crítico de habilidad; +1% por cada 3% de…", "nivelMaximo": 60},
    {"nombre": "Mariposas Soñadoras", "corto": "Mariposas", "rareza": 7, "enfriamiento": 24, "dano": 54.13, "posesion": 0.64, "efecto": "Compañeros +20% crítico; +0,5% por cada 1% de crítico…", "nivelMaximo": 60},
    {"nombre": "Espíritu de la Reina Antigua", "corto": "Reina", "rareza": 7, "enfriamiento": 24, "dano": 54.13, "posesion": 0.64, "efecto": "Compañeros +10% crítico; +5% por cada 1% de crítico…", "nivelMaximo": 60},
    {"nombre": "Constelación de Panal", "corto": "Constelación", "rareza": 7, "enfriamiento": 24, "dano": 54.13, "posesion": 0.64, "efecto": "+10% crítico; +1% daño crítico por cada 5% de crítico, con duración…", "nivelMaximo": 60},
  ],
  // ---- Niveles de las tiendas (hoja Niveles de tienda) ----
  // nivel, tiradas para llegar a ese nivel, probabilidad de cada rareza (Normal ... Exótico)
  nivelesTienda: {
    companeros: [
      {"nivel": 1, "tiradas": 0, "prob": [1, 0, 0, 0, 0, 0, 0, 0]},
      {"nivel": 2, "tiradas": 15, "prob": [0.8, 0.2, 0, 0, 0, 0, 0, 0]},
      {"nivel": 3, "tiradas": 35, "prob": [0.6, 0.3, 0.1, 0, 0, 0, 0, 0]},
      {"nivel": 4, "tiradas": 60, "prob": [0.5, 0.33, 0.15, 0.02, 0, 0, 0, 0]},
      {"nivel": 5, "tiradas": 90, "prob": [0.45, 0.35, 0.17, 0.03, 0, 0, 0, 0]},
      {"nivel": 6, "tiradas": 130, "prob": [0.4, 0.33, 0.22, 0.04, 0.01, 0, 0, 0]},
      {"nivel": 7, "tiradas": 180, "prob": [0.35, 0.3, 0.285, 0.05, 0.015, 0, 0, 0]},
      {"nivel": 8, "tiradas": 250, "prob": [0.3, 0.25, 0.368, 0.06, 0.02, 0.002, 0, 0]},
      {"nivel": 9, "tiradas": 350, "prob": [0.25, 0.25, 0.402, 0.07, 0.025, 0.003, 0, 0]},
      {"nivel": 10, "tiradas": 500, "prob": [0.25, 0.25, 0.3855, 0.08, 0.03, 0.004, 0.0005, 0]},
      {"nivel": 11, "tiradas": 700, "prob": [0.25, 0.25, 0.359, 0.1, 0.035, 0.005, 0.001, 0]},
      {"nivel": 12, "tiradas": 950, "prob": [0.25, 0.25, 0.3324, 0.12, 0.04, 0.006, 0.0015, 0.0001]},
      {"nivel": 13, "tiradas": 1250, "prob": [0.25, 0.25, 0.3058, 0.14, 0.045, 0.007, 0.002, 0.0002]},
      {"nivel": 14, "tiradas": 1600, "prob": [0.25, 0.25, 0.2792, 0.16, 0.05, 0.008, 0.0025, 0.0003]},
      {"nivel": 15, "tiradas": 2000, "prob": [0.25, 0.25, 0.2466, 0.18, 0.06, 0.01, 0.003, 0.0004]},
      {"nivel": 16, "tiradas": 2500, "prob": [0.25, 0.25, 0.2455, 0.18, 0.06, 0.01, 0.004, 0.0005]},
      {"nivel": 17, "tiradas": 3100, "prob": [0.25, 0.25, 0.2445, 0.18, 0.06, 0.01, 0.005, 0.0005]},
      {"nivel": 18, "tiradas": 3800, "prob": [0.25, 0.25, 0.2435, 0.18, 0.06, 0.01, 0.006, 0.0005]},
      {"nivel": 19, "tiradas": 4600, "prob": [0.25, 0.25, 0.2425, 0.18, 0.06, 0.01, 0.007, 0.0005]},
      {"nivel": 20, "tiradas": 5500, "prob": [0.25, 0.25, 0.2414, 0.18, 0.06, 0.01, 0.008, 0.0006]},
      {"nivel": 21, "tiradas": 6500, "prob": [0.25, 0.25, 0.2404, 0.18, 0.06, 0.01, 0.009, 0.0006]},
      {"nivel": 22, "tiradas": 7600, "prob": [0.25, 0.25, 0.2394, 0.18, 0.06, 0.01, 0.01, 0.0006]},
      {"nivel": 23, "tiradas": 8800, "prob": [0.25, 0.25, 0.2383, 0.18, 0.06, 0.01, 0.011, 0.0007]},
      {"nivel": 24, "tiradas": 10100, "prob": [0.25, 0.25, 0.2373, 0.18, 0.06, 0.01, 0.012, 0.0007]},
      {"nivel": 25, "tiradas": 11500, "prob": [0.25, 0.25, 0.2362, 0.18, 0.06, 0.01, 0.013, 0.0008]},
    ],
    habilidades: [
      {"nivel": 1, "tiradas": 0, "prob": [1, 0, 0, 0, 0, 0, 0, 0]},
      {"nivel": 2, "tiradas": 15, "prob": [0.8, 0.2, 0, 0, 0, 0, 0, 0]},
      {"nivel": 3, "tiradas": 35, "prob": [0.6, 0.3, 0.1, 0, 0, 0, 0, 0]},
      {"nivel": 4, "tiradas": 60, "prob": [0.5, 0.33, 0.15, 0.02, 0, 0, 0, 0]},
      {"nivel": 5, "tiradas": 90, "prob": [0.45, 0.35, 0.17, 0.03, 0, 0, 0, 0]},
      {"nivel": 6, "tiradas": 130, "prob": [0.4, 0.33, 0.22, 0.04, 0.01, 0, 0, 0]},
      {"nivel": 7, "tiradas": 180, "prob": [0.35, 0.3, 0.285, 0.05, 0.015, 0, 0, 0]},
      {"nivel": 8, "tiradas": 250, "prob": [0.3, 0.25, 0.368, 0.06, 0.02, 0.002, 0, 0]},
      {"nivel": 9, "tiradas": 350, "prob": [0.25, 0.25, 0.402, 0.07, 0.025, 0.003, 0, 0]},
      {"nivel": 10, "tiradas": 500, "prob": [0.25, 0.25, 0.3855, 0.08, 0.03, 0.004, 0.0005, 0]},
      {"nivel": 11, "tiradas": 700, "prob": [0.25, 0.25, 0.359, 0.1, 0.035, 0.005, 0.001, 0]},
      {"nivel": 12, "tiradas": 950, "prob": [0.25, 0.25, 0.3324, 0.12, 0.04, 0.006, 0.0015, 0.0001]},
      {"nivel": 13, "tiradas": 1250, "prob": [0.25, 0.25, 0.3058, 0.14, 0.045, 0.007, 0.002, 0.0002]},
      {"nivel": 14, "tiradas": 1600, "prob": [0.25, 0.25, 0.2792, 0.16, 0.05, 0.008, 0.0025, 0.0003]},
      {"nivel": 15, "tiradas": 2000, "prob": [0.25, 0.25, 0.2466, 0.18, 0.06, 0.01, 0.003, 0.0004]},
      {"nivel": 16, "tiradas": 2500, "prob": [0.25, 0.25, 0.2455, 0.18, 0.06, 0.01, 0.004, 0.0005]},
      {"nivel": 17, "tiradas": 3100, "prob": [0.25, 0.25, 0.2445, 0.18, 0.06, 0.01, 0.005, 0.0005]},
      {"nivel": 18, "tiradas": 3800, "prob": [0.25, 0.25, 0.2435, 0.18, 0.06, 0.01, 0.006, 0.0005]},
      {"nivel": 19, "tiradas": 4600, "prob": [0.25, 0.25, 0.2425, 0.18, 0.06, 0.01, 0.007, 0.0005]},
      {"nivel": 20, "tiradas": 5500, "prob": [0.25, 0.25, 0.2414, 0.18, 0.06, 0.01, 0.008, 0.0006]},
      {"nivel": 21, "tiradas": 6500, "prob": [0.25, 0.25, 0.2404, 0.18, 0.06, 0.01, 0.009, 0.0006]},
      {"nivel": 22, "tiradas": 7600, "prob": [0.25, 0.25, 0.2394, 0.18, 0.06, 0.01, 0.01, 0.0006]},
      {"nivel": 23, "tiradas": 8800, "prob": [0.25, 0.25, 0.2383, 0.18, 0.06, 0.01, 0.011, 0.0007]},
      {"nivel": 24, "tiradas": 10100, "prob": [0.25, 0.25, 0.2373, 0.18, 0.06, 0.01, 0.012, 0.0007]},
      {"nivel": 25, "tiradas": 11500, "prob": [0.25, 0.25, 0.2362, 0.18, 0.06, 0.01, 0.013, 0.0008]},
    ],
  },
};
