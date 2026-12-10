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
    etapaElegirClase: 20,  // Al vencer esta etapa se elige clase
    monstruoHp: 30,
    monstruoHpCrecimiento: 0.025,  // 0.025 = +2,5 % por nivel
    monstruoAtk: 4,
    monstruoAtkCrecimiento: 0.02,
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
    colmenaCostoCrecimiento: 0.3,  // 0.3 = cada nivel cuesta 30 % más
    nivelItemPorColmena: 5,  // Nivel del ítem = nivel de colmena × esto
    itemCrecimiento: 0.06,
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
    {"nombre": "Medio", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 5, "tapsExtra": 1},
    {"nombre": "Difícil", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 5, "tapsExtra": 2},
    {"nombre": "HARD", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 5, "tapsExtra": 3},
    {"nombre": "Infierno 1", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 5, "tapsExtra": 4},
    {"nombre": "Infierno 2", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 5, "tapsExtra": 5},
    {"nombre": "Infierno 3", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 5, "tapsExtra": 6},
    {"nombre": "Infierno 4", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 5, "tapsExtra": 7},
    {"nombre": "Infierno 5", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 5, "tapsExtra": 8},
    {"nombre": "Infinito", "saltoHp": 8, "saltoAtk": 6, "saltoOro": 5, "tapsExtra": 9},
  ],
};
