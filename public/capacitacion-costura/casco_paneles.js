// Paneles de capacitación de ARMADO DE CASCO, armados desde los planos de carpintería (tendidos_trabajo/casco_datos.mjs).
// Se carga después de motor.js y comun_paneles.js. Cada HTML define D (un mueble) y llama arrancar(panelCasco(D)).
// Confirmado por el usuario (09/12/2026): armado de casco y corte de madera son procesos distintos (aquí las piezas ya vienen cortadas);
// se une con clavadora / grapadora neumática; orden: base → postes → respaldo → soportes.
// La etapa de cada pieza sale de su nombre en el plano: se pide confirmarla con carpintería. Brazos, portavasos y MDF: orden por confirmar.
const MAD = "#e6c894", MAD_B = "#8a6a3a", MDF = "#d9d2c3";
const ETAPAS = {
  B: { tit: "Armar la base", tc: "Armar el marco", c: "#1f3552", corto: "Base", cc: "Marco" },
  P: { tit: "Poner los postes", c: "#2f7a5a", corto: "Postes" },
  R: { tit: "Armar el respaldo", c: "#7a3fa0", corto: "Respaldo" },
  S: { tit: "Poner los soportes", c: "#b0662a", corto: "Soportes" },
  A: { tit: "Brazos", c: "#9a5b00", corto: "Brazos", extra: true },
  V: { tit: "Consola portavasos", c: "#9a5b00", corto: "Portavasos", extra: true },
  M: { tit: "Piezas de MDF", c: "#6b7280", corto: "MDF", extra: true },
};
const ORDEN = ["B", "P", "R", "S"], EXTRAS = ["A", "V", "M"];
const fmtC = (v) => String(v);
const medida = (p) => `${fmtC(p[2])} × ${fmtC(p[3])}`;
const cant = (p) => (p[4] ? "×" + p[4] : "×0 ?");

// clavadora neumática (genérica) con su manguera; dispara = 0..1 (destello)
function clavadora(x, y, k = 1, dispara = 0, op = 1) {
  return `<g transform="translate(${x} ${y}) scale(${k})" opacity="${op}">
    <path d="M -150 -40 Q -230 -20 -260 60" fill="none" stroke="#374151" stroke-width="10" stroke-linecap="round"/>
    <rect x="-150" y="-70" width="200" height="70" rx="22" fill="#f5b800" stroke="#1f3552" stroke-width="5"/>
    <rect x="-130" y="0" width="46" height="110" rx="14" fill="#374151" stroke="#1f3552" stroke-width="5"/>
    <rect x="20" y="-60" width="34" height="120" rx="8" fill="#9ca3af" stroke="#1f3552" stroke-width="5"/>
    <rect x="-60" y="-10" width="80" height="34" rx="8" fill="#6b7280" stroke="#1f3552" stroke-width="4"/>
    ${dispara > 0 ? `<circle cx="37" cy="74" r="${14 + 26 * dispara}" fill="${C.rojo}" opacity="${0.6 * (1 - dispara)}"/>` : ""}</g>`;
}
// tira de madera a escala con su rótulo
function tira(p, x, y, k, op, et) {
  const w = Math.max(p[2] * k, 18), h = Math.max(p[3] * k, 30), f = et === "M" ? MDF : MAD;
  let s = `<g opacity="${op}"><circle cx="${x - 20}" cy="${y + h / 2}" r="26" fill="${ETAPAS[et].c}"/>${T(x - 20, y + h / 2 + 10, fmtC(p[0]), { s: 26, w: 900, c: "#fff" })}`;
  s += R(x + 16, y, w, h, f, { st: MAD_B, sw: 3, rx: 2 });
  s += T(x + 16, y + h + 38, p[1], { s: 32, w: 900, a: "start", c: C.navy });
  s += T(990, y + h + 38, `${medida(p)} · ${cant(p)}`, { s: 32, w: 800, a: "end", c: p[4] ? C.rojo : AMB });
  return s + "</g>";
}
// páginas de tiras para que quepan entre y0 y yMax
function paginas(pzs, k, y0 = 400, yMax = 1420) {
  const alto = (p) => Math.max(p[3] * k, 30) + 70;
  const pags = []; let pg = [], usado = 0;
  pzs.forEach((p) => { if (pg.length && usado + alto(p) > yMax - y0) { pags.push(pg); pg = []; usado = 0; } pg.push(p); usado += alto(p); });
  if (pg.length) pags.push(pg);
  return pags.map((g) => { const libre = (yMax - y0) - g.reduce((a, p) => a + alto(p), 0), extra = Math.min(90, libre / g.length); let y = y0; return g.map((p) => { const r = { p, y }; y += alto(p) + extra; return r; }); });
}

// ---------- armado en 3D (oblicuo) paso por paso: D.ensamble = { pasos: [{ tit, txt, piezas: [[núm, x, y, z, w, d, h, giro?], …] }] } en cm ----------
// giro (opcional, grados): la pieza gira sobre su esquina x,y (escuadras en diagonal de la Valencia 502).
// incl (opcional, 9.º valor, grados): el largo d de la pieza sube hacia arriba (patas de gallo de la 602); se aplica antes del giro.
// x = largo, y = fondo, z = alto. Posiciones tomadas del dibujo del plano: es un esquema, las medidas exactas están en el plano.
const KX3 = 0.45, KY3 = 0.32;
// punto de una pieza girada o inclinada: primero se inclina (el fondo d sube hacia z, «incl» en grados), luego gira sobre z («giro»), todo sobre la esquina x,y,z
function puntoPieza(b, dx, dy, dz) {
  const [x, y, z, , , , giro = 0, incl = 0] = b;
  const ri = (incl * Math.PI) / 180, yi = dy * Math.cos(ri) - dz * Math.sin(ri), zi = dy * Math.sin(ri) + dz * Math.cos(ri);
  const rg = (giro * Math.PI) / 180;
  return [x + dx * Math.cos(rg) - yi * Math.sin(rg), y + dx * Math.sin(rg) + yi * Math.cos(rg), z + zi];
}
let VISTA3 = [KX3, -1, KY3]; // hacia dónde mira la cámara (lo fija vista3D): una cara se ve si su normal apunta hacia acá
function caja3(P3, b, fill, stroke, op) {
  const [x, y, z, w, d, h, giro, incl] = b, pt = (a) => a.map((q) => q.map((n) => n.toFixed(1)).join(",")).join(" ");
  const st = `stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"`;
  if (giro || incl) {
    // pieza girada o inclinada (escuadras en diagonal de la 502, patas de gallo de la 602): se dibujan solo las caras que dan a la cámara
    const Q = (i, j, k) => puntoPieza(b, i * w, j * d, k * h);
    const caras = [
      [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]],
      [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]],
      [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]];
    let s = `<g opacity="${op}">`;
    caras.forEach((cf, ci) => {
      const p = cf.map((q) => Q(...q)), u = p[1].map((v, i) => v - p[0][i]), v = p[3].map((n, i) => n - p[0][i]);
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const cc = Q(0.5, 0.5, 0.5), fc = [0, 1, 2].map((i) => (p[0][i] + p[2][i]) / 2);
      if (n.reduce((a, q, i) => a + q * (fc[i] - cc[i]), 0) < 0) n = n.map((q) => -q); // normal hacia afuera
      const lo = Math.hypot(...n) || 1, vis = (n[0] * VISTA3[0] + n[1] * VISTA3[1] + n[2] * VISTA3[2]) / lo;
      if (vis <= 0.001) return;
      const arriba = n[2] / lo;
      s += `<polygon points="${pt(p.map((q) => P3(...q)))}" fill="${arriba > 0.6 ? fill : mezclaC(fill, "#5b4614", arriba > 0 ? 0.18 : 0.3)}" ${st}/>`;
    });
    return s + "</g>";
  }
  const A = (dx, dy, dz) => P3(x + dx, y + dy, z + dz);
  return `<g opacity="${op}"><polygon points="${pt([A(0, 0, 0), A(w, 0, 0), A(w, 0, h), A(0, 0, h)])}" fill="${mezclaC(fill, "#5b4614", 0.18)}" ${st}/>` +
    `<polygon points="${pt([A(w, 0, 0), A(w, d, 0), A(w, d, h), A(w, 0, h)])}" fill="${mezclaC(fill, "#5b4614", 0.32)}" ${st}/>` +
    `<polygon points="${pt([A(0, 0, h), A(w, 0, h), A(w, d, h), A(0, d, h)])}" fill="${fill}" ${st}/></g>`;
}
function mezclaC(a, b, p) {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = h(a), B = h(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * p).toString(16).padStart(2, "0")).join("");
}
// orden de pintado: se ve desde el frente (y = 0), la derecha (+x) y arriba; una pieza va antes que otra si queda
// del todo detrás (más fondo), a la izquierda o abajo de ella. Las giradas usan su caja envolvente.
function cajaEnv(b) {
  const [x, y, z, w, d, h, giro, incl] = b;
  if (!giro && !incl) return [x, x + w, y, y + d, z, z + h];
  const px = [];
  [0, 1].forEach((i) => [0, 1].forEach((j) => [0, 1].forEach((k) => px.push(puntoPieza(b, i * w, j * d, k * h)))));
  const mn = (q) => Math.min(...px.map((p) => p[q])), mx = (q) => Math.max(...px.map((p) => p[q]));
  return [mn(0), mx(0), mn(1), mx(1), mn(2), mx(2)];
}
function ordenarCajas(cajas) {
  const env = cajas.map((c) => cajaEnv(c.b)), e = 0.01;
  const antes = (A, B) => A[2] >= B[3] - e || A[1] <= B[0] + e || A[5] <= B[4] + e; // A detrás, a la izquierda o abajo de B
  const quedan = cajas.map((_, i) => i), orden = [];
  while (quedan.length) {
    let k = quedan.findIndex((i) => !quedan.some((j) => j !== i && antes(env[j], env[i]) && !antes(env[i], env[j])));
    if (k < 0) k = quedan.reduce((m, i, q) => (env[i][3] > env[quedan[m]][3] ? q : m), 0);
    orden.push(cajas[quedan[k]]); quedan.splice(k, 1);
  }
  cajas.splice(0, cajas.length, ...orden);
}
function vista3D(E, hasta, t, color) {
  const todas = E.pasos.flatMap((p) => p.piezas);
  const envs = todas.map((b) => cajaEnv(b.slice(1)));
  const L = Math.max(...envs.map((e) => e[1])), W = Math.max(...envs.map((e) => e[3])), H = Math.max(...envs.map((e) => e[5]));
  const kx = (E.vista && E.vista.kx) || KX3, ky = (E.vista && E.vista.ky) || KY3;
  VISTA3 = [kx, -1, ky];
  const xExt = L + W * kx, yExt = H + 30 + W * ky, sc = Math.min(880 / xExt, 760 / yExt);
  const sx = 540 - (xExt * sc) / 2, sy = Math.min(1240, 860 + (yExt * sc) / 2);
  const P3 = (x, y, z) => [sx + (x + y * kx) * sc, sy - (z + y * ky) * sc];
  const cajas = [];
  E.pasos.forEach((p, i) => {
    if (i > hasta) return;
    p.piezas.forEach((b, j) => {
      const nuevo = i === hasta, pr = nuevo ? P(t, 0.5 + j * 0.35, 1.1 + j * 0.35) : 1;
      cajas.push({ b: [b[1], b[2], b[3] + (1 - pr) * 25, b[4], b[5], b[6], b[7], b[8]], nuevo, op: nuevo ? pr : 1 });
    });
  });
  ordenarCajas(cajas);
  let s = cajas.map((c) => caja3(P3, c.b, c.nuevo ? "#f2c879" : "#ece3cf", c.nuevo ? color : "#a09784", c.op)).join("");
  // clavadora: golpes en las piezas nuevas, uno tras otro
  const nuevas = E.pasos[hasta] ? E.pasos[hasta].piezas : [], t0 = 0.8 + nuevas.length * 0.35;
  if (nuevas.length && t > t0) {
    const k = Math.min(nuevas.length - 1, Math.floor((t - t0) / 0.45)), b = nuevas[k], f = ((t - t0) % 0.45) / 0.45;
    const eb = cajaEnv(b.slice(1)), [cx, cy] = P3((eb[0] + eb[1]) / 2, (eb[2] + eb[3]) / 2, eb[5]);
    s += `<circle cx="${cx}" cy="${cy}" r="${10 + 30 * f}" fill="${C.rojo}" opacity="${0.55 * (1 - f)}"/>` + clavadora(cx + 60, cy - 120, 0.55, f);
  }
  return s + T(540, 1330, "esquema según el dibujo del plano · medidas exactas en el plano", { s: 26, w: 700, c: C.gris });
}

function panelCasco(D) {
  const pzs = D.piezas, escenas = [];
  const total = pzs.reduce((a, p) => a + p[4], 0), tipos = pzs.length;
  const hayCero = pzs.some((p) => !p[4]);
  const porEt = (e) => pzs.filter((p) => p[5] === e);
  const tit = (e) => (D.converticama && e === "B" ? ETAPAS.B.tc : ETAPAS[e].tit);
  const corto = (e) => (D.converticama && e === "B" ? ETAPAS.B.cc : ETAPAS[e].corto);
  const kMax = Math.min(7, 860 / Math.max(...pzs.map((p) => p[2])));

  // 1. el mueble en números
  escenas.push({ d: 7, tit: `Así es: ${D.mueble}`, txt: `${D.titulo} (${D.id}). El casco lleva <b>${total} piezas</b> de <b>${tipos} tipos</b>${D.nota ? `; ${D.nota}` : ""}.`,
    dib: (t) => {
      let s = `<g opacity="${P(t, 0.2, 0.8)}">${R(110, 400, 400, 230, C.navy, { rx: 30, sw: 0 })}${T(310, 520, String(total), { s: 110, w: 900, c: C.amarillo })}${T(310, 590, "piezas", { s: 30, w: 800, c: "#fff" })}</g>`;
      s += `<g opacity="${P(t, 0.8, 1.4)}">${R(570, 400, 400, 230, "#fff", { rx: 30, st: C.navy, sw: 4 })}${T(770, 520, String(tipos), { s: 110, w: 900, c: C.navy })}${T(770, 590, "tipos de pieza", { s: 30, w: 800, c: C.navy })}</g>`;
      let y = 700;
      [...ORDEN, ...EXTRAS].forEach((e, i) => {
        const ps = porEt(e); if (!ps.length) return;
        const n = ps.reduce((a, p) => a + p[4], 0), op = P(t, 1.6 + i * 0.5, 2.1 + i * 0.5);
        s += `<g opacity="${op}">${R(110, y, 860, 96, "#fff", { rx: 20, st: ETAPAS[e].c, sw: 4, d: ETAPAS[e].extra ? "10 6" : "" })}${R(110, y, 24, 96, ETAPAS[e].c, { rx: 0, sw: 0 })}${T(160, y + 60, corto(e), { s: 36, w: 900, a: "start", c: ETAPAS[e].c })}${T(940, y + 60, `${n} piezas`, { s: 34, w: 800, a: "end", c: C.navy })}</g>`;
        y += 116;
      });
      return s;
    } });

  // 2. lo que necesitas
  escenas.push({ d: 7, tit: "Lo que necesitas", txt: "Las <b>piezas ya cortadas</b> (vienen de <b>corte de madera</b>), el <b>plano de armado</b> y la <b>clavadora o grapadora neumática</b>.",
    dib: (t) => {
      let s = `<g opacity="${P(t, 0.3, 0.9)}">${R(90, 380, 900, 300, "#fff", { rx: 24, st: "#d6dce6", sw: 3 })}`;
      [0, 1, 2, 3].forEach((i) => (s += R(140, 430 + i * 50, 420 - i * 60, 30, MAD, { st: MAD_B, sw: 3, rx: 2 })));
      s += T(780, 520, "PIEZAS CORTADAS", { s: 30, w: 900, c: C.navy }) + T(780, 560, "de corte de madera", { s: 28, w: 700, c: C.gris }) + "</g>";
      s += `<g opacity="${P(t, 1.5, 2.1)}">${R(90, 710, 900, 380, "#fff", { rx: 24, st: "#d6dce6", sw: 3 })}${clavadora(420, 880, 1, P(t, 3, 3.6) * (1 - P(t, 3.6, 4)))}${T(780, 880, "CLAVADORA", { s: 30, w: 900, c: C.navy })}${T(780, 920, "o grapadora neumática", { s: 28, w: 700, c: C.gris })}</g>`;
      s += `<g opacity="${P(t, 2.7, 3.3)}">${R(90, 1120, 900, 260, "#fff", { rx: 24, st: "#d6dce6", sw: 3 })}${R(150, 1160, 150, 190, "#fff", { st: C.navy, sw: 4, rx: 6 })}${L(175, 1210, 275, 1210, { c: C.gris, w: 5 })}${L(175, 1250, 275, 1250, { c: C.gris, w: 5 })}${L(175, 1290, 250, 1290, { c: C.gris, w: 5 })}${T(620, 1230, "PLANO DE ARMADO", { s: 30, w: 900, c: C.navy })}${T(620, 1270, "números = piezas", { s: 28, w: 700, c: C.gris })}</g>`;
      return s;
    } });

  // 3. las piezas (6 por escena)
  for (let i = 0; i < pzs.length; i += 6) {
    const g = pzs.slice(i, i + 6), np = Math.ceil(pzs.length / 6);
    escenas.push({ d: 3 + g.length * 1, tit: "Las piezas" + (np > 1 ? ` (${i / 6 + 1} de ${np})` : ""), txt: "Del <b>plano de carpintería</b>: número, medida (cm) y cuántas. Junta las del mueble antes de empezar.",
      dib: (t) => {
        let s = "", y = 380;
        g.forEach((p, j) => {
          const op = P(t, 0.3 + j * 0.8, 0.8 + j * 0.8), e = p[5];
          s += `<g opacity="${op}"><circle cx="140" cy="${y + 52}" r="34" fill="${ETAPAS[e].c}"/>${T(140, y + 64, fmtC(p[0]), { s: 32, w: 900, c: "#fff" })}`;
          s += T(200, y + 46, p[1], { s: 32, w: 900, a: "start", c: C.navy }) + T(200, y + 86, `${medida(p)} cm · ${corto(e).toLowerCase()}`, { s: 28, w: 800, a: "start", c: C.gris });
          s += T(980, y + 68, cant(p), { s: 44, w: 900, a: "end", c: p[4] ? C.navy : AMB }) + "</g>";
          y += 172;
        });
        return s;
      } });
  }

  // 4. pasos por etapa, en el orden del usuario (con D.ensamble: el casco en 3D, pieza por pieza, en el orden confirmado del taller)
  let n = 1;
  if (D.ensamble) {
    const nombre = (num) => pzs.find((p) => p[0] === num);
    D.ensamble.pasos.forEach((ps, i) => {
      const cuenta = {};
      ps.piezas.forEach((b) => (cuenta[b[0]] = (cuenta[b[0]] || 0) + 1));
      const lista = Object.entries(cuenta).map(([num, c]) => { const p = nombre(Number(num)); return `<b>${c} ${p ? p[1].toLowerCase() : "pieza " + num}</b>${p ? " " + medida(p) : ""}`; }).join(", ");
      const color = ETAPAS[ps.e || "B"].c;
      const corta = Object.keys(cuenta).map((num) => { const p = nombre(Number(num)); return p ? p[1].toLowerCase() : "pieza " + num; }).join(", ");
      const txtL = (ps.txt ? ps.txt + " " : "") + lista + ". Únelas con la <b>clavadora neumática</b>.";
      const txtM = `${ps.txt ? ps.txt + " " : ""}<b>${ps.piezas.length} piezas</b> (${corta}). Únelas con la <b>clavadora</b>.`;
      const largo = (s) => s.replace(/<[^>]+>/g, "").length;
      const txt = largo(txtL) <= 118 ? txtL : largo(txtM) <= 118 ? txtM : `${ps.txt ? ps.txt + " " : ""}<b>${ps.piezas.length} piezas</b>, en color en el dibujo. Únelas con la <b>clavadora</b>.`;
      escenas.push({ d: 4 + ps.piezas.length * 0.8, paso: "PASO " + n++, tit: ps.tit, txt,
        dib: (t) => vista3D(D.ensamble, i, t, color) });
    });
    escenas.push({ d: 6, tit: "Así queda", txt: D.ensamble.final || "El casco terminado, como en el dibujo del plano.", dib: (t) => vista3D(D.ensamble, D.ensamble.pasos.length, t, "#a09784") });
  }
  if (!D.ensamble) ORDEN.forEach((e) => {
    const ps = porEt(e); if (!ps.length) return;
    const k = Math.min(9, 800 / Math.max(...ps.map((p) => p[2])));
    const pags = paginas(ps, k, 400, 1250);
    pags.forEach((pg, ip) => {
      const sum = pg.reduce((a, { p }) => a + p[4], 0);
      escenas.push({ d: 4 + pg.length * 0.9, paso: "PASO " + n++, tit: tit(e) + (pags.length > 1 ? ` (${ip + 1}/${pags.length})` : ""),
        txt: `Junta estas <b>${sum} piezas</b> y únelas con la <b>clavadora neumática</b>, como en el dibujo del plano.`,
        dib: (t) => {
          let s = `${R(90, 340, 900, 6, ETAPAS[e].c, { sw: 0 })}`;
          pg.forEach(({ p, y }, j) => (s += tira(p, 150, y, k, P(t, 0.3 + j * 0.8, 0.8 + j * 0.8), e)));
          const tc = 0.6 + pg.length * 0.8;
          const golpe = (t - tc) % 0.6 / 0.6;
          s += clavadora(840, 1360, 0.7, t > tc ? golpe : 0, P(t, tc - 0.4, tc));
          return s;
        } });
    });
  });

  // 5. brazos, portavasos y MDF: orden por confirmar (salvo que el ensamble en 3D ya los arme en un paso confirmado)
  const enEns = new Set(D.ensamble ? D.ensamble.pasos.flatMap((ps) => ps.piezas.map((b) => b[0])) : []);
  const pendiente = (e) => porEt(e).some((p) => !enEns.has(p[0]));
  EXTRAS.forEach((e) => {
    const ps = porEt(e); if (!ps.length || !pendiente(e)) return;
    const k = Math.min(9, 800 / Math.max(...ps.map((p) => p[2])));
    const pags = paginas(ps, k, 400, 1250);
    pags.forEach((pg, ip) => {
      escenas.push({ d: 4 + pg.length * 0.9, tit: ETAPAS[e].tit + (pags.length > 1 ? ` (${ip + 1}/${pags.length})` : "") + " · por confirmar",
        txt: `Estas piezas están en el plano, pero <b>en qué momento se arman: por confirmar</b> con carpintería.`,
        dib: (t) => {
          let s = "";
          pg.forEach(({ p, y }, j) => (s += tira(p, 150, y, k, P(t, 0.3 + j * 0.8, 0.8 + j * 0.8), e)));
          return s + aviso(1290, "en qué momento se arman", "POR CONFIRMAR", P(t, 1, 1.5));
        } });
    });
  });

  // 6. ojo
  const notas = ["La etapa de cada pieza (base, postes, respaldo, soportes) sale de su nombre en el plano: confírmala con carpintería."];
  if (hayCero) notas.push("Hay piezas con cantidad 0 en la tabla del plano.");
  (D.pend || []).forEach((x) => { const m = x.match(/^([A-ZÁÉÍÓÚa-záéíóúñ ]{3,20}):\s*(.*)$/); if (!m) return notas.push(x); if (D.mueble.toLowerCase().startsWith(m[1].toLowerCase())) notas.push(m[2][0].toUpperCase() + m[2].slice(1)); });
  escenas.push({ d: 4 + notas.length * 2.2, tit: "Ojo: por confirmar", txt: "Antes de armar en serie, <b>confirma con carpintería</b> lo amarillo.",
    dib: (t) => {
      let s = "", y = 380;
      notas.forEach((x, j) => {
        const h = Math.min(300, 100 + Math.ceil(x.length / 42) * 44);
        s += `<g opacity="${P(t, 0.4 + j * 1.1, 1 + j * 1.1)}">${R(90, y, 900, h, "#fff8e1", { rx: 22, st: "#c58a00", sw: 3, d: "10 6" })}${T(130, y + 46, "POR CONFIRMAR", { s: 24, w: 900, a: "start", c: AMB })}`;
        s += `<foreignObject x="130" y="${y + 58}" width="830" height="${h - 64}"><div xmlns="http://www.w3.org/1999/xhtml" style="font:600 32px/1.3 'Segoe UI',Arial,sans-serif;color:#7a5300">${x}</div></foreignObject></g>`;
        y += h + 24;
      });
      return s;
    } });

  // 7. lo que sigue
  const items = D.ensamble ? D.ensamble.pasos.map((ps) => [ps.tit, true]) : ORDEN.filter((e) => porEt(e).length).map((e) => [tit(e), true]);
  EXTRAS.forEach((e) => { if (porEt(e).length && pendiente(e)) items.push([ETAPAS[e].tit + ": cuándo", false]); });
  items.push(["Etapa de cada pieza: confirmar", false]);
  escenas.push({ d: 7, tit: "Lo que sigue", txt: "Revisa que el casco quede como el dibujo del plano y pásalo al siguiente proceso.", dib: (t) => listaSigue(t, items.slice(0, 7)) });

  window.__DUR = escenas.map((e) => e.d);
  return { sala: "CASCO", titulo: D.mueble, sub: `ARMADO DE CASCO · ${D.titulo.replace(/^Converticama /, "").toUpperCase()} ${D.id}`, escenas };
}
