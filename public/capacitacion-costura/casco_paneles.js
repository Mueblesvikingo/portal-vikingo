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
  // forma: perfil [[u, v], …] en el plano ancho × alto (extruido a lo largo del fondo), o { plano: "dh" | "wd" | "wh", p: [[u, v], …] }
  const fo = b[8], forma = fo && (Array.isArray(fo) ? fo : fo.p), plano = fo && !Array.isArray(fo) ? fo.plano : "wh";
  if (forma && forma.length > 2) {
    // pieza con forma: el perfil se extruye a lo largo del tercer eje; se dibujan las caras que dan a la cámara
    const F = plano === "dh" ? (u, v, j) => puntoPieza(b, j * w, u, v) : plano === "wd" ? (u, v, j) => puntoPieza(b, u, v, j * h) : (u, v, j) => puntoPieza(b, u, j * d, v);
    const delante = forma.map(([u, v]) => F(u, v, 0)), detras = forma.map(([u, v]) => F(u, v, 1));
    const cara = (p) => {
      const c = [0, 1, 2].map((i) => p.reduce((a, q) => a + q[i], 0) / p.length);
      let n = [0, 0, 0];
      for (let i = 0; i < p.length; i++) { const a = p[i], q = p[(i + 1) % p.length]; n = [n[0] + (a[1] - q[1]) * (a[2] + q[2]), n[1] + (a[2] - q[2]) * (a[0] + q[0]), n[2] + (a[0] - q[0]) * (a[1] + q[1])]; }
      return { p, c, n };
    };
    const cc = puntoPieza(b, w / 2, d / 2, h / 2);
    const caras = [cara(delante), cara(detras)];
    for (let i = 0; i < forma.length; i++) { const k = (i + 1) % forma.length; caras.push(cara([delante[i], delante[k], detras[k], detras[i]])); }
    let s = `<g opacity="${op}">`;
    caras.map((f) => { let n = f.n; if (n.reduce((a, q, i) => a + q * (f.c[i] - cc[i]), 0) < 0) n = n.map((q) => -q); const lo = Math.hypot(...n) || 1; return { ...f, n, lo, vis: (n[0] * VISTA3[0] + n[1] * VISTA3[1] + n[2] * VISTA3[2]) / lo }; })
      .filter((f) => f.vis > 0.001).sort((a, b2) => (a.p.length > 4 ? 1 : 0) - (b2.p.length > 4 ? 1 : 0))
      .forEach((f) => { const arriba = f.n[2] / f.lo; s += `<polygon points="${pt(f.p.map((q) => P3(...q)))}" fill="${arriba > 0.6 ? fill : mezclaC(fill, "#5b4614", arriba > 0 ? 0.12 : f.p.length > 4 ? 0.2 : 0.3)}" ${st}/>`; });
    return s + "</g>";
  }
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
// ---------- ensamble con la geometría REAL de SolidWorks (E.malla): cada pieza = [núm, { tri: [x,y,z × 3, …] }] en cm ----------
// Vista isométrica como el plano; las caras se pintan de atrás hacia adelante y solo se trazan las aristas verdaderas (no las de los triángulos).
const _aristas = new WeakMap();
function aristasDe(tri) {
  if (_aristas.has(tri)) return _aristas.get(tri);
  const n = tri.length / 9, nor = [], mapa = new Map(), clave = (a, b) => { const A = a.join(","), B = b.join(","); return A < B ? A + "|" + B : B + "|" + A; };
  const pts = (i) => [0, 1, 2].map((k) => [tri[i * 9 + k * 3], tri[i * 9 + k * 3 + 1], tri[i * 9 + k * 3 + 2]]);
  for (let i = 0; i < n; i++) {
    const [a, b, c] = pts(i), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    const nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], lo = Math.hypot(...nn) || 1;
    nor.push(nn.map((v) => v / lo));
    [[a, b], [b, c], [c, a]].forEach(([p, q], e) => { const k = clave(p, q); if (!mapa.has(k)) mapa.set(k, []); mapa.get(k).push([i, e]); });
  }
  const bordes = Array.from({ length: n }, () => []);
  mapa.forEach((usos) => {
    const real = usos.length !== 2 || Math.abs(nor[usos[0][0]][0] * nor[usos[1][0]][0] + nor[usos[0][0]][1] * nor[usos[1][0]][1] + nor[usos[0][0]][2] * nor[usos[1][0]][2]) < 0.94;
    if (real) usos.forEach(([i, e]) => bordes[i].push(e));
  });
  const r = { nor, bordes };
  _aristas.set(tri, r);
  return r;
}
function vista3Dmalla(E, hasta, t, color) {
  const C30 = Math.cos(Math.PI / 6), S30 = 0.5, PR = (x, y, z) => [(x + y) * C30, (x - y) * S30 - z];
  // encuadre con todo el ensamble (no cambia de paso a paso)
  if (!E._caja) {
    let mnX = 1e9, mxX = -1e9, mnY = 1e9, mxY = -1e9;
    E.pasos.forEach((p) => p.piezas.forEach((b) => { const tr = b[1].tri; for (let i = 0; i < tr.length; i += 3) { const q = PR(tr[i], tr[i + 1], tr[i + 2]); mnX = Math.min(mnX, q[0]); mxX = Math.max(mxX, q[0]); mnY = Math.min(mnY, q[1]); mxY = Math.max(mxY, q[1]); } }));
    const sc = Math.min(880 / (mxX - mnX), 720 / (mxY - mnY + 30));
    E._caja = { sc, ox: 540 - ((mnX + mxX) / 2) * sc, oy: 840 - ((mnY + mxY) / 2) * sc };
  }
  const { sc, ox, oy } = E._caja, P3 = (x, y, z) => { const q = PR(x, y, z); return [ox + q[0] * sc, oy + q[1] * sc]; };
  // cada pieza se pinta completa, de atrás hacia adelante (orden por cajas, como vista3D): así las piezas quedan unidas a tope y ninguna «traspasa» a otra
  const piezas = [], luz = [0.35, -0.55, 0.76], VV = [1, -1, 1];
  E.pasos.forEach((p, i) => {
    if (i > hasta) return;
    p.piezas.forEach((b, j) => {
      const caras = [];
      const nuevo = i === hasta, pr = nuevo ? P(t, 0.5 + j * 0.35, 1.1 + j * 0.35) : 1, dz = (1 - pr) * 25, tr = b[1].tri, { nor, bordes } = aristasDe(tr);
      const fill = nuevo ? "#f2c879" : "#ece3cf", borde = nuevo ? color : "#8f866f";
      for (let k = 0; k < tr.length / 9; k++) {
        const v = [0, 1, 2].map((m) => [tr[k * 9 + m * 3], tr[k * 9 + m * 3 + 1], tr[k * 9 + m * 3 + 2] + dz]);
        const prof = v.reduce((a, q) => a + q[0] - q[1] + q[2], 0) / 3;
        const ilum = Math.abs(nor[k][0] * luz[0] + nor[k][1] * luz[1] + nor[k][2] * luz[2]);
        if (nor[k][0] * VV[0] + nor[k][1] * VV[1] + nor[k][2] * VV[2] < -1e-6) continue; // cara de atrás: no se ve
        caras.push({ prof, v, op: nuevo ? pr : 1, fill: mezclaC(fill, "#5b4614", 0.34 * (1 - ilum)), borde, ed: bordes[k] });
      }
      const e = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
      for (let m = 0; m < tr.length; m += 3) { e[0] = Math.min(e[0], tr[m]); e[1] = Math.max(e[1], tr[m]); e[2] = Math.min(e[2], tr[m + 1]); e[3] = Math.max(e[3], tr[m + 1]); e[4] = Math.min(e[4], tr[m + 2] + dz); e[5] = Math.max(e[5], tr[m + 2] + dz); }
      caras.sort((a, b) => a.prof - b.prof);
      piezas.push({ env: e, caras });
    });
  });
  const ee = 0.01, antes = (A, B) => A[2] >= B[3] - ee || A[1] <= B[0] + ee || A[5] <= B[4] + ee;
  const quedan = piezas.map((_, i) => i), orden = [];
  while (quedan.length) {
    let k = quedan.findIndex((i) => !quedan.some((j) => j !== i && antes(piezas[j].env, piezas[i].env) && !antes(piezas[i].env, piezas[j].env)));
    if (k < 0) k = quedan.reduce((m, i, q) => (piezas[i].env[3] > piezas[quedan[m]].env[3] ? q : m), 0);
    orden.push(piezas[quedan[k]]); quedan.splice(k, 1);
  }
  const caras = orden.flatMap((p) => p.caras);
  let s = caras.map((c) => {
    const q = c.v.map((p) => P3(...p)), pt = q.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
    const lineas = c.ed.map((e) => { const a = q[e], b = q[(e + 1) % 3]; return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }).join("");
    return `<g opacity="${c.op}"><polygon points="${pt}" fill="${c.fill}" stroke="${c.fill}" stroke-width="0.8" stroke-linejoin="round"/>${lineas ? `<path d="${lineas}" stroke="${c.borde}" stroke-width="2" fill="none" stroke-linecap="round"/>` : ""}</g>`;
  }).join("");
  // clavadora: golpes en las piezas nuevas, uno tras otro
  const nuevas = E.pasos[hasta] ? E.pasos[hasta].piezas : [], t0 = 0.8 + nuevas.length * 0.35;
  if (nuevas.length && t > t0) {
    const k = Math.min(nuevas.length - 1, Math.floor((t - t0) / 0.45)), tr = nuevas[k][1].tri, f = ((t - t0) % 0.45) / 0.45;
    let cx = 0, cy = 0, cz = -1e9; const nv = tr.length / 3;
    for (let i = 0; i < tr.length; i += 3) { cx += tr[i] / nv; cy += tr[i + 1] / nv; cz = Math.max(cz, tr[i + 2]); }
    const [px, py] = P3(cx, cy, cz);
    s += `<circle cx="${px}" cy="${py}" r="${10 + 30 * f}" fill="${C.rojo}" opacity="${0.55 * (1 - f)}"/>` + clavadora(px + 60, py - 120, 0.55, f);
  }
  return s + T(540, 1330, "geometría del ensamble de SolidWorks", { s: 26, w: 700, c: C.gris });
}
function vista3D(E, hasta, t, color) {
  if (E.malla) return vista3Dmalla(E, hasta, t, color);
  const todas = E.pasos.flatMap((p) => p.piezas);
  const envs = todas.map((b) => cajaEnv(b.slice(1)));
  const L = Math.max(...envs.map((e) => e[1])), W = Math.max(...envs.map((e) => e[3])), H = Math.max(...envs.map((e) => e[5]));
  const iso = !!(E.vista && E.vista.iso);
  const kx = (E.vista && E.vista.kx) || KX3, ky = (E.vista && E.vista.ky) || KY3;
  // isométrica como el plano: el largo x baja a la derecha, el fondo y sube a la derecha; se ven frente, lado derecho y arriba
  const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
  const PR = iso ? (x, y, z) => [(x + y) * C30, (x - y) * S30 - z] : (x, y, z) => [x + y * kx, -(z + y * ky)];
  VISTA3 = iso ? [S30, -S30, C30] : [kx, -1, ky];
  const esq = []; envs.forEach((e) => [0, 1].forEach((i) => [2, 3].forEach((j) => [4, 5].forEach((k) => esq.push(PR(e[i], e[j], e[k]))))));
  const mnX = Math.min(...esq.map((q) => q[0])), mxX = Math.max(...esq.map((q) => q[0])), mnY = Math.min(...esq.map((q) => q[1])), mxY = Math.max(...esq.map((q) => q[1]));
  const sc = Math.min(880 / (mxX - mnX), 740 / (mxY - mnY + 30));
  const ox = 540 - ((mnX + mxX) / 2) * sc, oy = 840 - ((mnY + mxY) / 2) * sc;
  const P3 = (x, y, z) => { const q = PR(x, y, z); return [ox + q[0] * sc, oy + q[1] * sc]; };
  const cajas = [];
  E.pasos.forEach((p, i) => {
    if (i > hasta) return;
    p.piezas.forEach((b, j) => {
      const nuevo = i === hasta, pr = nuevo ? P(t, 0.5 + j * 0.35, 1.1 + j * 0.35) : 1;
      cajas.push({ b: [b[1], b[2], b[3] + (1 - pr) * 25, b[4], b[5], b[6], b[7], b[8], b[9]], nuevo, op: nuevo ? pr : 1 });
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
