// =====================================================================
// PANTALLA "Juego": la pelea, la colmena, el equipo y la elección de clase.
// Podés mover los objetos en el editor de la escena: los dibujos y las
// zonas de toque siguen a los objetos.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato, P = A.BALANCE.parametros;
const obj = function (n) { return U.obj(runtimeScene, n); };
const toque = U.toque(runtimeScene);
const tocado = function (o) { return U.tocado(toque, o); };

U.avanzar(runtimeScene);

const pintor = obj("Dibujo");
const pintorArriba = obj("DibujoArriba");

// ---------- Botones ----------
const btnColmena = obj("BtnColmena"), btnMejorar = obj("BtnMejorar");
const btnEquipar = obj("BtnEquipar"), btnDescartar = obj("BtnDescartar");
const btnVelocidad = obj("BtnVelocidad"), btnReiniciar = obj("BtnReiniciar");
const btnCompaneros = obj("BtnCompaneros"), btnHabilidades = obj("BtnHabilidades"), btnTienda = obj("BtnTienda");
const botonesClase = [null, obj("BtnMago"), obj("BtnArquero"), obj("BtnEspadachin")];

if (j.necesitaElegirClase()) {
  for (let i = 1; i < botonesClase.length; i++) if (tocado(botonesClase[i])) j.elegirClase(i);
} else {
  if (tocado(btnColmena) && j.puedeTocarColmena()) j.tocarColmena();
  else if (tocado(btnMejorar)) j.mejorarColmena();
  else if (tocado(btnEquipar)) j.equipar();
  else if (tocado(btnDescartar)) j.descartar();
  else if (tocado(btnVelocidad)) estado.velocidad = (estado.velocidad + 1) % U.VELOCIDADES.length;
  else if (tocado(btnCompaneros)) { estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (tocado(btnHabilidades)) { estado.mensaje = ""; return U.irA(runtimeScene, "Habilidades"); }
  else if (tocado(btnTienda)) { estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); }
  else if (tocado(btnReiniciar)) { U.reiniciar(); return; }
}
const eligiendo = j.necesitaElegirClase(); // puede haber cambiado con el toque

// ---------- Textos de arriba ----------
const o = j.oleada;
U.texto(obj("TxtEtapa"), "Etapa " + o.etapa + " · " + o.mapa + " " + o.nivel + (o.jefe ? "  ¡JEFE!" : ""));
U.texto(obj("TxtRecursos"), "Oro " + f(g.oro) + "  ·  Taps " + g.taps + "  ·  Diamantes " + f(g.diamantes) + "  ·  " + j.clase().nombre);
const s = j.stats;
U.texto(obj("TxtStats"), "ATK " + f(s.atk) + "   HP " + f(s.hp) + "   DEF " + f(s.def) + "   Daño/seg " + f(j.dpsTotal()));
U.texto(btnVelocidad, "x" + U.VELOCIDADES[estado.velocidad]);

// ---------- Pelea ----------
U.rect(pintor, 20, 135, 700, 420, "89;140;77"); // pasto de la zona de pelea
const txtAbeja = obj("TxtAbeja"), txtMonstruo = obj("TxtMonstruo");
// Barra de nivel: se llena con la experiencia de la colmena; al llegar al final, sube de nivel
{
  const xpMax = j.experienciaParaSubir(), lleno = xpMax > 0 ? Math.min(1, g.experiencia / xpMax) : 1;
  U.rect(pintor, 30, 145, 690, 182, "0;0;0", 170);
  U.rect(pintor, 30, 145, 30 + 660 * lleno, 182, "80;170;255");
  U.texto(obj("TxtNivel"), "NIVEL " + g.nivel + "   " + (xpMax > 0 ? f(g.experiencia) + " / " + f(xpMax) + " exp" : "MÁXIMO"));
}
if (txtAbeja) {
  const x = txtAbeja.getX(), y = txtAbeja.getY();
  // Abeja provisoria: cuadrado amarillo con rayas negras
  U.rect(pintor, x, y - 130, x + 110, y - 20, "255;209;26");
  U.rect(pintor, x + 28, y - 130, x + 46, y - 20, "0;0;0");
  U.rect(pintor, x + 66, y - 130, x + 84, y - 20, "0;0;0");
  // Compañeros: cuadraditos de su color detrás de la abeja
  j.equipados("companeros").forEach(function (r, i) {
    U.rect(pintor, x - 75 + (i % 2) * 34, y - 130 + Math.floor(i / 2) * 38, x - 50 + (i % 2) * 34, y - 105 + Math.floor(i / 2) * 38, U.COLORES_GACHA[r]);
  });
  // Barra de vida
  U.rect(pintor, x - 40, y - 190, x + 190, y - 160, "0;0;0", 150);
  U.rect(pintor, x - 40, y - 190, x - 40 + 230 * Math.max(0, j.abejaHp / s.hp), y - 160, "51;217;51");
  U.texto(txtAbeja, "Abeja nv " + g.nivel + "  " + f(Math.max(0, j.abejaHp)) + " / " + f(s.hp));

}
if (txtMonstruo) {
  const x = txtMonstruo.getX(), y = txtMonstruo.getY();
  const enPelea = j.descansando <= 0;
  if (enPelea) {
    const t = o.jefe ? 150 : 100;
    U.rect(pintor, x + 55 - t / 2, y - 20 - t, x + 55 + t / 2, y - 20, o.jefe ? "140;13;26" : "128;51;153");
    U.rect(pintor, x - 60, y - 190, x + 170, y - 160, "0;0;0", 150);
    U.rect(pintor, x - 60, y - 190, x - 60 + 230 * Math.max(0, j.monstruoHp / o.hp), y - 160, "230;51;51");
  }
  U.texto(txtMonstruo, !enPelea ? "Avanzando..." : (o.jefe ? "JEFE  " : "Monstruos: " + j.monstruosRestantes + "  ") + f(Math.max(0, j.monstruoHp)));
}

// ---------- Colmena ----------
const hayItem = !!g.itemNuevo;
U.texto(obj("TxtColmena"), "Colmena nivel " + g.colmena + "  (ítems nv " + j.nivelItem() + ")  ·  tap = +" + f(j.experienciaPorTap()) + " exp");
U.texto(btnColmena, "TOCAR COLMENA\n(" + g.taps + " taps)");
U.texto(btnMejorar, j.colmenaAlMaximo() ? "Colmena al máximo" : "Mejorar: " + f(j.costoMejora()) + " oro");
U.mostrar(btnColmena, !hayItem);
U.mostrar(btnEquipar, hayItem);
U.mostrar(btnDescartar, hayItem);
const txtNuevo = obj("TxtItemNuevo"), txtActual = obj("TxtItemActual");
U.mostrar(txtNuevo, hayItem);
U.mostrar(txtActual, hayItem);

const describir = function (titulo, it, espacio) {
  if (!it) return titulo + "\n" + A.BALANCE.equipo[espacio].nombre + "\n(vacío)";
  const e = A.BALANCE.equipo[it.espacio];
  return titulo + "\n" + e.nombre + " · " + A.BALANCE.rarezas[it.rareza].nombre + "\nNv " + it.nivel + "   " + e.stat + " +" + f(it.valor);
};
if (hayItem) {
  const n = g.itemNuevo, actual = g.equipo[n.espacio];
  U.texto(txtNuevo, describir("NUEVO", n));
  U.ponerColor(txtNuevo, U.COLORES_RAREZA[n.rareza % U.COLORES_RAREZA.length]);
  U.texto(txtActual, describir("EQUIPADO", actual, n.espacio));
  U.ponerColor(txtActual, actual ? U.COLORES_RAREZA[actual.rareza % U.COLORES_RAREZA.length] : "200;200;200");
  U.texto(btnEquipar, j.itemNuevoEsMejor() ? "Equipar (¡mejor!)" : "Equipar");
  U.texto(btnDescartar, "Descartar (+" + f(j.oroAlDescartar(n)) + " oro)");
  [txtNuevo, txtActual].forEach(function (t) { if (t) { const c = U.caja(t, 12); U.rect(pintor, c.x1, c.y1, c.x2, c.y2, "40;34;24"); } });
}

U.fondoBoton(pintor, btnColmena, j.puedeTocarColmena(), "255;196;0");
U.fondoBoton(pintor, btnMejorar, j.puedeMejorar(), "120;200;255");
U.fondoBoton(pintor, btnEquipar, true, "120;230;120");
U.fondoBoton(pintor, btnDescartar, true, "230;150;120");
U.fondoBoton(pintor, btnVelocidad, true, "220;220;220");
U.fondoBoton(pintor, btnReiniciar, true, "220;220;220");

// ---------- Botones de abajo: las otras pantallas ----------
U.texto(btnCompaneros, "Compañeros\n" + j.equipados("companeros").length + "/" + j.lugares("companeros"));
U.texto(btnHabilidades, "Habilidades\n" + j.equipados("habilidades").length + "/" + j.lugares("habilidades"));
U.texto(btnTienda, "Tienda\n" + (g.tickets.companeros + g.tickets.habilidades) + " tickets");
U.fondoBoton(pintor, btnCompaneros, true, "255;170;220");
U.fondoBoton(pintor, btnHabilidades, true, "170;200;255");
U.fondoBoton(pintor, btnTienda, true, "255;209;26");

// ---------- Equipo (10 espacios) ----------
const espacios = U.todos(runtimeScene, "TxtEspacio");
for (let i = 0; i < espacios.length && i < A.BALANCE.equipo.length; i++) {
  const t = espacios[i], it = g.equipo[i], e = A.BALANCE.equipo[i];
  U.texto(t, it ? e.nombre + ": " + e.stat + " +" + f(it.valor) : e.nombre + ": —");
  U.ponerColor(t, it ? U.COLORES_RAREZA[it.rareza % U.COLORES_RAREZA.length] : "150;150;150");
  const c = U.caja(t, 8);
  U.rect(pintor, c.x1, c.y1, c.x1 + 320, c.y2, "45;38;28");
}

// ---------- Registro ----------
U.texto(obj("TxtRegistro"), j.registro.slice(-3).join("\n"));

// ---------- Elegir clase ----------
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
