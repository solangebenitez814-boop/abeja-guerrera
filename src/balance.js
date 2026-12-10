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
    colmenaCosto: 500,  // Oro para pasar la colmena de nivel 1 a 2
    colmenaCostoCrecimiento: 0.5,  // 0.3 = cada nivel cuesta 30 % más
    nivelItemPorColmena: 5,  // Nivel del ítem = nivel de colmena × esto
    itemCrecimiento: 0.06,
    companerosEquipados: 5,
    companeroDano: 0.2,  // Daño por golpe de un compañero Normal, × ATK de la abeja
    companeroGolpesPorSeg: 1,
    habilidadesEquipadas: 5,
    habilidadDano: 1.5,  // Daño por uso de una habilidad Normal, × ATK de la abeja
    habilidadEnfriamiento: 10,  // Segundos entre usos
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
    colmenaNivelMaximo: 30,
  },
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
  // ---- Niveles de las tiendas (hoja Niveles de tienda) ----
  // nivel, tiradas para llegar a ese nivel, probabilidad de cada rareza (Normal ... Exótico)
  nivelesTienda: {
    companeros: [
      {"nivel": 1, "tiradas": 0, "prob": [0.7, 0.25, 0.05, 0, 0, 0, 0, 0]},
      {"nivel": 2, "tiradas": 15, "prob": [0.62, 0.28, 0.09, 0.01, 0, 0, 0, 0]},
      {"nivel": 3, "tiradas": 35, "prob": [0.55, 0.3, 0.12, 0.03, 0, 0, 0, 0]},
      {"nivel": 4, "tiradas": 60, "prob": [0.48, 0.31, 0.15, 0.05, 0.01, 0, 0, 0]},
      {"nivel": 5, "tiradas": 90, "prob": [0.42, 0.31, 0.17, 0.07, 0.025, 0.005, 0, 0]},
      {"nivel": 6, "tiradas": 130, "prob": [0.37, 0.3, 0.19, 0.09, 0.035, 0.012, 0.003, 0]},
      {"nivel": 7, "tiradas": 180, "prob": [0.32, 0.29, 0.21, 0.11, 0.045, 0.019, 0.005, 0.001]},
      {"nivel": 8, "tiradas": 250, "prob": [0.28, 0.28, 0.22, 0.12, 0.06, 0.027, 0.01, 0.003]},
      {"nivel": 9, "tiradas": 350, "prob": [0.24, 0.27, 0.23, 0.13, 0.075, 0.035, 0.015, 0.005]},
      {"nivel": 10, "tiradas": 500, "prob": [0.2, 0.26, 0.24, 0.14, 0.09, 0.045, 0.02, 0.005]},
    ],
    habilidades: [
      {"nivel": 1, "tiradas": 0, "prob": [0.7, 0.25, 0.05, 0, 0, 0, 0, 0]},
      {"nivel": 2, "tiradas": 15, "prob": [0.62, 0.28, 0.09, 0.01, 0, 0, 0, 0]},
      {"nivel": 3, "tiradas": 35, "prob": [0.55, 0.3, 0.12, 0.03, 0, 0, 0, 0]},
      {"nivel": 4, "tiradas": 60, "prob": [0.48, 0.31, 0.15, 0.05, 0.01, 0, 0, 0]},
      {"nivel": 5, "tiradas": 90, "prob": [0.42, 0.31, 0.17, 0.07, 0.025, 0.005, 0, 0]},
      {"nivel": 6, "tiradas": 130, "prob": [0.37, 0.3, 0.19, 0.09, 0.035, 0.012, 0.003, 0]},
      {"nivel": 7, "tiradas": 180, "prob": [0.32, 0.29, 0.21, 0.11, 0.045, 0.019, 0.005, 0.001]},
      {"nivel": 8, "tiradas": 250, "prob": [0.28, 0.28, 0.22, 0.12, 0.06, 0.027, 0.01, 0.003]},
      {"nivel": 9, "tiradas": 350, "prob": [0.24, 0.27, 0.23, 0.13, 0.075, 0.035, 0.015, 0.005]},
      {"nivel": 10, "tiradas": 500, "prob": [0.2, 0.26, 0.24, 0.14, 0.09, 0.045, 0.02, 0.005]},
    ],
  },
};
