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
  // Rareza de cada premio (índice en COLORES_GACHA), para el color de fondo de su casillero (pedido de Agustin: no todos del mismo color).
  // Supuesto mío: oro Bien (azul), colmenas Excelente (violeta, como la lámpara de LoM), diamantes Mítico (naranja),
  // tickets Misterioso (rojo claro), ámbar Ancestral (rojo).
  RAREZA_PREMIO: { oro: 1, colmenas: 2, diamantes: 3, ticketsCompanero: 4, ticketsHabilidad: 4, ambar: 5, companeros: 6, habilidades: 6, dinamita: 4 },
  // Casillero de premio con el color de su rareza: borde oscuro, borde claro, fondo, brillo arriba (como los de LoM)
  // tipo: nombre del premio (oro, diamantes...) o directamente el número de rareza (compañeros y habilidades que salieron)
  casilleroPremio: function (p, tipo, x, y, tam) {
    const U = gdjs.abeja.ui, ri = typeof tipo === "number" ? tipo : U.RAREZA_PREMIO[tipo] === undefined ? 0 : U.RAREZA_PREMIO[tipo];
    const c = U.COLORES_GACHA[Math.max(0, Math.min(U.COLORES_GACHA.length - 1, ri))].split(";").map(Number);
    const mezcla = function (k, a) { return c.map(function (v) { return Math.round(v * (1 - a) + k * a); }).join(";"); };
    const rr = function (x1, y1, x2, y2, rad, col, op) { if (!p) return; p.setFillColor(col); p.setFillOpacity(op === undefined ? 255 : op); if (p.drawRoundedRectangle) p.drawRoundedRectangle(x1, y1, x2, y2, rad); else p.drawRectangle(x1, y1, x2, y2); };
    const b = Math.max(2, tam * 0.04);
    rr(x - b - 2, y - b - 2, x + tam + b + 2, y + tam + b + 2, tam * 0.1, mezcla(0, 0.6));
    rr(x - b, y - b, x + tam + b, y + tam + b, tam * 0.09, mezcla(255, 0.45));
    rr(x, y, x + tam, y + tam, tam * 0.07, mezcla(0, 0.22));
    rr(x, y, x + tam, y + tam * 0.55, tam * 0.07, mezcla(255, 0.1), 200);
    rr(x + tam * 0.08, y + tam * 0.06, x + tam * 0.92, y + tam * 0.2, tam * 0.06, "255;255;255", 45);
  },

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

  // ---------- Cuadros de las skins: solo la skin en uso queda cargada (pedido de Agustin) ----------
  // Los cuadros (arte/animacion/video/abeja_<skin>_<tipo>_<N>.png) no van dentro de ningún Sprite, así GDevelop no
  // los carga todos al empezar (eran ~380 MB). Se cargan los de la skin en uso y, cuando están listos, se descargan
  // los de la skin anterior. Mientras cargan (un instante al evolucionar) se ve la skin quieta.
  // gdjs.abeja.CUADROS_SKINS (lo escribe tools/build_project.py): { skin: { quieto: 30, golpe: 8, caminar: 8 } }
  nombreCuadro: function (skin, tipo, n) {
    return "arte/animacion/video/abeja_" + skin + "_" + tipo + "_" + (tipo === "quieto" ? String(n).padStart(2, "0") : n) + ".png";
  },
  // cuántos cuadros tiene la skin si ya están cargados; null si no tiene cuadros o todavía están cargando
  cuadrosSkin: function (rs, skin) {
    const A = gdjs.abeja, U = A.ui, cu = (A.CUADROS_SKINS || {})[skin];
    if (!cu) return null;
    const g = rs.getGame(), im = g.getImageManager ? g.getImageManager() : null;
    if (!im || !im.loadResource) return cu; // sin cargador de dibujos (pruebas): como si ya estuvieran
    const C = A.cargaCuadros = A.cargaCuadros || { listas: {}, pidiendo: {} };
    const nombres = function (s) {
      const c = A.CUADROS_SKINS[s], l = [];
      ["quieto", "golpe", "caminar"].forEach(function (t) { for (let n = 0; n < (c[t] || 0); n++) l.push(U.nombreCuadro(s, t, n)); });
      return l;
    };
    if (C.listas[skin]) {
      for (const s in C.listas) { // la skin en uso ya se ve con sus cuadros: se sueltan las demás
        if (s === skin || !g.getResourceLoader) continue;
        const rl = g.getResourceLoader();
        nombres(s).forEach(function (n) { const r = rl.getResource(n); if (r) { try { im.unloadResource(r); } catch (e) {} } });
        delete C.listas[s];
      }
      return cu;
    }
    if (!C.pidiendo[skin]) {
      C.pidiendo[skin] = true;
      const listo = function () { delete C.pidiendo[skin]; C.listas[skin] = true; };
      Promise.all(nombres(skin).map(function (n) { return im.loadResource(n); })).then(listo, listo);
    }
    return null;
  },
  // muestra en el Sprite (animación "v") el cuadro pedido; devuelve el nombre del dibujo
  ponerCuadro: function (rs, spr, skin, tipo, n) {
    return gdjs.abeja.ui.ponerDibujo(rs, spr, gdjs.abeja.ui.nombreCuadro(skin, tipo, n));
  },

  // ---------- Cuadros de bichos y jefes (grillas de Gemini: caminar y golpe) ----------
  // arte/animacion/bichos/<m01..m10 | j01..j10>_<caminar|golpe>_<N>.png, con un lienzo 1,3 veces el del dibujo quieto (364 / 520).
  // Igual que las skins, no van en ningún Sprite: se cargan solo los de la zona en uso y se sueltan los de la zona anterior.
  // gdjs.abeja.CUADROS_BICHOS (lo escribe tools/build_project.py): { m01: { caminar: 8, golpe: 8 }, ... }
  nombreCuadroBicho: function (bicho, tipo, n) { return "arte/animacion/bichos/" + bicho + "_" + tipo + "_" + n + ".png"; },
  // de la lista de bichos (["m03", "j03"]), cuáles ya tienen sus cuadros listos: { m03: { caminar: 8, golpe: 8 } }
  cuadrosBichos: function (rs, lista) {
    const A = gdjs.abeja, U = A.ui, T = A.CUADROS_BICHOS || {}, out = {};
    const g = rs.getGame(), im = g.getImageManager ? g.getImageManager() : null;
    const C = A.cargaBichos = A.cargaBichos || { listas: {}, pidiendo: {} };
    const nombres = function (b) {
      const l = [];
      ["caminar", "golpe", "abre"].forEach(function (t) { for (let n = 0; n < (T[b][t] || 0); n++) l.push(U.nombreCuadroBicho(b, t, n)); }); // abre: la cueva de la mina
      return l;
    };
    let todos = true;
    lista.forEach(function (b) {
      if (!T[b]) return;
      if (!im || !im.loadResource || C.listas[b]) { out[b] = T[b]; return; } // sin cargador (pruebas): como si ya estuvieran
      todos = false;
      if (!C.pidiendo[b]) {
        C.pidiendo[b] = true;
        const listo = function () { delete C.pidiendo[b]; C.listas[b] = true; };
        Promise.all(nombres(b).map(function (n) { return im.loadResource(n); })).then(listo, listo);
      }
    });
    if (todos && im && g.getResourceLoader) { // los de la zona ya se ven: se sueltan los demás
      for (const b in C.listas) {
        if (lista.indexOf(b) >= 0) continue;
        const rl = g.getResourceLoader();
        nombres(b).forEach(function (n) { const r = rl.getResource(n); if (r) { try { im.unloadResource(r); } catch (e) {} } });
        delete C.listas[b];
      }
    }
    return out;
  },
  // muestra en el Sprite (animación "v") el dibujo pedido (un cuadro suelto, que no está en ningún Sprite)
  // (anim: la animación vacía del Sprite con el tamaño del dibujo; "v" = 224 px de las skins, "v364" / "v520" los bichos)
  ponerDibujo: function (rs, spr, nombre, anim) {
    anim = anim || "v";
    if (spr.getAnimationName() !== anim) spr.setAnimationName(anim);
    spr.__cuadro = nombre;
    if (spr._animationFrameDirty && spr._updateAnimationFrame) spr._updateAnimationFrame(); // que GDevelop no pise el dibujo después
    const g = rs.getGame(), im = g.getImageManager ? g.getImageManager() : null, ro = spr.getRendererObject ? spr.getRendererObject() : null;
    if (im && ro) { const t = im.getPIXITexture(nombre); if (ro.texture !== t) ro.texture = t; }
    return nombre;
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
    // sin cuadrado de fondo en la pantalla abierta (pedido de Agustin)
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
    // sin cuadrado de fondo en la pantalla abierta (pedido de Agustin)
    if (spr) { U.mostrar(spr, true); spr.setScale(0.5); spr.setX(cx - 32); spr.setY(c.y1 + 1); return; }
    if (!pintor) return;
    const R = function (x1, y1, x2, y2, col) { U.rect(pintor, x1, y1, x2, y2, col); };
    R(cx - 23, cy - 2, cx + 23, cy + 26, "70;45;25");                                 // contorno de la casa
    R(cx - 20, cy + 1, cx + 20, cy + 23, "245;225;180");                              // pared
    for (let k = 0; k < 6; k++) R(cx - 27 + k * 4, cy - 6 - k * 5, cx + 27 - k * 4, cy - 1 - k * 5, k % 2 ? "255;190;40" : "230;150;20"); // techo de miel (escalonado)
    R(cx - 6, cy + 9, cx + 6, cy + 23, "120;75;35");                                  // puerta
    R(cx + 10, cy + 6, cx + 17, cy + 13, "120;190;240");                              // ventanita
  },

  // ---------- Jefe infinito, el Escarabajo Infinito ----------
  // Ya no tiene ícono en la barra de abajo: se entra desde el Pueblo (pedido de Agustin, 17-dic).
  // tocoJefe / botonJefe quedan sin efecto para no tocar todas las pantallas.
  tocoJefe: function () { return false; },
  botonJefe: function (rs) { const spr = gdjs.abeja.ui.obj(rs, "SprNavJefe"); if (spr) gdjs.abeja.ui.mostrar(spr, false); },

  // ---------- Toques ----------
  // Devuelve {x, y} si en este frame se soltó el dedo o el mouse, si no null
  toque: function (rs) {
    const entrada = rs.getGame().getInputManager();
    if (!entrada.isMouseButtonReleased(0)) return null;
    const xy = rs.getLayer("").convertCoords(entrada.getCursorX(), entrada.getCursorY());
    return { x: xy[0], y: xy[1] };
  },
  // Botón X de cerrar: el dibujo boton_cerrar.png (sacado de la X de las ventanas dibujadas), reutilizado en todas las pantallas.
  // Devuelve true si lo dibujó. Si se pasa el texto "X" viejo, lo deja invisible (sigue sirviendo para el toque).
  cerrarX: function (escena, cx, cy, lado, textoX) {
    const s = escena.getObjects("SprCerrar")[0];
    if (!s) return false;
    s.hide(false); s.setScale(lado / 128); s.setX(cx - lado / 2); s.setY(cy - lado / 2);
    if (textoX && textoX.setOpacity) textoX.setOpacity(0);
    return true;
  },
  ocultarCerrarX: function (escena) { const s = escena.getObjects("SprCerrar")[0]; if (s) s.hide(true); },
  tocado: function (toque, o) {
    if (!toque || !o || o.isHidden()) return false;
    const c = gdjs.abeja.ui.caja(o, 14);
    return toque.x >= c.x1 && toque.x <= c.x2 && toque.y >= c.y1 && toque.y <= c.y2;
  },
};
