// =====================================================================
// PANTALLA "Pueblo": el pueblo de la colmena (como el pueblo de Legend of Mushroom).
//   un mapa de jardín con un río, y varios lugares, cada uno con su edificio y su cartel de madera
//   arriba: el oro y los diamantes
//   abajo:  pestañas (el Pueblo marcado; tocarlo de nuevo vuelve a la pelea)
// Abiertos: la Mina de las Termitas y el Centro de Tecnología. Los demás todavía no existen: tocar uno avisa "¡Muy pronto!".
// Arte: fondo_pueblo.jpg (720x1214, de Gemini, con claros vacíos) y zona_01..08.png (360x360, un edificio por lugar); si faltan, se dibuja con formas.
// Medidas en píxeles de la pantalla de 720 x 1280.
// =====================================================================
const A = gdjs.abeja, U = A.ui;
const estado = U.estado();
const j = estado.juego, g = j.guardado, f = j.formato;
const obj = function (n) { return U.obj(runtimeScene, n); };
const todos = function (n) { return U.todos(runtimeScene, n); };
const toque = U.toque(runtimeScene);
const dentro = function (c) { return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2; };

U.avanzar(runtimeScene);

const pintor = obj("Dibujo");
const R = function (x1, y1, x2, y2, c, op) { U.rect(pintor, x1, y1, x2, y2, c, op); };
const RC = function (x1, y1, x2, y2, c, op) { U.rect(obj("DibujoCartel") || pintor, x1, y1, x2, y2, c, op); }; // carteles: encima de los edificios
const circulo = function (x, y, r, c) { if (pintor && pintor.drawCircle) { pintor.setFillColor(c); pintor.setFillOpacity(255); pintor.drawCircle(x, y, r); } };
const ubicar = function (spr, x, y, esc) { if (!spr) return; U.mostrar(spr, true); spr.setScale(esc); spr.setX(x); spr.setY(y); };

// ---------- Los lugares del pueblo (supuestos míos: nombres de jardín y lugar en el mapa copiado de la captura de LoM) ----------
// x, y = centro del edificio; cartel = centro del cartel de madera con el nombre; color = techo del edificio provisorio
const EDIFICIO = 170;                 // lado del dibujo del edificio en pantalla (zona_NN.png de 360)
// claro = centro del claro de tierra vacío del dibujo de fondo (fondo_pueblo.jpg de Gemini); ahí se para el edificio y abajo va el cartel.
// El fondo tiene 9 claros, uno por lugar.
const ZONAS = [
  { nombre: "Teatro de las Flores", claro: [360, 316], color: "235;120;170" },
  { nombre: "Mina de las Termitas", claro: [152, 420], color: "150;110;70", ancho: 250, escena: "Mina" }, // pedido de Agustin
  { nombre: "Centro de Tecnología\nde la Reina Abeja", claro: [571, 418], color: "255;190;40", ancho: 250, escena: "Tecnologia" }, // pedido de Agustin
  { nombre: "Estatua\nde la Reina", claro: [468, 1010], color: "200;200;190" },  // claro que marcó Agustin
  { nombre: "Enclave Abejorro", claro: [576, 588], color: "230;90;60" },
  { nombre: "Granja de Flores", claro: [234, 1010], color: "200;80;60" },  // claro que marcó Agustin
  { nombre: "Fábrica de Miel", claro: [576, 790], color: "240;150;30" },
  { nombre: "Mercader\nmisterioso", claro: [148, 806], color: "120;80;170" },
  { nombre: "Escarabajo Titán", claro: [143, 616], color: "190;60;30", escena: "JefeInfinito" }, // el jefe infinito (pedido de Agustin: va adentro del Pueblo)
];
ZONAS.forEach(function (z) { z.x = z.claro[0]; z.y = z.claro[1] + 25 - EDIFICIO / 2; z.cartel = [z.claro[0], z.claro[1] + 42]; }); // el edificio pisa el claro y el cartel va adelante

const CARTEL = { ancho: 210, alto: 54 };
const anchoCartel = function (z) { return z.ancho || CARTEL.ancho; };
const zonaToque = function (z) {      // el edificio y su cartel se pueden tocar
  const m = (z.chico ? 0.7 : 1) * EDIFICIO / 2, w = anchoCartel(z) / 2;
  return { x1: Math.min(z.x - m, z.cartel[0] - w), y1: z.y - m, x2: Math.max(z.x + m, z.cartel[0] + w), y2: z.cartel[1] + CARTEL.alto / 2 };
};
const NAV = function (i) { return i === 0 ? { x1: -999, y1: -999, x2: -998, y2: -998 } : { x1: 240 * (i - 1) + 30, y1: 1214, x2: 240 * (i - 1) + 210, y2: 1280 }; };

// ---------- Toques ----------
if (toque) {
  estado.avisoPueblo = "";
  if (U.tocoJefe(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "JefeInfinito"); }
  else if (U.tocoPueblo(toque)) { estado.mensaje = ""; return U.irA(runtimeScene, "Juego"); } // tocarlo de nuevo vuelve a la pelea
  else if (U.tocoMazmorras(toque)) { estado.mensaje = ""; estado.mazScroll = 0; return U.irA(runtimeScene, "Mazmorras"); }
  else if (dentro(NAV(1))) { estado.mensaje = ""; return U.irA(runtimeScene, "Companeros"); }
  else if (dentro(NAV(2))) { estado.mensaje = ""; return U.irA(runtimeScene, "Clase"); }
  else if (dentro(NAV(3))) { estado.verResultados = false; return U.irA(runtimeScene, "Tienda"); }
  else {
    const z = ZONAS.filter(function (z) { return dentro(zonaToque(z)); })[0];
    if (z && z.escena) { estado.mensaje = ""; return U.irA(runtimeScene, z.escena); }
    if (z) { estado.avisoPueblo = "¡Muy pronto! " + z.nombre.replace("\n", " ") + " todavía no está abierto."; estado.timerPueblo = 0; }
  }
}

// =====================================================================
// Fondo: el dibujo del pueblo o, mientras no exista, un jardín con río hecho con formas
// =====================================================================
if (!obj("SprFondoPueblo")) {
  R(0, 0, 720, 1214, "140;210;245");                                                 // cielo
  circulo(90, 150, 60, "250;250;255"); circulo(150, 140, 45, "250;250;255"); circulo(620, 120, 40, "250;250;255"); circulo(670, 135, 35, "250;250;255"); // nubes
  R(0, 210, 720, 1110, "95;160;60"); R(0, 216, 720, 1104, "125;190;75");            // pasto (con borde)
  R(0, 200, 180, 300, "160;95;85"); R(0, 190, 110, 210, "160;95;85"); R(560, 210, 720, 300, "160;95;85"); // rocas de arriba
  // río: baja por el medio del pueblo y desemboca abajo en el agua
  const AGUA = [[440, 300, 500, 600], [360, 560, 500, 640], [360, 600, 420, 1010], [360, 980, 480, 1060], [420, 1040, 480, 1214]];
  AGUA.forEach(function (a) { R(a[0] - 6, a[1], a[2] + 6, a[3], "60;140;200"); });
  AGUA.forEach(function (a) { R(a[0], a[1], a[2], a[3], "80;180;230"); });
  R(0, 1104, 720, 1170, "240;215;150"); R(0, 1170, 720, 1214, "80;180;230");        // arena y agua de abajo
  // puentes de madera
  [[400, 690, 520, 720], [330, 860, 450, 890], [400, 1000, 520, 1030]].forEach(function (p) {
    R(p[0], p[1], p[2], p[3], "110;70;35"); for (let x = p[0] + 4; x < p[2] - 4; x += 14) R(x, p[1] + 4, x + 10, p[3] - 4, "180;125;70");
  });
}

// ---------- Oro y diamantes (arriba a la izquierda) ----------
{
  const iconos = [obj("SprMonedaOro"), obj("SprDiamante")], textos = [obj("TxtPueOro"), obj("TxtPueDiam")];
  [[40, f(g.oro)], [240, f(g.diamantes)]].forEach(function (d, i) {
    const x = d[0], y = 40;
    R(x, y, x + 150, y + 40, "40;25;15", 200);
    if (iconos[i]) ubicar(iconos[i], x - 22, y - 8, i === 0 ? 0.3 : 0.28);
    else circulo(x, y + 20, 22, i === 0 ? "255;196;0" : "255;120;190");
    U.centrarEn(textos[i], d[1], x + 85, y + 20);
  });
}

// =====================================================================
// Lugares: edificio (o uno provisorio con candado) y cartel de madera con el nombre
// =====================================================================
{
  const nombres = todos("TxtPueZona"), pronto = todos("TxtPuePronto");
  ZONAS.forEach(function (z, i) {
    const lado = (z.chico ? 0.7 : 1) * EDIFICIO, arte = obj("SprPueZona" + (i + 1));
    if (arte) ubicar(arte, z.x - lado / 2, z.y - lado / 2, lado / 360);
    else {
      // edificio provisorio: base de piedra, pared, techo escalonado del color del lugar, puerta y candado
      const a = lado * 0.36, b = lado * 0.3;
      R(z.x - a - 8, z.y + b - 6, z.x + a + 8, z.y + b + 6, "120;110;100");
      R(z.x - a, z.y - b * 0.2, z.x + a, z.y + b, "90;60;35"); R(z.x - a + 4, z.y - b * 0.2 + 4, z.x + a - 4, z.y + b - 4, "245;230;200");
      for (let k = 0; k < 5; k++) R(z.x - a - 10 + k * a * 0.22, z.y - b * 0.2 - (k + 1) * b * 0.18, z.x + a + 10 - k * a * 0.22, z.y - b * 0.2 - k * b * 0.18, k % 2 ? z.color : "90;60;35");
      R(z.x - a * 0.22, z.y + b * 0.25, z.x + a * 0.22, z.y + b - 4, "120;75;35");
      if (!z.escena) { // candado en los que todavía no están abiertos
        circulo(z.x, z.y + b * 0.25, 12, "90;90;100"); circulo(z.x, z.y + b * 0.25, 7, "245;230;200");
        R(z.x - 14, z.y + b * 0.25, z.x + 14, z.y + b * 0.25 + 22, "90;90;100"); R(z.x - 3, z.y + b * 0.25 + 6, z.x + 3, z.y + b * 0.25 + 16, "40;40;50");
      }
    }
    // cartel de madera (como los de LoM): borde oscuro, madera y el nombre en blanco con borde
    const cx = z.cartel[0], cy = z.cartel[1], w = anchoCartel(z) / 2, h = CARTEL.alto / 2;
    RC(cx - w, cy - h, cx + w, cy + h, "60;35;20"); RC(cx - w + 4, cy - h + 4, cx + w - 4, cy + h - 4, "150;95;55"); RC(cx - w + 4, cy - h + 4, cx + w - 4, cy - h + 14, "180;125;80");
    U.mostrar(nombres[i], true); U.centrarEn(nombres[i], z.nombre, cx, cy);
    // "Próximamente" en una pastilla oscura debajo del cartel
    const tp = pronto[i]; U.mostrar(tp, !z.escena); U.centrarEn(tp, "Próximamente", cx, cy + h + 13);
    if (tp && !z.escena) { const c = U.caja(tp, 4); RC(c.x1 - 6, c.y1, c.x2 + 6, c.y2, "0;0;0", 150); }
  });
  for (let k = ZONAS.length; k < nombres.length; k++) { U.mostrar(nombres[k], false); U.mostrar(pronto[k], false); }
  // aviso abajo (se borra solo a los 3 segundos)
  estado.timerPueblo = (estado.timerPueblo || 0) + runtimeScene.getTimeManager().getElapsedTime() / 1000;
  if (estado.timerPueblo > 3) estado.avisoPueblo = "";
  const av = obj("TxtPueAviso");
  U.mostrar(av, !!estado.avisoPueblo);
  if (av && estado.avisoPueblo) { U.centrarEn(av, estado.avisoPueblo, 360, 1180); const c = U.caja(av, 12); U.rect(obj("DibujoArriba"), c.x1, c.y1, c.x2, c.y2, "0;0;0", 190); }
}

// =====================================================================
// Pestañas de abajo (el Pueblo marcado)
// =====================================================================
{
  R(0, 1214, 720, 1280, "70;45;25");
  const pestanas = [[obj("BtnNavJuego"), "Pelea", "255;209;26"], [obj("BtnCompaneros"), "Compañeros", "255;170;220"],
    [obj("BtnHabilidades"), "Clase", "170;200;255"], [obj("BtnTienda"), "Tienda", "255;230;150"]];
  const sprites = [null, obj("SprNavCompaneros"), obj("SprNavHabilidades"), obj("SprNavTienda")];
  U.botonMazmorras(runtimeScene, pintor, false);
  U.botonPueblo(runtimeScene, pintor, true);
  U.botonJefe(runtimeScene, pintor, false);
  pestanas.forEach(function (p, i) {
    const c = NAV(i);
    if (i === 0) { U.mostrar(p[0], false); return; } // sin botón de pelea
    if (sprites[i]) { U.texto(p[0], ""); ubicar(sprites[i], (c.x1 + c.x2) / 2 - 32, c.y1 + 1, 0.5); return; }
    R(c.x1, c.y1, c.x2, c.y2, "90;70;50");
    R(c.x1 + 6, c.y1 + 6, c.x2 - 6, c.y2 - 6, p[2], 170);
    U.centrarEn(p[0], p[1], (c.x1 + c.x2) / 2, c.y1 + 33);
    if (p[0]) U.ponerColor(p[0], "0;0;0");
  });
}
