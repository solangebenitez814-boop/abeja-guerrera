// =====================================================================
// HABILIDADES, PODER Y COMPAÑEROS en las peleas especiales (mazmorras y jefe infinito)
// Pedido de Agustin: que en las mazmorras se vean y se usen las habilidades (con AUTO o a mano, el mismo AUTO de la
// pelea) y que aparezcan los compañeros equipados. Cada uno pega por su cuenta, como en la pelea de siempre:
//  - la abeja: su ataque básico (lo maneja cada pantalla, con gdjs.abeja.peleaExtras.golpeAbeja)
//  - cada compañero: a su velocidad de ataque
//  - cada habilidad: cuando termina su espera (sola con AUTO; si no, tocándola)
//  - el poder de la clase: igual que las habilidades
// Supuesto mío: la animación de cada habilidad es una versión simple de la de la pelea (su dibujo de efecto
// vuela, cae, crece en el piso o aparece encima del jefe); los efectos extra (lento, escudo...) no se aplican acá.
//
// Uso en una pantalla (una vez por frame):
//   const PX = gdjs.abeja.peleaExtras.paso(runtimeScene, E, { dt, toque, dentro, activo, blanco: {x, y, piso},
//     abeja: {x, piso}, filaY, pintor, tapa, pegar: function (golpe) { ... } });
//   golpe = { dano, critico, tipo: "habilidad" | "poder" | "companero" }
//   PX.toco = true si el toque fue en la fila (la pantalla no lo usa para otra cosa)
// Objetos de la escena (los arma tools/build_project.py): SprPXAuto, SprPXPoder, SprPXHab (5), SprPXComp (5),
// SprPXFx (14), TxtPXCarga (6: 5 habilidades + poder)
// =====================================================================
gdjs.abeja.peleaExtras = {
  // dibujo y forma de cada habilidad (mismo orden que la planilla): [modo, dibujo de efecto, cuántos]
  // modos: tiro (vuela de la abeja al jefe), cae (llueve encima), piso (crece a los pies), pop (aparece encima del jefe)
  HAB: [
    ["tiro", "aguijon", 2], ["tiro", "polen", 5], ["tiro", "gota", 1, 1.6], ["piso", "charco", 1], ["pop", "onda_grito", 1],
    ["cae", "cristal", 6], ["piso", "celdas", 1], ["tiro", "aguijon", 3], ["tiro", "obrera", 6], ["cae", "panal", 5],
    ["piso", "raices", 1], ["tiro", "gota", 1], ["tiro", "esfera", 1], ["tiro", "avispa", 3], ["tiro", "panal", 1],
    ["cae", "estrella", 5], ["tiro", "colmena", 1, 1.4], ["cae", "castana", 3], ["tiro", "cardo", 1], ["pop", "onda_zumbido", 1],
    ["tiro", "moneda", 1], ["tiro", "gota", 5], ["pop", "polen", 6], ["tiro", "aguijon_oscuro", 1], ["pop", "humo", 4],
    ["tiro", "zangano", 3], ["pop", "tornado", 1], ["pop", "sol", 1, 1.5], ["tiro", "aguijon_plata", 1, 1.4], ["tiro", "aguijon", 6],
    ["pop", "burbuja_dorada", 1, 1.3], ["tiro", "petalo", 5], ["tiro", "dragon", 1, 1.6], ["pop", "luna", 1, 1.5], ["tiro", "carta", 4],
    ["tiro", "mariposa", 4], ["pop", "reina", 1, 1.5], ["cae", "estrella_panal", 6],
  ],
  PODER: ["aguijon", "esfera", "flecha", "espada"], // tiro del poder según la clase (abeja, mago, arquero, espadachín)
  LADO_FX: 256,                                     // lado de los dibujos efecto_*.png
  // lugar de cada compañero respecto de los pies de la abeja (x del centro, y de los pies)
  COMP: [[250, -4], [262, -150], [6, -150], [46, -268], [190, -280]],

  // Golpe básico de la abeja: solo su daño por segundo (los compañeros y habilidades pegan aparte), con críticos
  golpeAbeja: function (seg, rs) { const j = gdjs.abeja.estado.juego; if (rs) gdjs.abeja.ui.sonido(rs, "disparo"); return j.jefeInfGolpe(seg, j.stats.dps); },

  // esconde todo (cada pantalla lo llama al principio del frame; paso() vuelve a mostrar lo que va)
  ocultar: function (rs) {
    ["SprPXAuto", "SprPXPoder", "SprPXHab", "SprPXAro", "SprPXComp", "SprPXFx", "TxtPXCarga"].forEach(function (n) { (rs.getObjects(n) || []).forEach(function (x) { x.hide(true); }); });
  },

  paso: function (rs, E, o) {
    const A = gdjs.abeja, U = A.ui, j = A.estado.juego, g = j.guardado, B = A.BALANCE, s = j.stats, PX = A.peleaExtras;
    const X = E.extras = E.extras || { hab: [], comp: [], saltos: [], poder: 0, fx: [], t: 0 };
    const dt = o.dt || 0, energia = s.energia || 1, mult = 1 + (s.danoJefe || 0);
    const habs = g.equipados.habilidades, comps = g.equipados.companeros, nHab = j.lugaresAbiertos("habilidades"), abiertos = j.lugaresAbiertos("companeros");
    const fila = function (k) { const cx = 52 + 102 * k; return { x1: cx - 40, y1: o.filaY, x2: cx + 40, y2: o.filaY + 80, cx: cx }; };
    const azar = Math.random, crit = function () { return azar() < Math.min(1, s.criticoHab || 0); };
    const res = { toco: false };
    X.t += dt;
    // esperas: arrancan escalonadas, como en la pelea
    // al entrar, todas las esperas arrancan de cero (pedido de Agustin: "cooldown reiniciados")
    for (let i = 0; i < nHab; i++) if (X.hab[i] === undefined) X.hab[i] = 0;
    const pod = j.poder();
    const listoHab = function (i) { const k = habs[i]; return k >= 0 && (X.hab[i] || 0) >= B.habilidades[k].enfriamiento; };
    const listoPoder = function () { return !!pod && X.poder >= pod.espera; };

    // ---------- lanzar: el daño entra cuando el dibujo llega al jefe ----------
    const efecto = function (modo, dib, n, grande, total, tipo, critico) {
      const b = o.blanco, ax = o.abeja.x + 190, ay = o.abeja.piso - 150;
      for (let q = 0; q < n; q++) {
        const f = { dib: dib, modo: modo, t: -q * (modo === "cae" ? 0.1 : 0.08), dano: total / n, tipo: tipo, critico: critico, grande: grande || 1, pego: false };
        if (modo === "tiro") { f.x0 = ax; f.y0 = ay + (azar() - 0.5) * 40; f.x1 = b.x + (azar() - 0.5) * 60; f.y1 = b.y + (azar() - 0.5) * 80; f.dur = 0.3; }
        else if (modo === "cae") { f.x1 = b.x + (azar() - 0.5) * 160; f.y1 = b.y + (azar() - 0.5) * 60; f.x0 = f.x1 + 60; f.y0 = -60; f.dur = 0.4; }
        else if (modo === "piso") { f.x1 = b.x; f.y1 = b.piso - 20; f.x0 = f.x1; f.y0 = f.y1; f.dur = 0.8; }
        else { f.x1 = b.x + (n > 1 ? (azar() - 0.5) * 120 : 0); f.y1 = b.y + (n > 1 ? (azar() - 0.5) * 120 : 0); f.x0 = f.x1; f.y0 = f.y1; f.dur = 0.7; }
        X.fx.push(f);
      }
      if (X.fx.length > 40) X.fx.splice(0, X.fx.length - 40);
    };
    const lanzarHab = function (i) {
      const k = habs[i], h = PX.HAB[k] || ["tiro", "impacto", 1];
      X.hab[i] -= B.habilidades[k].enfriamiento; X.lanzadas = (X.lanzadas || 0) + 1;
      const c = crit(), dano = j.danoHabilidad(k) * (c ? 1 + (s.danoCriticoHab || 0) : 1) * mult;
      efecto(h[0], h[1], h[2], h[3], dano, "habilidad", c);
      U.sonidoHabilidad(rs, k, { tiro: "disparo", cae: "lluvia", piso: "piso" }[h[0]] || "onda");
    };
    const lanzarPoder = function () {
      X.poder = Math.max(0, X.poder - pod.espera);
      const c = crit(), dano = pod.golpes * pod.dano * s.atk * (s.danoHab || 1) * (c ? 1 + (s.danoCriticoHab || 0) : 1) * mult;
      efecto("tiro", PX.PODER[g.clase] || "aguijon", Math.min(6, pod.golpes), 1.2, dano, "poder", c);
      U.sonido(rs, "poder");
    };

    // ---------- toques: AUTO, poder y habilidades (a mano con AUTO apagado) ----------
    if (o.toque) {
      if (o.dentro(fila(0))) { g.autoHabilidades = !g.autoHabilidades; res.toco = true; }
      else if (o.dentro(fila(1))) { if (o.activo && listoPoder()) lanzarPoder(); res.toco = true; }
      else for (let i = 0; i < nHab; i++) if (o.dentro(fila(i + 2))) { if (o.activo && listoHab(i)) lanzarHab(i); res.toco = true; }
    }
    // ---------- esperas: siguen cargando toda la pelea, también mientras la abeja camina al próximo jefe (pedido de Agustin) ----------
    const carga = o.carga === undefined ? o.activo : o.carga;
    if (carga) {
      for (let i = 0; i < nHab; i++) {
        if (habs[i] < 0) continue;
        X.hab[i] = Math.min(B.habilidades[habs[i]].enfriamiento, (X.hab[i] || 0) + dt * energia);
      }
      if (pod) X.poder = Math.min(pod.espera, X.poder + dt * energia);
    }
    // ---------- lanzamientos (solo cuando hay un jefe al que pegarle; si no, esperan listas) ----------
    if (o.activo) {
      for (let i = 0; i < nHab; i++) if (habs[i] >= 0 && listoHab(i) && g.autoHabilidades) lanzarHab(i);
      if (pod && listoPoder() && g.autoHabilidades) lanzarPoder();
      const velComp = 1 + ((j.bonosTecnologia && j.bonosTecnologia().velCompaneros) || 0);
      for (let i = 0; i < abiertos; i++) {
        const k = comps[i];
        if (k === undefined || k < 0) continue;
        X.comp[i] = (X.comp[i] || azar() * 0.5) + dt;
        const cada = 1 / Math.max(0.01, B.companeros[k].velocidad * velComp);
        if (X.comp[i] >= cada) {
          X.comp[i] -= cada; X.saltos[i] = 0.25; X.golpesComp = (X.golpesComp || 0) + 1;
          o.pegar({ dano: Math.max(1, Math.round(j.danoCompanero(k) * mult * (0.9 + 0.2 * azar()))), critico: false, tipo: "companero" });
        }
      }
    }
    // ---------- los dibujos que vuelan: pegan al llegar ----------
    X.fx.forEach(function (f) {
      f.t += dt;
      if (!f.pego && f.t >= f.dur * (f.modo === "pop" || f.modo === "piso" ? 0.35 : 1)) {
        f.pego = true;
        if (o.activo) o.pegar({ dano: Math.max(1, Math.round(f.dano)), critico: f.critico, tipo: f.tipo });
      }
    });
    X.fx = X.fx.filter(function (f) { return f.t < f.dur + 0.25; });
    for (let i = 0; i < X.saltos.length; i++) if (X.saltos[i] > 0) X.saltos[i] = Math.max(0, X.saltos[i] - dt);

    // ---------- dibujar ----------
    const ubicar = function (spr, x, y, esc) { if (!spr) return; U.mostrar(spr, true); spr.setScale(esc); spr.setX(x); spr.setY(y); };
    const anim = function (spr, n) { if (spr.__anim !== n) { spr.__anim = n; spr.setAnimationName(n); } };
    const ver = o.ver !== false;
    // efectos
    const sfx = rs.getObjects("SprPXFx") || [];
    let n = 0;
    if (ver) X.fx.forEach(function (f) {
      if (f.t < 0 || n >= sfx.length) return;
      const sp = sfx[n++], k = Math.min(1, f.t / f.dur), L = PX.LADO_FX;
      anim(sp, f.dib);
      let x, y, lado = 70 * f.grande, op = 255, ang = 0;
      if (f.modo === "tiro" || f.modo === "cae") {
        x = f.x0 + (f.x1 - f.x0) * k; y = f.y0 + (f.y1 - f.y0) * k - (f.modo === "tiro" ? Math.sin(k * Math.PI) * 30 : 0);
        if (f.t > f.dur) { const d = (f.t - f.dur) / 0.25; lado *= 1 + d; op = 255 * (1 - d); }
        if (f.modo === "cae") ang = 20;
      } else if (f.modo === "piso") { x = f.x1; y = f.y1; lado = 260 * f.grande * Math.min(1, k * 2.5); op = f.t > f.dur ? 255 * (1 - (f.t - f.dur) / 0.25) : 255; }
      else { x = f.x1; y = f.y1; lado = 180 * f.grande * (0.5 + 0.6 * Math.min(1, k * 2)); op = 255 * (k < 0.6 ? 1 : Math.max(0, 1 - (k - 0.6) / 0.6)); }
      ubicar(sp, x - lado / 2, y - lado / 2, lado / L);
      if (sp.setOpacity) sp.setOpacity(Math.max(0, Math.min(255, Math.round(op))));
      if (sp.setAngle) sp.setAngle(ang);
    });
    for (; n < sfx.length; n++) U.mostrar(sfx[n], false);
    // compañeros alrededor de la abeja (flotan y dan un saltito hacia el jefe cuando pegan)
    const scomp = rs.getObjects("SprPXComp") || [];
    n = 0;
    if (ver) comps.forEach(function (k, i) {
      if (k < 0 || i >= abiertos || n >= scomp.length) return;
      const sp = scomp[n++], c = PX.COMP[i % PX.COMP.length], lado = 84;
      const sube = Math.sin(X.t * 2.2 + i * 1.3) * 6, salto = Math.sin(Math.min(1, (0.25 - (X.saltos[i] || 0)) / 0.25) * Math.PI) * ((X.saltos[i] || 0) > 0 ? 22 : 0);
      anim(sp, "c" + String(k + 1).padStart(2, "0"));
      ubicar(sp, o.abeja.x + c[0] - lado / 2 + salto, o.abeja.piso + c[1] - lado - sube - salto * 0.4, lado / 224);
    });
    for (; n < scomp.length; n++) U.mostrar(scomp[n], false);
    // fila: AUTO, poder y habilidades (igual que la pelea)
    const auto = rs.getObjects("SprPXAuto")[0], spod = rs.getObjects("SprPXPoder")[0];
    const shab = rs.getObjects("SprPXHab") || [], saro = rs.getObjects("SprPXAro") || [], tcar = rs.getObjects("TxtPXCarga") || [];
    saro.forEach(function (a) { U.mostrar(a, false); });
    const sombra = function (cx, cy, carga, r) {
      const rad = r || 38, hasta = cy - rad + 2 * rad * (1 - carga);
      for (let y = cy - rad; y < hasta; y += 1) { // franjas de 1 px: la sombra llena todo el círculo (pedido de Agustin)
        const yy = Math.min(y + 1, hasta), dy = Math.abs((y + yy) / 2 - cy), m = Math.sqrt(Math.max(0, rad * rad - dy * dy));
        if (m > 0) U.rect(o.tapa, cx - m, y, cx + m, yy, "0;0;0", 150);
      }
    };
    const numero = function (t, txt, cx, cy) { if (!t) return; U.mostrar(t, true); U.centrarEn(t, txt, cx, cy); U.ponerColor(t, "255;255;255"); };
    tcar.forEach(function (t) { U.mostrar(t, false); });
    if (!ver) { [auto, spod].concat(shab, saro).forEach(function (sp) { U.mostrar(sp, false); }); return res; }
    if (auto) { const c = fila(0); ubicar(auto, c.x1, c.y1, 0.5); U.ponerColor(auto, g.autoHabilidades ? "255;255;255" : "110;110;110"); }
    if (spod) {
      const c = fila(1); anim(spod, ["abeja", "mago", "arquero", "espadachin"][g.clase] || "abeja"); ubicar(spod, c.x1, c.y1, 0.5);
      const carga = pod ? Math.min(1, X.poder / pod.espera) : 0;
      if (pod && carga < 1) { sombra(c.cx, c.y1 + 40.5, carga, (g.clase || 0) === 0 ? 28.5 : 31); numero(tcar[5], String(Math.ceil(pod.espera * (1 - carga) / energia)), c.cx, c.y1 + 40); }

    }
    for (let i = 0; i < shab.length; i++) {
      const sp = shab[i], k = habs[i], c = fila(i + 2);
      if (i >= nHab || k === undefined || k < 0) { U.mostrar(sp, false); continue; }
      anim(sp, "h" + String(k + 1).padStart(2, "0")); ubicar(sp, c.cx - 224 * 0.325 / 2, c.y1 + 40 - 224 * 0.325 / 2, 0.325); // adentro del aro dorado
      if (saro[i]) ubicar(saro[i], c.x1, c.y1, 0.5);
      const enfr = B.habilidades[k].enfriamiento, carga = Math.min(1, (X.hab[i] || 0) / enfr);
      if (carga < 1) { sombra(c.cx, c.y1 + 40, carga, 28.5); numero(tcar[i], String(Math.ceil(enfr * (1 - carga) / energia)), c.cx, c.y1 + 40); }

    }
    return res;
  },
};
