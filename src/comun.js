// =====================================================================
// AYUDAS COMUNES a todas las pantallas (escenas): la partida, el guardado,
// los toques, los textos y los dibujos. La pelea sigue en todas las pantallas.
// =====================================================================
gdjs.abeja = gdjs.abeja || {};
gdjs.abeja.ui = {
  CLAVE_GUARDADO: "abeja_guerrera_partida",
  VELOCIDADES: [1, 2, 5],
  COLORES_RAREZA: [
    "190;190;190", "140;217;140", "77;204;77", "90;166;255", "51;115;255", "166;102;255",
    "217;77;242", "255;153;38", "255;90;90", "217;38;38", "255;217;26", "51;255;242",
  ],
  // Colores de las 8 rarezas de compañeros y habilidades
  COLORES_GACHA: ["190;190;190", "90;166;255", "166;102;255", "255;153;38", "255;90;90", "217;38;38", "255;217;26", "51;255;242"],

  // La partida es una sola para todas las pantallas
  estado: function () {
    const A = gdjs.abeja, U = A.ui;
    if (!A.estado) {
      let guardado = null;
      try { guardado = JSON.parse(window.localStorage.getItem(U.CLAVE_GUARDADO) || "null"); } catch (e) { guardado = null; }
      A.estado = {
        juego: A.crearJuego(A.BALANCE, guardado), velocidad: 0, timerGuardar: 0,
        tienda: "habilidades", verResultados: false, mensaje: "",
      };
      U.volverAfk(); // Modo AFK de la colmena: lo que abrió mientras no estabas
      if (!U._escuchando) {
        U._escuchando = true;
        try {
          document.addEventListener("visibilitychange", function () {
            if (document.visibilityState === "visible") U.volverAfk(); else U.guardar();
          });
          window.addEventListener("pagehide", U.guardar);
        } catch (e) {}
      }
    }
    return A.estado;
  },
  // Al volver al juego: si el modo AFK estaba prendido, abre la colmena por el tiempo que estuviste afuera
  volverAfk: function () {
    const A = gdjs.abeja, j = A.estado && A.estado.juego;
    if (!j || !j.guardado.ultimaVez || !j.procesarAfk) return;
    const r = j.procesarAfk((Date.now() - j.guardado.ultimaVez) / 1000);
    if (r && r.abiertos) A.estado.mensaje = "Modo AFK: la colmena abrió " + r.abiertos + " ítems, equipó " + r.equipados + " y vendió " + r.vendidos + ".";
    j.guardado.ultimaVez = Date.now();
  },
  guardar: function () {
    const A = gdjs.abeja;
    if (!A.estado) return;
    A.estado.juego.guardado.ultimaVez = Date.now(); // para el modo AFK
    try { window.localStorage.setItem(A.ui.CLAVE_GUARDADO, JSON.stringify(A.estado.juego.guardado)); } catch (e) {}
  },
  reiniciar: function () {
    try { window.localStorage.removeItem(gdjs.abeja.ui.CLAVE_GUARDADO); } catch (e) {}
    gdjs.abeja.estado = null;
  },
  // Avanza la pelea y guarda cada 3 segundos. Se llama una vez por frame en cada pantalla.
  avanzar: function (runtimeScene) {
    const U = gdjs.abeja.ui, estado = U.estado();
    const dt = Math.min(0.25, runtimeScene.getTimeManager().getElapsedTime() / 1000);
    estado.juego.avanzar(dt * U.VELOCIDADES[estado.velocidad]);
    estado.timerGuardar += dt;
    if (estado.timerGuardar > 3) { estado.timerGuardar = 0; U.guardar(); }
  },
  irA: function (runtimeScene, escena) {
    gdjs.abeja.ui.guardar();
    gdjs.evtTools.runtimeScene.replaceScene(runtimeScene, escena, true);
  },

  // ---------- Objetos ----------
  obj: function (rs, nombre) { const l = rs.getObjects(nombre); return l && l.length ? l[0] : null; },
  // Todas las copias de un objeto, de arriba a abajo y de izquierda a derecha
  todos: function (rs, nombre) {
    return (rs.getObjects(nombre) || []).slice().sort(function (a, b) {
      return Math.abs(a.getY() - b.getY()) > 5 ? a.getY() - b.getY() : a.getX() - b.getX();
    });
  },
  texto: function (o, s) { if (!o) return; if (o.setText) o.setText(s); else o.setString(s); },
  mostrar: function (o, si) { if (o) o.hide(!si); },
  // Pone el texto y lo centra (horizontal y vertical) en el punto cx, cy usando su tamaño real.
  // Los números no usan la parte de abajo de la letra (la "cola" de la g o la q), así que se sube un poquito.
  centrarEn: function (o, s, cx, cy) {
    if (!o) return;
    if (s !== undefined) { if (o.setText) o.setText(s); else o.setString(s); }
    const a = o.getAABB(), w = a.max[0] - a.min[0], h = a.max[1] - a.min[1];
    o.setX(Math.round(cx - w / 2)); o.setY(Math.round(cy - h / 2 - h * 0.07));
  },
  ponerColor: function (o, c) { if (o && o.__color !== c) { o.__color = c; o.setColor(c); } },
  caja: function (o, margen) {
    const a = o.getAABB();
    return { x1: a.min[0] - margen, y1: a.min[1] - margen, x2: a.max[0] + margen, y2: a.max[1] + margen };
  },
  rect: function (pintor, x1, y1, x2, y2, color, opacidad) {
    if (!pintor) return;
    pintor.setFillColor(color);
    pintor.setFillOpacity(opacidad === undefined ? 255 : opacidad);
    pintor.drawRectangle(x1, y1, x2, y2);
  },
  // Fondo de color detrás de un botón (gris si no se puede usar)
  fondoBoton: function (pintor, b, activo, color) {
    const U = gdjs.abeja.ui;
    if (!b || b.isHidden()) return;
    const c = U.caja(b, 14);
    U.rect(pintor, c.x1, c.y1, c.x2, c.y2, activo ? color : "90;90;90");
    U.ponerColor(b, activo ? "0;0;0" : "170;170;170");
  },

  // ---------- Botón de la Cámara de Mazmorras (barra de abajo) ----------
  // Va entre Compañeros y Clase (lugar que marcó Agustin). Si existe gdevelop/arte/nav_mazmorras.png se usa ese
  // dibujo (SprNavMazmorras); si no, una puertita de piedra con una llave dibujada con formas, provisoria.
  NAV_MAZMORRAS: { x1: 200, y1: 1214, x2: 280, y2: 1280 },
  tocoMazmorras: function (toque) {
    const c = gdjs.abeja.ui.NAV_MAZMORRAS;
    return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2;
  },
  botonMazmorras: function (rs, pintor, abierta) {
    const U = gdjs.abeja.ui, c = U.NAV_MAZMORRAS, cx = (c.x1 + c.x2) / 2, cy = c.y1 + 33, spr = U.obj(rs, "SprNavMazmorras");
    if (abierta) U.rect(pintor, c.x1 + 4, c.y1 + 2, c.x2 - 4, c.y2 - 2, "255;230;150", 140); // la abierta, resaltada
    if (spr) { U.mostrar(spr, true); spr.setScale(0.5); spr.setX(cx - 32); spr.setY(c.y1 + 1); return; }
    if (!pintor || !pintor.drawCircle) return;
    const circ = function (x, y, r, col) { pintor.setFillColor(col); pintor.setFillOpacity(255); pintor.drawCircle(x, y, r); };
    circ(cx, cy - 6, 27, "70;45;25"); U.rect(pintor, cx - 27, cy - 6, cx + 27, cy + 27, "70;45;25");   // contorno
    circ(cx, cy - 6, 24, "150;140;125"); U.rect(pintor, cx - 24, cy - 6, cx + 24, cy + 24, "150;140;125"); // arco de piedra
    circ(cx, cy - 4, 16, "95;55;25"); U.rect(pintor, cx - 16, cy - 4, cx + 16, cy + 24, "95;55;25");   // puerta de madera
    U.rect(pintor, cx - 1, cy - 18, cx + 1, cy + 24, "60;35;15");
    circ(cx + 15, cy + 15, 8, "120;80;10"); circ(cx + 15, cy + 15, 6, "255;205;50");                     // llave dorada
    U.rect(pintor, cx - 4, cy + 13, cx + 10, cy + 17, "255;205;50"); U.rect(pintor, cx - 4, cy + 17, cx, cy + 21, "255;205;50");
  },

  // ---------- Botón del Pueblo (barra de abajo) ----------
  // Va entre Clase y Tienda (lugar que marcó Agustin). Si existe gdevelop/arte/nav_pueblo.png se usa ese dibujo
  // (SprNavPueblo); si no, una casita con techo de miel dibujada con formas, provisoria.
  NAV_PUEBLO: { x1: 440, y1: 1214, x2: 520, y2: 1280 },
  tocoPueblo: function (toque) {
    const c = gdjs.abeja.ui.NAV_PUEBLO;
    return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2;
  },
  botonPueblo: function (rs, pintor, abierta) {
    const U = gdjs.abeja.ui, c = U.NAV_PUEBLO, cx = (c.x1 + c.x2) / 2, cy = c.y1 + 33, spr = U.obj(rs, "SprNavPueblo");
    if (abierta) U.rect(pintor, c.x1 + 4, c.y1 + 2, c.x2 - 4, c.y2 - 2, "255;230;150", 140); // la abierta, resaltada
    if (spr) { U.mostrar(spr, true); spr.setScale(0.5); spr.setX(cx - 32); spr.setY(c.y1 + 1); return; }
    if (!pintor) return;
    const R = function (x1, y1, x2, y2, col) { U.rect(pintor, x1, y1, x2, y2, col); };
    R(cx - 23, cy - 2, cx + 23, cy + 26, "70;45;25");                                 // contorno de la casa
    R(cx - 20, cy + 1, cx + 20, cy + 23, "245;225;180");                              // pared
    for (let k = 0; k < 6; k++) R(cx - 27 + k * 4, cy - 6 - k * 5, cx + 27 - k * 4, cy - 1 - k * 5, k % 2 ? "255;190;40" : "230;150;20"); // techo de miel (escalonado)
    R(cx - 6, cy + 9, cx + 6, cy + 23, "120;75;35");                                  // puerta
    R(cx + 10, cy + 6, cx + 17, cy + 13, "120;190;240");                              // ventanita
  },

  // ---------- Botón del jefe infinito, el Escarabajo Titán (barra de abajo) ----------
  // Va en la esquina de abajo a la derecha, después de la Tienda (lugar que marcó Agustin). Si existe
  // gdevelop/arte/nav_jefe_infinito.png se usa ese dibujo (SprNavJefe); si no, un escarabajo con cuerno dibujado con formas.
  // Se revisa ANTES que la Tienda (la zona de toque de la Tienda llega hasta acá).
  NAV_JEFE: { x1: 640, y1: 1214, x2: 720, y2: 1280 },
  tocoJefe: function (toque) {
    const c = gdjs.abeja.ui.NAV_JEFE;
    return !!toque && toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2;
  },
  botonJefe: function (rs, pintor, abierta) {
    const U = gdjs.abeja.ui, c = U.NAV_JEFE, cx = (c.x1 + c.x2) / 2, cy = c.y1 + 33, spr = U.obj(rs, "SprNavJefe");
    if (abierta) U.rect(pintor, c.x1 + 4, c.y1 + 2, c.x2 - 4, c.y2 - 2, "255;230;150", 140); // la abierta, resaltada
    if (spr) { U.mostrar(spr, true); spr.setScale(0.5); spr.setX(cx - 32); spr.setY(c.y1 + 1); return; }
    if (!pintor || !pintor.drawCircle) return;
    const circ = function (x, y, r, col) { pintor.setFillColor(col); pintor.setFillOpacity(255); pintor.drawCircle(x, y, r); };
    circ(cx, cy + 6, 22, "60;25;15");                                                    // contorno del caparazón
    circ(cx, cy + 6, 19, "190;60;30"); circ(cx - 6, cy, 6, "240;120;70");               // caparazón rojo lava con brillo
    U.rect(pintor, cx - 1, cy - 12, cx + 1, cy + 25, "60;25;15");                       // la raya del medio
    circ(cx, cy - 15, 10, "60;25;15"); circ(cx, cy - 15, 8, "110;50;25");               // cabeza
    U.rect(pintor, cx - 3, cy - 33, cx + 3, cy - 20, "60;25;15"); U.rect(pintor, cx - 1, cy - 31, cx + 1, cy - 21, "255;200;60"); // cuerno
    circ(cx - 4, cy - 17, 2, "255;230;120"); circ(cx + 4, cy - 17, 2, "255;230;120");   // ojitos
  },

  // ---------- Toques ----------
  // Devuelve {x, y} si en este frame se soltó el dedo o el mouse, si no null
  toque: function (rs) {
    const entrada = rs.getGame().getInputManager();
    if (!entrada.isMouseButtonReleased(0)) return null;
    const xy = rs.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
    return { x: xy[0], y: xy[1] };
  },
  tocado: function (toque, o) {
    if (!toque || !o || o.isHidden()) return false;
    const c = gdjs.abeja.ui.caja(o, 14);
    return toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2;
  },
};
