// =====================================================================
// PANTALLA Y BOTONES. Conecta la lógica (gdjs.abeja.crearJuego) con los
// objetos de la escena: escribe los textos, dibuja los rectángulos de
// colores y detecta los toques en los botones.
// Podés mover los objetos en el editor de la escena: los dibujos y las
// zonas de toque siguen a los objetos.
// =====================================================================
const A = gdjs.abeja;
const CLAVE_GUARDADO = "abeja_guerrera_partida";
const VELOCIDADES = [1, 2, 5];
const COLORES_RAREZA = [
  "190;190;190", "140;217;140", "77;204;77", "90;166;255", "51;115;255", "166;102;255",
  "217;77;242", "255;153;38", "255;90;90", "217;38;38", "255;217;26", "51;255;242",
];

// ---------- Arranque (solo la primera vez) ----------
let estado = runtimeScene.__abeja;
if (!estado) {
  let guardado = null;
  try { guardado = JSON.parse(window.localStorage.getItem(CLAVE_GUARDADO) || "null"); } catch (e) { guardado = null; }
  estado = runtimeScene.__abeja = {
    juego: A.crearJuego(A.BALANCE, guardado), velocidad: 0, timerGuardar: 0,
    tienda: null,          // null, "companeros" o "habilidades"
    verResultados: false,  // true = mostrando "¡Enhorabuena por conseguir!"
  };
  const guardar = function () {
    try { window.localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(estado.juego.guardado)); } catch (e) {}
  };
  estado.guardar = guardar;
  try { document.addEventListener("visibilitychange", guardar); window.addEventListener("pagehide", guardar); } catch (e) {}
}
const j = estado.juego;
const g = j.guardado;

// ---------- Ayudas ----------
const obj = function (nombre) { const l = runtimeScene.getObjects(nombre); return l && l.length ? l[0] : null; };
const texto = function (o, s) { if (!o) return; if (o.setText) o.setText(s); else o.setString(s); };
const mostrar = function (o, si) { if (o) o.hide(!si); };
const ponerColor = function (o, c) { if (o && o.__color !== c) { o.__color = c; o.setColor(c); } };
const caja = function (o, margen) {
  const a = o.getAABB();
  return { x1: a.min[0] - margen, y1: a.min[1] - margen, x2: a.max[0] + margen, y2: a.max[1] + margen };
};
const rect = function (pintor, x1, y1, x2, y2, color, opacidad) {
  if (!pintor) return;
  pintor.setFillColor(color);
  pintor.setFillOpacity(opacidad === undefined ? 255 : opacidad);
  pintor.drawRectangle(x1, y1, x2, y2);
};
const f = j.formato;

// ---------- Toques ----------
const entrada = runtimeScene.getGame().getInputManager();
let toque = null;
if (entrada.isMouseButtonReleased(0)) {
  const xy = runtimeScene.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
  toque = { x: xy[0], y: xy[1] };
}
const tocado = function (o) {
  if (!toque || !o || o.isHidden()) return false;
  const c = caja(o, 14);
  return toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2;
};

// ---------- Avanzar el juego ----------
const dt = Math.min(0.25, runtimeScene.getTimeManager().getElapsedTime() / 1000);
j.avanzar(dt * VELOCIDADES[estado.velocidad]);
estado.timerGuardar += dt;
if (estado.timerGuardar > 3) { estado.timerGuardar = 0; estado.guardar(); }

const pintor = obj("Dibujo");
const pintorArriba = obj("DibujoArriba");
let eligiendo = j.necesitaElegirClase();

// ---------- Botones ----------
const btnColmena = obj("BtnColmena"), btnMejorar = obj("BtnMejorar");
const btnEquipar = obj("BtnEquipar"), btnDescartar = obj("BtnDescartar");
const btnVelocidad = obj("BtnVelocidad"), btnReiniciar = obj("BtnReiniciar");
const botonesClase = [null, obj("BtnMago"), obj("BtnArquero"), obj("BtnEspadachin")];
const btnCompaneros = obj("BtnCompaneros"), btnHabilidades = obj("BtnHabilidades");
const btnSortear15 = obj("BtnSortear15"), btnSortear35 = obj("BtnSortear35"), btnCerrarTienda = obj("BtnCerrarTienda");
const P = A.BALANCE.parametros;

if (eligiendo) {
  estado.tienda = null;
  for (let i = 1; i < botonesClase.length; i++) if (tocado(botonesClase[i])) j.elegirClase(i);
} else if (estado.tienda) {
  // Tienda abierta: solo funcionan sus botones
  if (tocado(btnSortear15)) { if (j.sortear(estado.tienda, P.tiradaChica, false)) estado.verResultados = true; }
  else if (tocado(btnSortear35)) { if (j.sortear(estado.tienda, P.tiradaGrande, estado.verResultados)) estado.verResultados = true; }
  else if (tocado(btnCerrarTienda)) { if (estado.verResultados) estado.verResultados = false; else estado.tienda = null; }
} else {
  if (tocado(btnColmena) && j.puedeTocarColmena()) j.tocarColmena();
  else if (tocado(btnMejorar)) j.mejorarColmena();
  else if (tocado(btnEquipar)) j.equipar();
  else if (tocado(btnDescartar)) j.descartar();
  else if (tocado(btnCompaneros)) { estado.tienda = "companeros"; estado.verResultados = false; }
  else if (tocado(btnHabilidades)) { estado.tienda = "habilidades"; estado.verResultados = false; }
  else if (tocado(btnVelocidad)) estado.velocidad = (estado.velocidad + 1) % VELOCIDADES.length;
  else if (tocado(btnReiniciar)) {
    try { window.localStorage.removeItem(CLAVE_GUARDADO); } catch (e) {}
    runtimeScene.__abeja = null;
    return;
  }
}

eligiendo = j.necesitaElegirClase(); // puede haber cambiado con el toque

// ---------- Textos de arriba ----------
const o = j.oleada;
texto(obj("TxtEtapa"), "Etapa " + o.etapa + " · " + o.mapa + " " + o.nivel + (o.jefe ? "  ¡JEFE!" : ""));
texto(obj("TxtRecursos"), "Oro " + f(g.oro) + "  ·  Taps " + g.taps + "  ·  Diamantes " + f(g.diamantes) + "  ·  " + j.clase().nombre);
const s = j.stats;
texto(obj("TxtStats"), "ATK " + f(s.atk) + "   HP " + f(s.hp) + "   DEF " + f(s.def) + "   Daño/seg " + f(j.dpsTotal()));
texto(btnVelocidad, "x" + VELOCIDADES[estado.velocidad]);

// ---------- Pelea ----------
rect(pintor, 20, 135, 700, 420, "89;140;77"); // pasto de la zona de pelea
const txtAbeja = obj("TxtAbeja"), txtMonstruo = obj("TxtMonstruo");
if (txtAbeja) {
  const x = txtAbeja.getX(), y = txtAbeja.getY();
  // Abeja provisoria: cuadrado amarillo con rayas negras
  rect(pintor, x, y - 130, x + 110, y - 20, "255;209;26");
  rect(pintor, x + 28, y - 130, x + 46, y - 20, "0;0;0");
  rect(pintor, x + 66, y - 130, x + 84, y - 20, "0;0;0");
  // Barra de vida
  rect(pintor, x - 40, y - 190, x + 190, y - 160, "0;0;0", 150);
  rect(pintor, x - 40, y - 190, x - 40 + 230 * Math.max(0, j.abejaHp / s.hp), y - 160, "51;217;51");
  texto(txtAbeja, "Abeja  " + f(Math.max(0, j.abejaHp)) + " / " + f(s.hp));
}
if (txtMonstruo) {
  const x = txtMonstruo.getX(), y = txtMonstruo.getY();
  const enPelea = j.descansando <= 0;
  if (enPelea) {
    const t = o.jefe ? 150 : 100;
    rect(pintor, x + 55 - t / 2, y - 20 - t, x + 55 + t / 2, y - 20, o.jefe ? "140;13;26" : "128;51;153");
    rect(pintor, x - 60, y - 190, x + 170, y - 160, "0;0;0", 150);
    rect(pintor, x - 60, y - 190, x - 60 + 230 * Math.max(0, j.monstruoHp / o.hp), y - 160, "230;51;51");
  }
  texto(txtMonstruo, !enPelea ? "Avanzando..." : (o.jefe ? "JEFE  " : "Monstruos: " + j.monstruosRestantes + "  ") + f(Math.max(0, j.monstruoHp)));
}

// ---------- Colmena ----------
const hayItem = !!g.itemNuevo;
const txtColmena = obj("TxtColmena");
texto(txtColmena, "Colmena nivel " + g.colmena + "   (ítems nivel " + j.nivelItem() + ")");
texto(btnColmena, "TOCAR COLMENA\n(" + g.taps + " taps)");
texto(btnMejorar, j.colmenaAlMaximo() ? "Colmena al máximo" : "Mejorar: " + f(j.costoMejora()) + " oro");
mostrar(btnColmena, !hayItem);
mostrar(btnEquipar, hayItem);
mostrar(btnDescartar, hayItem);
const txtNuevo = obj("TxtItemNuevo"), txtActual = obj("TxtItemActual");
mostrar(txtNuevo, hayItem);
mostrar(txtActual, hayItem);

const describir = function (titulo, it, espacio) {
  if (!it) return titulo + "\n" + A.BALANCE.equipo[espacio].nombre + "\n(vacío)";
  const e = A.BALANCE.equipo[it.espacio];
  return titulo + "\n" + e.nombre + " · " + A.BALANCE.rarezas[it.rareza].nombre + "\nNv " + it.nivel + "   " + e.stat + " +" + f(it.valor);
};
if (hayItem) {
  const n = g.itemNuevo, actual = g.equipo[n.espacio];
  texto(txtNuevo, describir("NUEVO", n));
  ponerColor(txtNuevo, COLORES_RAREZA[n.rareza % COLORES_RAREZA.length]);
  texto(txtActual, describir("EQUIPADO", actual, n.espacio));
  ponerColor(txtActual, actual ? COLORES_RAREZA[actual.rareza % COLORES_RAREZA.length] : "200;200;200");
  texto(btnEquipar, j.itemNuevoEsMejor() ? "Equipar (¡mejor!)" : "Equipar");
  texto(btnDescartar, "Descartar (+" + f(j.oroAlDescartar(n)) + " oro)");
  [txtNuevo, txtActual].forEach(function (t) { if (t) { const c = caja(t, 12); rect(pintor, c.x1, c.y1, c.x2, c.y2, "40;34;24"); } });
}

// Fondo de los botones (gris si no se puede usar)
const fondoBoton = function (b, activo, color) {
  if (!b || b.isHidden()) return;
  const c = caja(b, 14);
  rect(pintor, c.x1, c.y1, c.x2, c.y2, activo ? color : "90;90;90");
  ponerColor(b, activo ? "0;0;0" : "170;170;170");
};
fondoBoton(btnColmena, j.puedeTocarColmena(), "255;196;0");
fondoBoton(btnMejorar, j.puedeMejorar(), "120;200;255");
fondoBoton(btnEquipar, true, "120;230;120");
fondoBoton(btnDescartar, true, "230;150;120");
fondoBoton(btnVelocidad, true, "220;220;220");
texto(btnCompaneros, "Compañeros\n" + g.tickets.companeros + " tickets");
texto(btnHabilidades, "Habilidades\n" + g.tickets.habilidades + " tickets");
fondoBoton(btnCompaneros, true, "255;170;220");
fondoBoton(btnHabilidades, true, "170;200;255");
fondoBoton(btnReiniciar, true, "220;220;220");

// ---------- Equipo (10 espacios, ordenados de arriba a abajo y de izquierda a derecha) ----------
const espacios = (runtimeScene.getObjects("TxtEspacio") || []).slice().sort(function (a, b) {
  return Math.abs(a.getY() - b.getY()) > 5 ? a.getY() - b.getY() : a.getX() - b.getX();
});
for (let i = 0; i < espacios.length && i < A.BALANCE.equipo.length; i++) {
  const t = espacios[i], it = g.equipo[i], e = A.BALANCE.equipo[i];
  texto(t, it ? e.nombre + ": " + e.stat + " +" + f(it.valor) : e.nombre + ": —");
  ponerColor(t, it ? COLORES_RAREZA[it.rareza % COLORES_RAREZA.length] : "150;150;150");
  const c = caja(t, 8);
  rect(pintor, c.x1, c.y1, c.x1 + 320, c.y2, "45;38;28");
}

// ---------- Registro ----------
texto(obj("TxtRegistro"), j.registro.slice(-3).join("\n"));

// ---------- Tiendas de compañeros y habilidades ----------
const enTienda = !!estado.tienda && !eligiendo;
const txtTienda = obj("TxtTienda"), txtTiendaDetalle = obj("TxtTiendaDetalle");
[txtTienda, txtTiendaDetalle, btnSortear15, btnSortear35, btnCerrarTienda].forEach(function (o2) { mostrar(o2, enTienda); });
if (enTienda) {
  const tipo = estado.tienda, nombreTienda = tipo === "companeros" ? "COMPAÑEROS" : "HABILIDADES";
  const RG = A.BALANCE.rarezasGacha;
  rect(pintorArriba, 0, 0, 720, 1280, "20;14;30", 235);
  texto(txtTienda, "TIENDA DE " + nombreTienda + "\nTickets: " + g.tickets[tipo] + "     Diamantes: " + f(g.diamantes) +
    "\nMítico o mejor asegurado en " + (P.garantiaCada - g.garantia[tipo]) + " tiradas");
  let detalle;
  if (estado.verResultados && j.ultimoSorteo) {
    detalle = "¡Enhorabuena por conseguir!\n\n";
    j.ultimoSorteo.resultados.forEach(function (n, r) { if (n > 0) detalle += RG[r].nombre + "  ×" + n + "\n"; });
  } else {
    const usados = j.equipados(tipo);
    detalle = "Usando los " + (tipo === "companeros" ? P.companerosEquipados : P.habilidadesEquipadas) + " mejores:\n";
    if (usados.length === 0) detalle += "(todavía ninguno)\n";
    usados.forEach(function (r) { detalle += "· " + (tipo === "companeros" ? "Compañero " : "Habilidad ") + RG[r].nombre + "\n"; });
    detalle += "\nDaño extra: +" + f(tipo === "companeros" ? j.dpsCompaneros() : j.dpsHabilidades()) + " por segundo";
    const total = g.coleccion[tipo].reduce(function (a, b) { return a + b; }, 0);
    detalle += "\nTenés " + total + " en total";
  }
  texto(txtTiendaDetalle, detalle);
  const etiquetaPrecio = function (cantidad, repetida) {
    const pago = j.comoPagar(tipo, cantidad, repetida), precio = j.precioSorteo(cantidad, repetida);
    if (!pago) return "Sortear " + cantidad + "\n" + precio.tickets + " tickets\no " + precio.diamantes + " diamantes";
    return "Sortear " + cantidad + "\n" + pago.precio + " " + pago.moneda;
  };
  texto(btnSortear15, etiquetaPrecio(P.tiradaChica, false));
  texto(btnSortear35, etiquetaPrecio(P.tiradaGrande, estado.verResultados));
  texto(btnCerrarTienda, "Volver");
  const fondoArriba = function (b, activo, c) {
    const cc = caja(b, 14);
    rect(pintorArriba, cc.x1, cc.y1, cc.x2, cc.y2, activo ? c : "90;90;90");
    ponerColor(b, activo ? "0;0;0" : "170;170;170");
  };
  fondoArriba(btnSortear15, !!j.comoPagar(tipo, P.tiradaChica, false), "255;209;26");
  fondoArriba(btnSortear35, !!j.comoPagar(tipo, P.tiradaGrande, estado.verResultados), "255;209;26");
  fondoArriba(btnCerrarTienda, true, "220;220;220");
}

// ---------- Elegir clase ----------
mostrar(obj("TxtElegirClase"), eligiendo);
for (let i = 1; i < botonesClase.length; i++) {
  const b = botonesClase[i];
  mostrar(b, eligiendo);
  if (eligiendo && b) {
    const c = A.BALANCE.clases[i];
    texto(b, c.nombre + "\n" + c.rol + "\nHP ×" + c.hp + "  ATK ×" + c.atk + "  DEF ×" + c.def + "  Vel ×" + c.velocidad);
  }
}
if (eligiendo) {
  rect(pintorArriba, 0, 0, 720, 1280, "0;0;0", 210);
  for (let i = 1; i < botonesClase.length; i++) {
    const b = botonesClase[i];
    if (b) { const c = caja(b, 18); rect(pintorArriba, c.x1, c.y1, c.x2, c.y2, "255;209;26"); ponerColor(b, "0;0;0"); }
  }
}
