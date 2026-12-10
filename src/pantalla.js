// =====================================================================
// PANTALLA "Juego" (distribución estilo Idle RPG, como Legend of Mushroom):
//   arriba:  perfil (nivel, experiencia, poder), monedas y etapa
//   centro:  la pelea con los números de daño
//   fila:    botón AUTO y las 5 habilidades
//   panel:   10 espacios de equipo (izquierda); la derecha queda libre
//            (los compañeros se ven en su pantalla)
//   abajo:   mejorar colmena, la colmena grande, Auto, noticias y pestañas
// Los rectángulos de color son provisorios: ahí van los sprites del arte.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato, P = A.BALANCE.parametros;
const obj = function (n) { return U.obj(runtimeScene, n); };
const toque = U.toque(runtimeScene);
const tocado = function (o) { return U.tocado(toque, o); };
const dentro = function (x1, y1, x2, y2) { return !!toque && toque.x >= x1 && toque.x <= x2 && toque.y >= y1 && toque.y <= y2; };

U.avanzar(runtimeScene);

const pintor = obj("Dibujo");
const pintorArriba = obj("DibujoArriba");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };

// Zonas fijas (en píxeles de la pantalla de 720 x 1280)
const HAB = function (i) { return { x1: 140 + 112 * i, y1: 660, x2: 228 + 112 * i, y2: 744 }; };
const ESP = function (i) { const c = i % 4, r = Math.floor(i / 4); return { x1: 22 + 106 * c, y1: 766 + 92 * r, x2: 120 + 106 * c, y2: 852 + 92 * r }; };
const COLMENA = { x1: 250, y1: 1054, x2: 470, y2: 1172 };
const NAV = function (i) { return { x1: 180 * i, y1: 1214, x2: 180 * i + 178, y2: 1280 }; };

// ---------- Botones ----------
const btnColmena = obj("BtnColmena"), btnMejorar = obj("BtnMejorar"), btnAutoColmena = obj("BtnAutoColmena");
const btnEquipar = obj("BtnEquipar"), btnDescartar = obj("BtnDescartar");
const btnVelocidad = obj("BtnVelocidad"), btnReiniciar = obj("BtnReiniciar"), btnAuto = obj("BtnAuto");
const btnCompaneros = obj("BtnCompaneros"), btnHabilidades = obj("BtnHabilidades"), btnTienda = obj("BtnTienda");
const botonesClase = [null, obj("BtnMago"), obj("BtnArquero"), obj("BtnEspadachin")];
const hayItem = function () { return !!g.itemNuevo; };

if (j.necesitaElegirClase()) {
  for (let i = 1; i < botonesClase.length; i++) if (tocado(botonesClase[i])) j.elegirClase(i);
} else if (toque) {
  if (hayItem() && tocado(btnEquipar)) j.equipar();
  else if (hayItem() && tocado(btnDescartar)) j.descartar();
  else if (!hayItem() && dentro(COLMENA.x1, COLMENA.y1, COLMENA.x2, COLMENA.y2)) { if (j.puedeTocarColmena()) j.tocarColmena(); }
  else if (tocado(btnMejorar)) j.mejorarColmena();
  else if (tocado(btnAutoColmena)) g.autoColmena = !g.autoColmena;
  else if (tocado(btnAuto)) g.autoHabilidades = !g.autoHabilidades;
  else if (tocado(btnVelocidad)) estado.velocidad = (estado.velocidad + 1) % U.VELOCIDADES.length;
  else if (tocado(btnReiniciar)) { U.reiniciar(); return; }
  else if (dentro(NAV(1).x1, NAV(1).y1, NAV(1).x2, NAV(1).y2) || tocado(btnCompaneros)) { estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (dentro(NAV(2).x1, NAV(2).y1, NAV(2).x2, NAV(2).y2) || tocado(btnHabilidades)) { estado.mensaje = ""; return U.irA(runtimeScene, "Habilidades"); }
  else if (dentro(NAV(3).x1, NAV(3).y1, NAV(3).x2, NAV(3).y2) || tocado(btnTienda)) { estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); }
  else {
    for (let i = 0; i < j.lugares("habilidades"); i++) {
      const h = HAB(i);
      if (dentro(h.x1, h.y1, h.x2, h.y2)) { j.usarHabilidad(i); break; }
    }
  }
}
const eligiendo = j.necesitaElegirClase(); // puede haber cambiado con el toque
const s = j.stats, o = j.oleada;

// =====================================================================
// ARRIBA: perfil, monedas y etapa
// =====================================================================
R(0, 0, 720, 172, "60;44;30");
// Avatar con el nivel (si no está el dibujo, un cuadrado provisorio)
const sprAvatar = obj("SprAvatar"), sprAbeja = obj("SprAbeja");
if (sprAvatar) {
  R(10, 8, 110, 108, "255;209;26");
  sprAvatar.setScale(92 / 180); sprAvatar.setX(14); sprAvatar.setY(12);
} else {
  R(14, 12, 106, 104, "255;209;26");
  R(38, 12, 52, 104, "0;0;0"); R(68, 12, 82, 104, "0;0;0");
}
R(14, 78, 106, 104, "0;0;0", 170);
U.texto(obj("TxtAvatarNivel"), "Nv " + g.nivel);
U.texto(obj("TxtNombre"), j.clase().nombre);
U.texto(obj("TxtPoder"), "Poder " + f(j.dpsTotal()));
// Barra de experiencia: se llena tocando la colmena; al llegar al final, sube de nivel
{
  const xpMax = j.experienciaParaSubir(), lleno = xpMax > 0 ? Math.min(1, g.experiencia / xpMax) : 1;
  R(120, 46, 580, 74, "0;0;0", 190);
  R(120, 46, 120 + 460 * lleno, 74, "80;170;255");
  U.texto(obj("TxtExp"), xpMax > 0 ? f(g.experiencia) + " / " + f(xpMax) + " exp" : "NIVEL MÁXIMO");
}
// Monedas (cada una con su "ícono" provisorio)
R(120, 84, 290, 114, "0;0;0", 120); R(124, 88, 146, 110, "255;196;0");
R(300, 84, 450, 114, "0;0;0", 120); R(304, 88, 326, 110, "120;230;255");
R(460, 84, 610, 114, "0;0;0", 120); R(464, 88, 486, 110, "255;120;190");
U.texto(obj("TxtOro"), f(g.oro));
U.texto(obj("TxtDiamantes"), f(g.diamantes));
U.texto(obj("TxtTickets"), f(g.tickets.companeros + g.tickets.habilidades) + " tickets");
// Etapa
R(150, 126, 570, 166, "0;0;0", 150);
U.texto(obj("TxtEtapa"), "Etapa " + o.etapa + " · " + o.mapa + " " + o.nivel + (o.jefe ? "  ¡JEFE!" : ""));
U.ponerColor(obj("TxtEtapa"), o.jefe ? "255;120;120" : "255;255;255");
U.texto(btnVelocidad, "x" + U.VELOCIDADES[estado.velocidad]);
U.fondoBoton(pintor, btnVelocidad, true, "255;209;26");
U.fondoBoton(pintor, btnReiniciar, true, "200;200;200");

// =====================================================================
// CENTRO: la pelea
// =====================================================================
if (!obj("SprFondo")) {
  R(0, 172, 720, 650, "120;190;110");    // cielo/pasto provisorio si falta el dibujo del fondo
  R(0, 470, 720, 650, "89;150;77");
}
// Compañeros detrás de la abeja
j.equipados("companeros").forEach(function (r, i) {
  const x = 22 + (i % 2) * 50, y = 340 + Math.floor(i / 2) * 55;
  R(x, y, x + 44, y + 44, U.COLORES_GACHA[r]);
});
// Abeja: el dibujo según nivel y clase, "respirando" (pies fijos en el piso)
estado.tiempo = (estado.tiempo || 0) + Math.min(0.25, runtimeScene.getTimeManager().getElapsedTime() / 1000);
if (sprAbeja) {
  const skin = j.skinAbeja();
  if (sprAbeja.__skin !== skin) {
    sprAbeja.__skin = skin;
    // si todavía no está el dibujo de esa evolución, se usa la anterior que haya
    const clase = skin.split("_")[0];
    const probar = [skin].concat([70, 30, 15].map(function (n) { return clase + "_" + n; }), ["base"]);
    for (let k = 0; k < probar.length; k++) {
      sprAbeja.setAnimationName(probar[k]);
      if (sprAbeja.getAnimationName() === probar[k]) break;
    }
  }
  const respira = Math.sin(estado.tiempo * 3), sy = 0.5 * (1 + 0.025 * respira), sx = 0.5 * (1 - 0.012 * respira);
  sprAbeja.setScaleX(sx); sprAbeja.setScaleY(sy);
  sprAbeja.setX(190 - 320 * sx / 2); sprAbeja.setY(494 - 320 * sy);
} else {
  R(110, 330, 270, 490, "255;209;26");
  R(150, 330, 175, 490, "0;0;0"); R(205, 330, 230, 490, "0;0;0");
}
R(100, 306, 280, 322, "0;0;0", 170);
R(100, 306, 100 + 180 * Math.max(0, j.abejaHp / s.hp), 322, "51;217;51");
U.texto(obj("TxtAbeja"), f(Math.max(0, j.abejaHp)) + " / " + f(s.hp));
// Monstruo
const enPelea = j.descansando <= 0;
const sprMonstruo = obj("SprMonstruo");
U.mostrar(sprMonstruo, enPelea);
if (enPelea) {
  const t = o.jefe ? 200 : 140, cx = 540;
  if (sprMonstruo) {
    // el jefe es el mismo monstruo más grande y rojizo (hasta que llegue jefe.png)
    const esc = t / 280, salto = Math.abs(Math.sin((estado.tiempo || 0) * 4)) * 6;
    sprMonstruo.setScale(esc); sprMonstruo.setX(cx - t / 2); sprMonstruo.setY(494 - t - salto);
    U.ponerColor(sprMonstruo, o.jefe ? "255;140;140" : "255;255;255");
  } else R(cx - t / 2, 490 - t, cx + t / 2, 490, o.jefe ? "140;13;26" : "128;51;153");
  R(450, 306, 630, 322, "0;0;0", 170);
  R(450, 306, 450 + 180 * Math.max(0, j.monstruoHp / o.hp), 322, "230;51;51");
}
U.texto(obj("TxtMonstruo"), !enPelea ? "Avanzando..." : (o.jefe ? "JEFE " : "Monstruos " + j.monstruosRestantes + "  ") + f(Math.max(0, j.monstruoHp)));
// Números de daño: salen del monstruo y suben
{
  estado.numeros = estado.numeros || [];
  const dt = Math.min(0.25, runtimeScene.getTimeManager().getElapsedTime() / 1000);
  j.golpes.splice(0).forEach(function (gp) {
    estado.numeros.push({ dano: gp.dano, tipo: gp.tipo, edad: 0, x: 470 + Math.random() * 110, y: 400 + Math.random() * 60 });
  });
  estado.numeros.forEach(function (n) { n.edad += dt; n.y -= 90 * dt; });
  estado.numeros = estado.numeros.filter(function (n) { return n.edad < 0.9; }).slice(-8);
  const textos = U.todos(runtimeScene, "TxtDano");
  const COLOR = { abeja: "255;255;255", critico: "255;80;60", companero: "150;230;255", habilidad: "255;220;60" };
  textos.forEach(function (t, i) {
    const n = estado.numeros[i];
    U.mostrar(t, !!n && enPelea);
    if (!n) return;
    U.texto(t, (n.tipo === "critico" ? "¡" : "") + f(n.dano) + (n.tipo === "critico" ? "!" : ""));
    U.ponerColor(t, COLOR[n.tipo] || COLOR.abeja);
    t.setX(n.x); t.setY(n.y);
  });
}

// =====================================================================
// FILA DE HABILIDADES: AUTO + 5 lugares
// =====================================================================
R(0, 650, 720, 754, "50;36;24");
U.texto(btnAuto, "AUTO\n" + (g.autoHabilidades ? "ON" : "OFF"));
U.fondoBoton(pintor, btnAuto, true, g.autoHabilidades ? "255;209;26" : "200;200;200");
{
  const textos = U.todos(runtimeScene, "TxtHabilidad");
  for (let i = 0; i < j.lugares("habilidades"); i++) {
    const h = HAB(i), r = g.equipados.habilidades[i], t = textos[i];
    if (r === undefined || r < 0) {
      R(h.x1, h.y1, h.x2, h.y2, "90;75;60");
      U.texto(t, "vacío"); U.ponerColor(t, "170;160;150");
      continue;
    }
    const carga = j.cargaHabilidad(i);
    R(h.x1, h.y1, h.x2, h.y2, U.COLORES_GACHA[r]);
    R(h.x1, h.y1, h.x2, h.y1 + (h.y2 - h.y1) * (1 - carga), "0;0;0", 150); // se va destapando al cargar
    if (carga >= 1 && !g.autoHabilidades) R(h.x1 - 4, h.y2 + 2, h.x2 + 4, h.y2 + 6, "255;255;255"); // lista: tocala
    U.texto(t, A.BALANCE.rarezasGacha[r].nombre);
    U.ponerColor(t, "0;0;0");
  }
}

// =====================================================================
// PANEL DE EQUIPO (izquierda; la zona de la derecha queda libre)
// =====================================================================
R(8, 756, 712, 1046, "235;222;190");
{
  const textos = U.todos(runtimeScene, "TxtEspacio");
  for (let i = 0; i < A.BALANCE.equipo.length; i++) {
    const e = ESP(i), it = g.equipo[i], d = A.BALANCE.equipo[i], t = textos[i];
    R(e.x1, e.y1, e.x2, e.y2, it ? U.COLORES_RAREZA[it.rareza % U.COLORES_RAREZA.length] : "210;196;165");
    U.texto(t, d.nombre + (it ? "\n\n" + d.stat + " +" + f(it.valor) : ""));
    U.ponerColor(t, it ? "20;20;20" : "130;115;90");
  }
}

// Ítem nuevo de la colmena: ventana encima del panel de equipo
const item = hayItem();
[obj("TxtItemNuevo"), obj("TxtItemActual"), btnEquipar, btnDescartar].forEach(function (x) { U.mostrar(x, item && !eligiendo); });
if (item && !eligiendo) {
  const n = g.itemNuevo, actual = g.equipo[n.espacio];
  const describir = function (titulo, it, espacio) {
    if (!it) return titulo + "\n" + A.BALANCE.equipo[espacio].nombre + "\n(vacío)";
    const e = A.BALANCE.equipo[it.espacio];
    return titulo + "\n" + e.nombre + " · " + A.BALANCE.rarezas[it.rareza].nombre + "\nNv " + it.nivel + "   " + e.stat + " +" + f(it.valor);
  };
  U.rect(pintorArriba, 8, 756, 712, 1046, "40;30;20");
  U.rect(pintorArriba, 24, 768, 350, 950, U.COLORES_RAREZA[n.rareza % U.COLORES_RAREZA.length], 90);
  U.rect(pintorArriba, 370, 768, 696, 950, actual ? U.COLORES_RAREZA[actual.rareza % U.COLORES_RAREZA.length] : "120;120;120", 60);
  U.texto(obj("TxtItemNuevo"), describir("NUEVO", n));
  U.texto(obj("TxtItemActual"), describir("EQUIPADO", actual, n.espacio));
  U.texto(btnEquipar, j.itemNuevoEsMejor() ? "Equipar (¡mejor!)" : "Equipar");
  U.texto(btnDescartar, "Descartar (+" + f(j.oroAlDescartar(n)) + " oro)");
  [[btnEquipar, "120;230;120"], [btnDescartar, "230;150;120"]].forEach(function (b) {
    const c = U.caja(b[0], 14);
    U.rect(pintorArriba, c.x1, c.y1, c.x2, c.y2, b[1]);
    U.ponerColor(b[0], "0;0;0");
  });
}

// =====================================================================
// ABAJO: mejorar colmena, la colmena, Auto
// =====================================================================
R(0, 1046, 720, 1180, "60;44;30");
U.texto(btnMejorar, j.colmenaAlMaximo() ? "Colmena\nal máximo" : "Mejorar colmena\n" + f(j.costoMejora()) + " oro");
U.fondoBoton(pintor, btnMejorar, j.puedeMejorar(), "120;200;255");
U.texto(obj("TxtColmenaInfo"), "tap +" + f(j.experienciaPorTap()) + " exp\nítems nv " + j.nivelItem());
// Colmena grande (el dibujo, o un rectángulo provisorio si falta)
{
  const activa = j.puedeTocarColmena(), sprColmena = obj("SprColmena");
  if (sprColmena) {
    const latido = activa ? 1 + 0.03 * Math.sin((estado.tiempo || 0) * 5) : 1, esc = 0.36 * latido;
    sprColmena.setScale(esc); sprColmena.setX(360 - 220 * esc); sprColmena.setY(1176 - 360 * esc);
    U.ponerColor(sprColmena, activa ? "255;255;255" : "150;150;150");
    R(300, 1136, 420, 1170, "0;0;0", 170);
    U.texto(btnColmena, g.taps + " taps");
    btnColmena.setX(360 - (String(g.taps).length + 5) * 7.5);
    U.ponerColor(btnColmena, "255;255;255");
  } else {
    R(COLMENA.x1, COLMENA.y1, COLMENA.x2, COLMENA.y2, activa ? "255;176;0" : "150;120;70");
    U.texto(btnColmena, g.taps + " taps");
    U.ponerColor(btnColmena, activa ? "0;0;0" : "60;50;40");
  }
  R(478, 1046, 530, 1090, "150;80;220");
  U.texto(obj("TxtColmenaNivel"), String(g.colmena));
}
U.texto(btnAutoColmena, "Auto\n" + (g.autoColmena ? "ON" : "OFF"));
U.fondoBoton(pintor, btnAutoColmena, true, g.autoColmena ? "255;209;26" : "200;200;200");

// Noticias: lo último que pasó
R(0, 1180, 720, 1212, "0;0;0", 200);
U.texto(obj("TxtRegistro"), j.registro.length ? j.registro[j.registro.length - 1] : "¡Bienvenida, abeja guerrera!");

// =====================================================================
// PESTAÑAS DE ABAJO
// =====================================================================
const pestanas = [
  [obj("BtnNavJuego"), "Pelea", "255;209;26"],
  [btnCompaneros, "Compañeros\n" + j.equipados("companeros").length + "/" + j.lugares("companeros"), "255;170;220"],
  [btnHabilidades, "Habilidades\n" + j.equipados("habilidades").length + "/" + j.lugares("habilidades"), "170;200;255"],
  [btnTienda, "Tienda\n" + (g.tickets.companeros + g.tickets.habilidades) + " tickets", "255;230;150"],
];
pestanas.forEach(function (p, i) {
  const c = NAV(i);
  R(c.x1, c.y1, c.x2, c.y2, i === 0 ? p[2] : "90;70;50");
  R(c.x1 + 6, c.y1 + 6, c.x2 - 6, c.y2 - 6, p[2], i === 0 ? 255 : 200);
  U.texto(p[0], p[1]);
  U.ponerColor(p[0], "0;0;0");
});

// =====================================================================
// ELEGIR CLASE (al llegar a nivel 15)
// =====================================================================
U.mostrar(obj("TxtElegirClase"), eligiendo);
for (let i = 1; i < botonesClase.length; i++) {
  const b = botonesClase[i];
  U.mostrar(b, eligiendo);
  if (eligiendo && b) {
    const c = A.BALANCE.clases[i];
    U.texto(b, c.nombre + "\n" + c.rol + "\nHP ×" + c.hp + "  ATK ×" + c.atk + "  DEF ×" + c.def + "  Vel ×" + c.velocidad);
  }
}
if (eligiendo) {
  U.rect(pintorArriba, 0, 0, 720, 1280, "0;0;0", 210);
  for (let i = 1; i < botonesClase.length; i++) {
    const b = botonesClase[i];
    if (b) { const c = U.caja(b, 18); U.rect(pintorArriba, c.x1, c.y1, c.x2, c.y2, "255;209;26"); U.ponerColor(b, "0;0;0"); }
  }
}
