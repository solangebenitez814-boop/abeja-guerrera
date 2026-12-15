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
