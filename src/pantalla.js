// =====================================================================
// PANTALLA "Juego" (distribución estilo Idle RPG, como Legend of Mushroom):
//   arriba:  perfil (nivel, experiencia, poder), monedas y etapa
//   centro:  la pelea con los números de daño
//   fila:    botón AUTO y las 5 habilidades
//   panel:   inventario: 10 espacios de equipo (izquierda) y casilleros de
//            sistemas futuros (derecha). Los compañeros se ven en su pantalla.
//   abajo:   mejorar colmena, la colmena grande, Auto, noticias y pestañas
// Los rectángulos de color son provisorios: ahí van los sprites del arte.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato, P = A.BALANCE.parametros;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return runtimeScene.getObjects(n) || []; };
const toque = U.toque(runtimeScene);
const tocado = function (o) { return U.tocado(toque, o); };
const dentro = function (x1, y1, x2, y2) { return !!toque && toque.x >= x1 && toque.x <= x2 && toque.y >= y1 && toque.y <= y2; };

U.avanzar(runtimeScene);

const pintor = obj("Dibujo");
const pintorArriba = obj("DibujoArriba");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };

// Zonas fijas (en píxeles de la pantalla de 720 x 1280)
// Fila redonda: AUTO, poder base y 5 habilidades (casilleros de 80, centros cada 102 px)
const FILA = function (k) { const cx = 52 + 102 * k; return { x1: cx - 40, y1: 606, x2: cx + 40, y2: 686, cx: cx }; };
const HAB = function (i) { return FILA(i + 2); };
// Panel de inventario + madera de abajo: un solo dibujo de 720x578 desde y 702. Las casillas
// usan las medidas del panel viejo (1244x667 estirado a 720x355), que coinciden con este.
// Casilleros en el orden del dibujo (centros en px del dibujo); "extra" y los de abajo a la
// derecha quedan para sistemas futuros (montura, artefacto, alas).
const PANEL = { x: 0, y: 702, esc: 0.532, escX: 720 / 1244 };
const CASILLAS = [
  ["arma", 139, 183], ["casco", 323, 183], ["antifaz", 507, 183], ["hombreras", 689, 183], ["extra_1", 915, 183], ["extra_2", 1097, 183],
  ["pechera", 139, 355], ["brazalete", 323, 355], ["guantes", 507, 355], ["cinturon", 689, 355], ["extra_3", 915, 355], ["extra_4", 1097, 355],
  ["pantalones", 139, 527], ["zapatos", 323, 527], ["montura", 507, 527], ["artefacto", 689, 527], ["alas", 915, 527],
];
const centroCasilla = function (c) { return { x: PANEL.x + c[1] * PANEL.escX, y: PANEL.y + c[2] * PANEL.esc }; };
const LADO = 150 * PANEL.esc; // lado de un casillero en pantalla
const sinTilde = function (t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
const COLMENA = { x1: 270, y1: 1058, x2: 450, y2: 1178 };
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
  else if (tocado(btnAuto) || dentro(FILA(0).x1, FILA(0).y1, FILA(0).x2, FILA(0).y2)) g.autoHabilidades = !g.autoHabilidades;
  else if (tocado(btnVelocidad)) estado.velocidad = (estado.velocidad + 1) % U.VELOCIDADES.length;
  else if (tocado(btnReiniciar)) { U.reiniciar(); return; }
  else if (dentro(NAV(1).x1, NAV(1).y1, NAV(1).x2, NAV(1).y2) || tocado(btnCompaneros)) { estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (dentro(NAV(2).x1, NAV(2).y1, NAV(2).x2, NAV(2).y2) || tocado(btnHabilidades)) { estado.mensaje = ""; return U.irA(runtimeScene, "Habilidades"); }
  else if (dentro(NAV(3).x1, NAV(3).y1, NAV(3).x2, NAV(3).y2) || tocado(btnTienda)) { estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); }
  else {
    for (let i = 0; i < j.lugares("habilidades"); i++) {
      const h = HAB(i);
      if (dentro(h.x1, h.y1, h.x2, h.y2)) {
        if (g.equipados.habilidades[i] < 0) { estado.mensaje = ""; return U.irA(runtimeScene, "Habilidades"); } // "+": a equipar
        j.usarHabilidad(i); break;
      }
    }
  }
}
const eligiendo = j.necesitaElegirClase(); // puede haber cambiado con el toque
const s = j.stats, o = j.oleada;

// =====================================================================
// ARRIBA: perfil, monedas y etapa
// =====================================================================
// (el fondo de pradera cubre desde arriba de todo hasta la fila de habilidades)
if (!obj("SprFondo")) R(0, 0, 720, 172, "60;44;30");
// Barra de perfil estilo Legend of Mushroom (dibujos del hilo de arte; si falta alguno, queda el provisorio)
const sprAvatar = obj("SprAvatar"), sprAbeja = obj("SprAbeja");
const marco = obj("SprMarcoAvatar");
const escalaXY = function (spr, ex, ey) { if (spr.setScaleX) { spr.setScaleX(ex); spr.setScaleY(ey); } else spr.setScale(ex); };
if (marco) { marco.setScale(0.42); marco.setX(6); marco.setY(4); } else R(6, 4, 115, 114, "120;80;40");
if (sprAvatar) { sprAvatar.setScale(78 / 180); sprAvatar.setX(22); sprAvatar.setY(18); }
else { R(22, 18, 100, 96, "255;209;26"); R(42, 18, 54, 96, "0;0;0"); R(68, 18, 80, 96, "0;0;0"); }
if (!marco) R(8, 86, 48, 110, "0;0;0", 170);
{ // "Lv N" en la plaquita de abajo a la izquierda del marco
  const t = obj("TxtAvatarNivel");
  if (t) { U.texto(t, "Lv " + g.nivel); const a = t.getAABB(); t.setX(28 - (a.max[0] - a.min[0]) / 2); t.setY(89); }
}
// Nombre (en su cartel de madera) y poder (espadas + número)
{
  const barra = obj("SprBarraNombre"), t = obj("TxtNombre");
  if (barra) { barra.setScale(0.42); barra.setX(118); barra.setY(4); } else R(118, 4, 331, 61, "0;0;0", 150);
  if (t) { U.texto(t, j.clase().nombre); const a = t.getAABB(); t.setX(224 - (a.max[0] - a.min[0]) / 2); t.setY(18); }
  const icono = obj("SprIconoPoder");
  if (icono) { icono.setScale(0.25); icono.setX(334); icono.setY(10); }
  const tp = obj("TxtPoder");
  if (tp) { U.texto(tp, icono ? f(j.dpsTotal()) : "Poder " + f(j.dpsTotal())); tp.setX(icono ? 384 : 340); tp.setY(18); }
}
// Barra de experiencia: se llena tocando la colmena; al llegar al final, sube de nivel
{
  const xpMax = j.experienciaParaSubir(), lleno = xpMax > 0 ? Math.min(1, g.experiencia / xpMax) : 1;
  const barra = obj("SprBarraExp"), relleno = obj("SprRellenoExp");
  const RIEL = { x1: 201, y1: 79, x2: 546, y2: 110 }; // parte marrón de la barra (a escala 0,58)
  if (barra) { barra.setScale(0.58); barra.setX(112); barra.setY(60); } else R(RIEL.x1, RIEL.y1, RIEL.x2, RIEL.y2, "0;0;0", 190);
  if (relleno) {
    U.mostrar(relleno, lleno > 0.005);
    escalaXY(relleno, Math.max(0.01, (RIEL.x2 - RIEL.x1) * lleno / 364), (RIEL.y2 - RIEL.y1) / 59);
    relleno.setX(RIEL.x1); relleno.setY(RIEL.y1);
  } else R(RIEL.x1, RIEL.y1, RIEL.x1 + (RIEL.x2 - RIEL.x1) * lleno, RIEL.y2, "110;200;60");
  const t = obj("TxtExp");
  if (t) {
    U.texto(t, xpMax > 0 ? f(g.experiencia) + "/" + f(xpMax) : "NIVEL MÁXIMO");
    const a = t.getAABB(); t.setX((RIEL.x1 + RIEL.x2) / 2 - (a.max[0] - a.min[0]) / 2); t.setY(RIEL.y1 + 5);
  }
}
// Monedas: contador de madera con "+" y el ícono pegado a la izquierda (oro, diamantes, tickets)
{
  const barras = todos("SprBarraMoneda");
  const iconos = [obj("SprMonedaOro"), obj("SprDiamante"), null];
  const textos = [[obj("TxtOro"), f(g.oro)], [obj("TxtDiamantes"), f(g.diamantes)], [obj("TxtTickets"), f(g.tickets.companeros + g.tickets.habilidades)]];
  [50, 290, 530].forEach(function (x, i) {
    const y = 130, b = barras[i];
    if (b) { b.setScale(0.42); b.setX(x); b.setY(y); } else R(x, y, x + 124, y + 39, "0;0;0", 120);
    const ic = iconos[i];
    // el ícono tapa casi todo el "+" (queda asomando abajo a la derecha, como en la captura)
    if (ic) { ic.setScale(i === 0 ? 0.27 : 0.26); ic.setX(x - 20); ic.setY(y - 8); }
    else if (i === 2) { R(x - 26, y - 2, x + 16, y + 26, "120;60;20"); R(x - 23, y + 1, x + 13, y + 23, "255;200;60"); } // ticket provisorio
    else R(x - 26, y - 4, x + 16, y + 30, i === 0 ? "255;196;0" : "255;120;190");
    const t = textos[i][0];
    if (t) { U.texto(t, textos[i][1]); const a = t.getAABB(); t.setX(x + 77 - (a.max[0] - a.min[0]) / 2); t.setY(y + 9); }
  });
}
// Etapa (arriba de la pelea)
R(150, 176, 570, 210, "0;0;0", 150);
U.texto(obj("TxtEtapa"), "Etapa " + o.etapa + " · " + o.mapa + " " + o.nivel + (o.jefe ? "  ¡JEFE!" : ""));
U.ponerColor(obj("TxtEtapa"), o.jefe ? "255;120;120" : "255;255;255");
{ const t = obj("TxtEtapa"); if (t) { const a = t.getAABB(); t.setX(360 - (a.max[0] - a.min[0]) / 2); t.setY(181); } }
U.texto(btnVelocidad, "x" + U.VELOCIDADES[estado.velocidad]);
U.fondoBoton(pintor, btnVelocidad, true, "255;209;26");
U.fondoBoton(pintor, btnReiniciar, true, "200;200;200");

// =====================================================================
// CENTRO: la pelea
// =====================================================================
if (!obj("SprFondo")) {
  R(0, 172, 720, 600, "120;190;110");    // cielo/pasto provisorio si falta el dibujo del fondo
  R(0, 430, 720, 600, "89;150;77");
}
// Compañeros detrás de la abeja
j.equipados("companeros").forEach(function (r, i) {
  const x = 22 + (i % 2) * 50, y = 300 + Math.floor(i / 2) * 50;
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
  sprAbeja.setX(190 - 320 * sx / 2); sprAbeja.setY(454 - 320 * sy);
} else {
  R(110, 290, 270, 450, "255;209;26");
  R(150, 290, 175, 450, "0;0;0"); R(205, 290, 230, 450, "0;0;0");
}
R(100, 266, 280, 282, "0;0;0", 170);
R(100, 266, 100 + 180 * Math.max(0, j.abejaHp / s.hp), 282, "51;217;51");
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
    sprMonstruo.setScale(esc); sprMonstruo.setX(cx - t / 2); sprMonstruo.setY(454 - t - salto);
    U.ponerColor(sprMonstruo, o.jefe ? "255;140;140" : "255;255;255");
  } else R(cx - t / 2, 450 - t, cx + t / 2, 450, o.jefe ? "140;13;26" : "128;51;153");
  R(450, 266, 630, 282, "0;0;0", 170);
  R(450, 266, 450 + 180 * Math.max(0, j.monstruoHp / o.hp), 282, "230;51;51");
}
U.texto(obj("TxtMonstruo"), !enPelea ? "Avanzando..." : (o.jefe ? "JEFE " : "Monstruos " + j.monstruosRestantes + "  ") + f(Math.max(0, j.monstruoHp)));
// Números de daño: salen del monstruo y suben
{
  estado.numeros = estado.numeros || [];
  const dt = Math.min(0.25, runtimeScene.getTimeManager().getElapsedTime() / 1000);
  j.golpes.splice(0).forEach(function (gp) {
    estado.numeros.push({ dano: gp.dano, tipo: gp.tipo, edad: 0, x: 470 + Math.random() * 110, y: 350 + Math.random() * 60 });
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
if (!obj("SprFondo")) R(0, 600, 720, 702, "50;36;24");
// AUTO (dibujo; apagado se ve gris y dice OFF)
const sprAuto = obj("SprAuto");
if (sprAuto) {
  const c = FILA(0);
  sprAuto.setScale(0.5); sprAuto.setX(c.x1); sprAuto.setY(c.y1);
  U.ponerColor(sprAuto, g.autoHabilidades ? "255;255;255" : "110;110;110");
  U.texto(btnAuto, g.autoHabilidades ? "" : "OFF");
  btnAuto.setX(c.cx - 22); btnAuto.setY(c.y1 + 50);
  U.ponerColor(btnAuto, "255;255;255");
} else {
  U.texto(btnAuto, "AUTO\n" + (g.autoHabilidades ? "ON" : "OFF"));
  U.fondoBoton(pintor, btnAuto, true, g.autoHabilidades ? "255;209;26" : "200;200;200");
}
// Poder base: la abeja hasta elegir clase, después el ícono de la clase
const sprPoder = obj("SprPoder");
if (sprPoder) {
  const c = FILA(1), poder = ["abeja", "mago", "arquero", "espadachin"][g.clase] || "abeja";
  if (sprPoder.__poder !== poder) { sprPoder.__poder = poder; sprPoder.setAnimationName(poder); }
  sprPoder.setScale(0.5); sprPoder.setX(c.x1); sprPoder.setY(c.y1);
}
// Habilidades: "+" si el lugar está vacío (tocalo para equipar); si no, el marco con la rareza.
// La barrita de abajo muestra la carga; con AUTO apagado, cuando se llena se toca para usarla.
{
  const textos = U.todos(runtimeScene, "TxtHabilidad"), marcos = runtimeScene.getObjects("SprHabilidad") || [];
  for (let i = 0; i < j.lugares("habilidades"); i++) {
    const h = HAB(i), r = g.equipados.habilidades[i], t = textos[i], m = marcos[i];
    const vacia = r === undefined || r < 0;
    if (m) {
      if (m.__anim !== (vacia ? "mas" : "marco")) { m.__anim = vacia ? "mas" : "marco"; m.setAnimationName(m.__anim); }
      m.setScale(0.5); m.setX(h.x1); m.setY(h.y1);
    }
    if (vacia) {
      if (!m) R(h.x1, h.y1, h.x2, h.y2, "90;75;60");
      U.texto(t, m ? "" : "vacío"); U.ponerColor(t, "170;160;150");
      continue;
    }
    const carga = j.cargaHabilidad(i), hab = A.BALANCE.habilidades[r], nombre = hab.corto, rareza = hab.rareza;
    if (m) {
      if (m.setOpacity) m.setOpacity(carga >= 1 ? 255 : 210);
      R(h.x1 + 8, h.y2 + 3, h.x2 - 8, h.y2 + 9, "0;0;0", 200);
      R(h.x1 + 8, h.y2 + 3, h.x1 + 8 + (h.x2 - h.x1 - 16) * carga, h.y2 + 9, carga >= 1 ? "255;230;80" : "120;200;255");
      U.texto(t, nombre);
      t.setX(h.cx - nombre.length * 4.2); t.setY(h.y1 + 31);
      U.ponerColor(t, U.COLORES_GACHA[rareza]);
    } else {
      R(h.x1, h.y1, h.x2, h.y2, U.COLORES_GACHA[rareza]);
      R(h.x1, h.y1, h.x2, h.y1 + (h.y2 - h.y1) * (1 - carga), "0;0;0", 150);
      U.texto(t, nombre); U.ponerColor(t, "0;0;0");
    }
    if (carga >= 1 && !g.autoHabilidades) R(h.x1 - 4, h.y2 + 2, h.x2 + 4, h.y2 + 10, "255;255;255"); // lista: tocala
  }
}

// =====================================================================
// PANEL DE EQUIPO (izquierda; la zona de la derecha queda libre)
// =====================================================================
{
  const sprPanel = obj("SprPanel");
  const casillas = runtimeScene.getObjects("SprCasilla") || [], iconos = runtimeScene.getObjects("SprIcono") || [];
  const textos = runtimeScene.getObjects("TxtEspacio") || [];
  if (sprPanel) { sprPanel.setScale(1); sprPanel.setX(0); sprPanel.setY(PANEL.y); } // panel + madera de abajo (720x578)
  else R(PANEL.x, PANEL.y, PANEL.x + 1244 * PANEL.escX, PANEL.y + 667 * PANEL.esc, "235;222;190");
  // espacio de equipo (índice de la planilla) de cada casillero, o -1 si es de un sistema futuro
  const espacioDe = CASILLAS.map(function (c) {
    return A.BALANCE.equipo.findIndex(function (e) { return sinTilde(e.nombre) === c[0]; });
  });
  let nTexto = 0;
  CASILLAS.forEach(function (c, k) {
    const centro = centroCasilla(c), x1 = centro.x - LADO / 2, y1 = centro.y - LADO / 2;
    const esp = espacioDe[k], it = esp >= 0 ? g.equipo[esp] : null;
    const color = it ? U.COLORES_RAREZA[it.rareza % U.COLORES_RAREZA.length] : "255;255;255";
    const cas = casillas[k], ico = iconos[k];
    if (cas) { cas.setScale(PANEL.esc); cas.setX(x1); cas.setY(y1); U.ponerColor(cas, color); }
    else R(x1, y1, x1 + LADO, y1 + LADO, it ? color : "215;200;170");
    if (ico) {
      if (ico.__icono !== c[0]) { ico.__icono = c[0]; ico.setAnimationName(c[0]); }
      const e = PANEL.esc * 0.8;
      ico.setScale(e); ico.setX(centro.x - 72 * e); ico.setY(centro.y - 72 * e - (it ? 8 : 0));
      if (ico.setOpacity) ico.setOpacity(it ? 255 : esp >= 0 ? 150 : 70);
    }
    if (esp >= 0) {
      const t = textos[nTexto++];
      if (!t) return;
      const d = A.BALANCE.equipo[esp];
      U.texto(t, it ? d.stat + " +" + f(it.valor) : (ico ? "" : d.nombre));
      t.setX(x1 + 6); t.setY(y1 + LADO - 24);
      U.ponerColor(t, "255;255;255");
    }
  });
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
  U.rect(pintorArriba, 0, 702, 720, 1057, "40;30;20");
  U.rect(pintorArriba, 32, 714, 352, 900, U.COLORES_RAREZA[n.rareza % U.COLORES_RAREZA.length], 90);
  U.rect(pintorArriba, 368, 714, 688, 900, actual ? U.COLORES_RAREZA[actual.rareza % U.COLORES_RAREZA.length] : "120;120;120", 60);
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
if (!obj("SprPanel")) R(0, 1057, 720, 1180, "60;44;30"); // si no, el fondo de madera
U.texto(btnMejorar, j.colmenaAlMaximo() ? "Colmena\nal máximo" : "Mejorar colmena\n" + f(j.costoMejora()) + " oro");
U.fondoBoton(pintor, btnMejorar, j.puedeMejorar(), "120;200;255");
if (obj("SprPanel")) R(26, 1130, 160, 1176, "0;0;0", 130);
U.texto(obj("TxtColmenaInfo"), "tap +" + f(j.experienciaPorTap()) + " exp\nítems nv " + j.nivelItem());
// Colmena grande (el dibujo, o un rectángulo provisorio si falta)
{
  const activa = j.puedeTocarColmena(), sprColmena = obj("SprColmena");
  const base = obj("SprColmenaBase"), cartel = obj("SprColmenaCartel");
  // Pedestal con almohadón (581x274 a escala 0,26); la placa oscura lleva SOLO el número de taps
  const BASE = { x: 284, y: 1109, esc: 0.26 };
  if (base) { base.setScale(BASE.esc); base.setX(BASE.x); base.setY(BASE.y); }
  if (sprColmena) {
    // la colmena apoyada sobre el almohadón (late un poco cuando se puede tocar)
    const latido = activa ? 1 + 0.03 * Math.sin((estado.tiempo || 0) * 5) : 1, esc = 0.24 * latido;
    const apoyo = base ? BASE.y + 26 : 1176;
    sprColmena.setScale(esc); sprColmena.setX(360 - 220 * esc); sprColmena.setY(apoyo - 360 * esc);
    U.ponerColor(sprColmena, activa ? "255;255;255" : "150;150;150");
  } else R(COLMENA.x1, COLMENA.y1, COLMENA.x2, COLMENA.y2, activa ? "255;176;0" : "150;120;70");
  if (!base) R(310, 1144, 410, 1174, "0;0;0", 170);
  U.texto(btnColmena, String(g.taps));
  U.ponerColor(btnColmena, "255;255;255");
  { const a = btnColmena.getAABB(); btnColmena.setX(BASE.x + 290 * BASE.esc - (a.max[0] - a.min[0]) / 2); btnColmena.setY(BASE.y + 190 * BASE.esc - 12); }
  // Cartelito colgante con el nivel de la colmena (299x441 a escala 0,2; centro del violeta en 150,273)
  const CARTEL = { x: 420, y: 1046, esc: 0.2 };
  if (cartel) { cartel.setScale(CARTEL.esc); cartel.setX(CARTEL.x); cartel.setY(CARTEL.y); }
  else R(430, 1080, 472, 1118, "150;80;220");
  const tn = obj("TxtColmenaNivel");
  if (tn) {
    U.texto(tn, String(g.colmena));
    const a = tn.getAABB(); tn.setX(CARTEL.x + 150 * CARTEL.esc - (a.max[0] - a.min[0]) / 2); tn.setY(CARTEL.y + 273 * CARTEL.esc - (a.max[1] - a.min[1]) / 2);
  }
}
U.texto(btnAutoColmena, "Auto\n" + (g.autoColmena ? "ON" : "OFF"));
U.fondoBoton(pintor, btnAutoColmena, true, g.autoColmena ? "255;209;26" : "200;200;200");

// Noticias: lo último que pasó
R(0, 1180, 720, 1212, "0;0;0", obj("SprPanel") ? 140 : 200);
U.texto(obj("TxtRegistro"), j.registro.length ? j.registro[j.registro.length - 1] : "¡Bienvenida, abeja guerrera!");

// =====================================================================
// PESTAÑAS DE ABAJO
// =====================================================================
const pestanas = [
  [obj("BtnNavJuego"), "Pelea", "255;209;26"],
  [btnCompaneros, "Compañeros\n" + j.equipados("companeros").length + "/" + j.lugares("companeros"), "255;170;220"],
  [btnHabilidades, "Habilidades\n" + j.equipados("habilidades").length + "/" + j.lugares("habilidades"), "170;200;255"],
  [btnTienda, "Tienda", "255;230;150"], // tienda general (adentro, la de tickets y las que vengan)
];
const sprNavTienda = obj("SprNavTienda");
// Ícono de la tienda (puestito con cartel SHOP), centrado en su pestaña
if (sprNavTienda && btnTienda) {
  const c = NAV(3);
  sprNavTienda.setScale(0.5); sprNavTienda.setX((c.x1 + c.x2) / 2 - 32); sprNavTienda.setY(c.y1 + 1);
  btnTienda.setX((c.x1 + c.x2) / 2 - 10); btnTienda.setY(c.y1 + 20); // zona de toque
}
// Ícono de Habilidades (libro de hechizos), igual que la Tienda: solo el dibujo
const sprNavHab = obj("SprNavHabilidades");
if (sprNavHab && btnHabilidades) {
  const c = NAV(2);
  sprNavHab.setScale(0.5); sprNavHab.setX((c.x1 + c.x2) / 2 - 32); sprNavHab.setY(c.y1 + 1);
  btnHabilidades.setX((c.x1 + c.x2) / 2 - 10); btnHabilidades.setY(c.y1 + 20); // zona de toque
}
pestanas.forEach(function (p, i) {
  const c = NAV(i);
  if (i === 3 && sprNavTienda) { U.texto(p[0], ""); return; } // la Tienda es solo su ícono, sin fondo ni texto
  if (i === 2 && sprNavHab) { U.texto(p[0], ""); return; } // Habilidades también
  if (!obj("SprPanel") || i === 0) R(c.x1, c.y1, c.x2, c.y2, i === 0 ? p[2] : "90;70;50");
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
