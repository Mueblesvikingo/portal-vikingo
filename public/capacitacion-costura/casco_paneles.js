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
function clavadora(x, y, k = 1, dispara = 0, op = 1, espejo = false) {
  return `<g transform="translate(${x} ${y}) scale(${espejo ? -k : k} ${k})" opacity="${op}">
    <path d="M -150 -40 Q -230 -20 -260 60" fill="none" stroke="#d32f2f" stroke-width="10" stroke-linecap="round"/>
    <rect x="-150" y="-70" width="200" height="70" rx="22" fill="#c62828" stroke="#1f2937" stroke-width="5"/>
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
  if (!(E.vista && E.vista.fija)) return vista3Dgira(E, hasta, t, color);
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

// ---------- cámara que gira y se acerca (15/12/2026, pedido del usuario) ----------
// En cada paso la cámara busca el ángulo donde mejor se ven las piezas nuevas (también desde abajo, si se clavan por debajo)
// y se acerca a ellas; en «Así queda» da una vuelta completa al mueble. Vale para la geometría real (malla) y para el esquema de cajas.
// Para volver a la vista fija de antes: E.vista = { fija: true }.
const dot3 = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
function camara(a, e) {
  const A = (a * Math.PI) / 180, G = (e * Math.PI) / 180, ca = Math.cos(A), sa = Math.sin(A), ce = Math.cos(G), se = Math.sin(G);
  return { d: [ce * ca, ce * sa, se], r: [-sa, ca, 0], u: [-se * ca, -se * sa, ce] }; // d: hacia la cámara · r: derecha · u: arriba en pantalla
}
const CAM0 = [-45, 35.26]; // la isométrica del plano: frente, lado derecho y arriba
const CANDIDATAS = [[-45, 35.26], [-135, 35.26], [45, 35.26], [135, 35.26], [-45, -30], [-135, -30], [45, -30], [135, -30]];
// todas las piezas como caras planas con su normal hacia afuera
function piezasPoligonos(E) {
  if (E._poli) return E._poli;
  const out = [];
  E.pasos.forEach((p, i) => p.piezas.forEach((b, j) => {
    const caras = [];
    if (E.malla) {
      const tr = b[1].tri, { nor, bordes } = aristasDe(tr);
      for (let k = 0; k < tr.length / 9; k++) caras.push({ v: [0, 1, 2].map((m) => [tr[k * 9 + m * 3], tr[k * 9 + m * 3 + 1], tr[k * 9 + m * 3 + 2]]), n: nor[k], ed: bordes[k] });
    } else {
      const bb = b.slice(1), w = bb[3], d = bb[4], h = bb[5];
      const fo = bb[8], forma = fo && (Array.isArray(fo) ? fo : fo.p), plano = fo && !Array.isArray(fo) ? fo.plano : "wh";
      let polys;
      if (forma && forma.length > 2) {
        const F = plano === "dh" ? (u, v, k) => puntoPieza(bb, k * w, u, v) : plano === "wd" ? (u, v, k) => puntoPieza(bb, u, v, k * h) : (u, v, k) => puntoPieza(bb, u, k * d, v);
        const del = forma.map(([u, v]) => F(u, v, 0)), det = forma.map(([u, v]) => F(u, v, 1));
        polys = [del, det];
        for (let m = 0; m < forma.length; m++) { const k = (m + 1) % forma.length; polys.push([del[m], del[k], det[k], det[m]]); }
      } else {
        const Q = (x, y, z) => puntoPieza(bb, x * w, y * d, z * h);
        polys = [[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
          [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]].map((c) => c.map((q) => Q(...q)));
      }
      const cc = puntoPieza(bb, w / 2, d / 2, h / 2);
      polys.forEach((pp) => {
        let n = [0, 0, 0];
        for (let m = 0; m < pp.length; m++) { const a = pp[m], q = pp[(m + 1) % pp.length]; n = [n[0] + (a[1] - q[1]) * (a[2] + q[2]), n[1] + (a[2] - q[2]) * (a[0] + q[0]), n[2] + (a[0] - q[0]) * (a[1] + q[1])]; }
        const fc = [0, 1, 2].map((k) => pp.reduce((a, q) => a + q[k], 0) / pp.length);
        if (dot3(n, fc.map((v, k) => v - cc[k])) < 0) n = n.map((v) => -v);
        const lo = Math.hypot(...n) || 1;
        caras.push({ v: pp, n: n.map((v) => v / lo), ed: null });
      });
    }
    const env = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    caras.forEach((c) => c.v.forEach((q) => { for (let k = 0; k < 3; k++) { env[2 * k] = Math.min(env[2 * k], q[k]); env[2 * k + 1] = Math.max(env[2 * k + 1], q[k]); } }));
    out.push({ paso: i, j, env, caras });
  }));
  return (E._poli = out);
}
// orden de pintado de piezas (de atrás hacia adelante) para una cámara cualquiera
function ordenarPiezas(lista, d) {
  const e = 0.01, s = d.map((v) => (Math.abs(v) > 1e-3 ? Math.sign(v) : 0));
  const antes = (A, B) => (s[0] > 0 && A[1] <= B[0] + e) || (s[0] < 0 && A[0] >= B[1] - e) || (s[1] > 0 && A[3] <= B[2] + e) || (s[1] < 0 && A[2] >= B[3] - e) || (s[2] > 0 && A[5] <= B[4] + e) || (s[2] < 0 && A[4] >= B[5] - e);
  const prof = (A) => ((A[0] + A[1]) * d[0] + (A[2] + A[3]) * d[1] + (A[4] + A[5]) * d[2]) / 2;
  const quedan = lista.map((_, i) => i), orden = [];
  while (quedan.length) {
    let k = quedan.findIndex((i) => !quedan.some((j) => j !== i && antes(lista[j].env, lista[i].env) && !antes(lista[i].env, lista[j].env)));
    if (k < 0) k = quedan.reduce((m, i, q) => (prof(lista[i].env) < prof(lista[quedan[m]].env) ? q : m), 0);
    orden.push(lista[quedan[k]]); quedan.splice(k, 1);
  }
  return orden;
}
// qué parte de las piezas nuevas se alcanza a ver desde una cámara (0..1), con un dibujo en rejilla
function fraccionVisible(hechas, nuevas, cam) {
  const N = 110, pr = (q) => [dot3(q, cam.r), -dot3(q, cam.u)];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  hechas.forEach((p) => p.caras.forEach((c) => c.v.forEach((q) => { const [x, y] = pr(q); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); })));
  const k = (N - 1) / Math.max(x1 - x0, y1 - y0, 1e-6);
  const pinta = (rej, pts, val) => {
    const q = pts.map((p) => { const [x, y] = pr(p); return [(x - x0) * k, (y - y0) * k]; });
    const ya = Math.max(0, Math.ceil(Math.min(...q.map((p) => p[1])) - 0.5)), yb = Math.min(N - 1, Math.floor(Math.max(...q.map((p) => p[1])) - 0.5));
    for (let y = ya; y <= yb; y++) {
      const yc = y + 0.5, xs = [];
      for (let m = 0; m < q.length; m++) { const a = q[m], b = q[(m + 1) % q.length]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((u, v) => u - v);
      for (let m = 0; m + 1 < xs.length; m += 2) for (let x = Math.max(0, Math.ceil(xs[m] - 0.5)); x <= Math.min(N - 1, Math.floor(xs[m + 1] - 0.5)); x++) rej[y * N + x] = val;
    }
  };
  const visibles = (p) => p.caras.filter((c) => dot3(c.n, cam.d) > -1e-6);
  const todo = new Uint8Array(N * N), solas = new Uint8Array(N * N);
  ordenarPiezas(hechas, cam.d).forEach((p) => { const v = nuevas.includes(p) ? 2 : 1; visibles(p).forEach((c) => pinta(todo, c.v, v)); });
  nuevas.forEach((p) => visibles(p).forEach((c) => pinta(solas, c.v, 1)));
  let a = 0, b = 0;
  for (let i = 0; i < N * N; i++) { if (solas[i]) b++; if (todo[i] === 2) a++; }
  return b ? a / b : 1;
}
// encuadre: escala y centro (punto 3D que va al centro del dibujo) para que quepan las piezas dadas
function encuadre(piezas, cam, zoomMax = 1, foco = null) {
  const caja = (ps) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    ps.forEach((p) => p.caras.forEach((c) => c.v.forEach((q) => { const x = dot3(q, cam.r), y = dot3(q, cam.u); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); })));
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  const T = caja(piezas), sc0 = Math.min(880 / T.w, 720 / (T.h + 30));
  let sc = sc0, cx = T.cx, cy = T.cy;
  if (foco && foco.length && zoomMax > 1) {
    const F = caja(foco), fw = Math.max(F.w * 1.4, T.w * 0.45), fh = Math.max(F.h * 1.4, T.h * 0.45);
    sc = Math.max(sc0, Math.min(sc0 * zoomMax, 880 / fw, 720 / (fh + 30)));
    const b = Math.min(1, (sc / sc0 - 1) / 0.4);
    cx = T.cx + (F.cx - T.cx) * b; cy = T.cy + (F.cy - T.cy) * b;
  }
  return { sc, cx, cy };
}
function vistaPaso(E, i) {
  E._vistas = E._vistas || {};
  if (E._vistas[i]) return E._vistas[i];
  const todas = piezasPoligonos(E);
  let v;
  if (i < 0) { const cam = camara(...CAM0), f = encuadre(todas, cam); v = { a: CAM0[0], e: CAM0[1], ...f }; }
  else {
    const hechas = todas.filter((p) => p.paso <= i), nuevas = hechas.filter((p) => p.paso === i);
    let mejor = null;
    const vol = E.pasos[i] && E.pasos[i].voltear, ejeV = vol ? ejeVolteo(E).ax : null;
    const enObjeto = (a, e) => (!vol ? camara(a, e) : camara(ejeV === "x" ? -a : 180 - a, -e)); // mueble de cabeza = verlo desde abajo
    CANDIDATAS.filter(([, e]) => !vol || e > 0).forEach(([a, e], ci) => {
      const f = fraccionVisible(hechas, nuevas, enObjeto(a, e)), pt = f - (e < 0 ? 0.12 : 0) - (ci ? 0.05 : 0);
      if (!mejor || pt > mejor.pt) mejor = { a, e, pt };
    });
    // de la vista anterior, gira por el camino corto
    const prev = vistaPaso(E, i - 1);
    let a = mejor.a; while (a - prev.a > 180) a -= 360; while (a - prev.a < -180) a += 360;
    v = { a, e: mejor.e, ...encuadre(hechas, camara(a, mejor.e), E.mesa && mejor.e < 0 ? 1.25 : 2.3, nuevas) };
  }
  return (E._vistas[i] = v);
}
function vistaVuelta(E) {
  if (E._vuelta) return E._vuelta;
  const todas = piezasPoligonos(E);
  const env = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
  todas.forEach((p) => p.env.forEach((v, k) => (env[k] = k % 2 ? Math.max(env[k], v) : Math.min(env[k], v))));
  const c = [(env[0] + env[1]) / 2, (env[2] + env[3]) / 2, (env[4] + env[5]) / 2];
  let sc = 1e9;
  for (let a = 0; a < 360; a += 15) {
    const cam = camara(a, CAM0[1]); let hw = 0, hh = 0;
    todas.forEach((p) => p.caras.forEach((f) => f.v.forEach((q) => { const d = q.map((v, k) => v - c[k]); hw = Math.max(hw, Math.abs(dot3(d, cam.r))); hh = Math.max(hh, Math.abs(dot3(d, cam.u))); })));
    sc = Math.min(sc, 880 / (2 * hw), 720 / (2 * hh + 30));
  }
  return (E._vuelta = { c, sc });
}
// mesa de trabajo de madera bajo el casco (16/12/2026, usuario: «con el Portugal haz que se vea que está trabajando en una mesa de trabajo de madera»).
// Se activa con E.mesa. La cubierta (4 cm) queda justo debajo del mueble (z = 0), 15 cm más grande por lado; 4 patas de 7 × 7.
// No entra en la elección de cámara ni en el encuadre (solo las piezas). Vista desde abajo: se dibuja delante y transparente.
function dibujaMesa(E, cam, P3) {
  const env = [1e9, -1e9, 1e9, -1e9];
  piezasPoligonos(E).forEach((p) => { env[0] = Math.min(env[0], p.env[0]); env[1] = Math.max(env[1], p.env[1]); env[2] = Math.min(env[2], p.env[2]); env[3] = Math.max(env[3], p.env[3]); });
  const M = 15, G = 4, AL = 70, PA = 7, x0 = env[0] - M, x1 = env[1] + M, y0 = env[2] - M, y1 = env[3] + M, z0 = Math.min(0, ...piezasPoligonos(E).map((p) => p.env[4]));
  const caja = (a, b, c, d, e, f, tono) => ({ a: [a, c, e], b: [b, d, f], tono });
  const cajas = [[x0 + 5, y0 + 5], [x1 - 5 - PA, y0 + 5], [x0 + 5, y1 - 5 - PA], [x1 - 5 - PA, y1 - 5 - PA]].map(([x, y]) => caja(x, x + PA, y, y + PA, z0 - G - AL, z0 - G, "#6b5a44"));
  cajas.push(caja(x0 + 5 + PA, x1 - 5 - PA, y0 + 8, y0 + 10, z0 - G - 14, z0 - G - 4, "#5e4e3a"), caja(x0 + 5 + PA, x1 - 5 - PA, y1 - 10, y1 - 8, z0 - G - 14, z0 - G - 4, "#5e4e3a")); // faldones
  // entrepaño abajo con retazos de madera, como la mesa del taller (video del 16/12/2026)
  const zE = z0 - G - AL + 14;
  cajas.push(caja(x0 + 5, x1 - 5, y0 + 5, y1 - 5, zE, zE + 2.5, "#7a6850"));
  [[0.12, 0.3, 0.55], [0.2, 0.55, 0.4], [0.6, 0.25, 0.3], [0.66, 0.6, 0.25]].forEach(([fx, fy, fl], i) => { const xa = x0 + 12 + (x1 - x0 - 24) * fx, ya = y0 + 12 + (y1 - y0 - 24) * fy; cajas.push(caja(xa, Math.min(x1 - 8, xa + (x1 - x0) * fl), ya, ya + 6, zE + 2.5 + (i % 2) * 2, zE + 4.5 + (i % 2) * 2, "#d9a05b")); });
  const cub = caja(x0, x1, y0, y1, z0 - G, z0, "#ece2c8");
  const prof = (k) => dot3([(k.a[0] + k.b[0]) / 2, (k.a[1] + k.b[1]) / 2, (k.a[2] + k.b[2]) / 2], cam.d);
  const ptos = (q) => q.map((p) => P3(...p).map((n) => n.toFixed(1)).join(",")).join(" ");
  const pinta = (k) => {
    const [a, b] = [k.a, k.b], V = (i, j, l) => [i ? b[0] : a[0], j ? b[1] : a[1], l ? b[2] : a[2]];
    const caras = [[[0, -1, 0], [V(0, 0, 0), V(1, 0, 0), V(1, 0, 1), V(0, 0, 1)]], [[0, 1, 0], [V(0, 1, 0), V(0, 1, 1), V(1, 1, 1), V(1, 1, 0)]],
      [[-1, 0, 0], [V(0, 0, 0), V(0, 0, 1), V(0, 1, 1), V(0, 1, 0)]], [[1, 0, 0], [V(1, 0, 0), V(1, 1, 0), V(1, 1, 1), V(1, 0, 1)]],
      [[0, 0, 1], [V(0, 0, 1), V(1, 0, 1), V(1, 1, 1), V(0, 1, 1)]], [[0, 0, -1], [V(0, 0, 0), V(0, 1, 0), V(1, 1, 0), V(1, 0, 0)]]];
    return caras.filter(([n]) => dot3(n, cam.d) > 0.001).map(([n, q]) => {
      const tono = n[2] > 0.5 ? k.tono : mezclaC(k.tono, "#5a4a2a", n[2] < -0.5 ? 0.3 : 0.18);
      let s = `<polygon points="${ptos(q)}" fill="${tono}" stroke="#8c7a55" stroke-width="2" stroke-linejoin="round"/>`;
      if (k === cub && n[2] > 0.5) { // manchas de pintura roja, como la cubierta de la mesa del taller (video del 16/12/2026)
        [[0.22, 0.7, 9], [0.7, 0.35, 12], [0.85, 0.8, 7]].forEach(([fx, fy, r]) => { const mx = x0 + (x1 - x0) * fx, my = y0 + (y1 - y0) * fy, pts = []; for (let m = 0; m < 10; m++) { const ang = (m / 10) * 2 * Math.PI, rr = r * (0.7 + 0.3 * Math.sin(m * 2.3 + fx * 9)); pts.push(P3(mx + Math.cos(ang) * rr * 1.6, my + Math.sin(ang) * rr, z0 + 0.06)); } s += `<polygon points="${pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}" fill="#d9707f" opacity="0.35"/>`; });
      }
      if (k === cub && n[2] > 0.5) { // vetas de la madera a lo largo de la cubierta
        const ys = 9, paso = (y1 - y0) / (ys + 1);
        for (let i = 1; i <= ys; i++) {
          const y = y0 + paso * i, ond = (i % 3) * 1.6 - 1.6, pts = [];
          for (let m = 0; m <= 12; m++) { const x = x0 + ((x1 - x0) * m) / 12; pts.push(P3(x, y + Math.sin(m * 0.9 + i) * 1.4 + ond, z0 + 0.05)); }
          s += `<polyline points="${pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="#cdbb93" stroke-width="2" opacity="0.6"/>`;
        }
      }
      return s;
    }).join("");
  };
  return [...cajas, cub].sort((p, q) => prof(p) - prof(q)).map(pinta).join("");
}
// piso del taller bajo la mesa y el operador (16/12/2026): sin piso, con la cámara alta el operador parecía parado encima de la mesa
function pisoTaller(E, P3) {
  const env = [1e9, -1e9, 1e9, -1e9];
  piezasPoligonos(E).forEach((p) => { env[0] = Math.min(env[0], p.env[0]); env[1] = Math.max(env[1], p.env[1]); env[2] = Math.min(env[2], p.env[2]); env[3] = Math.max(env[3], p.env[3]); });
  const z0 = Math.min(0, ...piezasPoligonos(E).map((p) => p.env[4])) - 4 - 70, M = 75;
  const q = [[env[0] - M, env[2] - M], [env[1] + M, env[2] - M], [env[1] + M, env[3] + M], [env[0] - M, env[3] + M]].map(([x, y]) => P3(x, y, z0).map((n) => n.toFixed(1)).join(",")).join(" ");
  return `<polygon points="${q}" fill="#e7e2d8" stroke="#d3ccbd" stroke-width="2"/>`;
}
// operador con su EPP engrapando en tiempo real (16/12/2026, usuario: «haz que un operador esté engrapando en tiempo real, con su equipo EPP»).
// Va parado en el piso detrás de la mesa (lado contrario a la cámara), frente a las piezas del paso; se dibuja antes de la mesa
// (la mesa y el mueble le tapan las piernas) y su brazo con la clavadora se dibuja encima, llegando al punto que engrapa.
// EPP: casco, lentes de seguridad, orejeras, cubrebocas, chaleco reflejante, guantes y botas de seguridad.
function operarioPos(E, cam, nuevasEnv, latFija = null) {
  const env = [1e9, -1e9, 1e9, -1e9];
  piezasPoligonos(E).forEach((p) => { env[0] = Math.min(env[0], p.env[0]); env[1] = Math.max(env[1], p.env[1]); env[2] = Math.min(env[2], p.env[2]); env[3] = Math.max(env[3], p.env[3]); });
  const z0 = Math.min(0, ...piezasPoligonos(E).map((p) => p.env[4]));
  const hx = (env[1] - env[0]) / 2 + 15, hy = (env[3] - env[2]) / 2 + 15, cx = (env[0] + env[1]) / 2, cy = (env[2] + env[3]) / 2;
  // camina por el lado de la mesa que queda atrás (de preferencia el largo), frente a la grapa del momento
  const L = Math.hypot(cam.d[0], cam.d[1]) || 1, dh = [cam.d[0] / L, cam.d[1] / L];
  const porX = Math.abs(dh[1]) * hx >= Math.abs(dh[0]) * hy; // true: camina a lo largo de x, atrás en y
  const ref = nuevasEnv.length ? nuevasEnv.reduce((s, en) => s + (porX ? (en[0] + en[1]) / 2 : (en[2] + en[3]) / 2), 0) / nuevasEnv.length : porX ? cx : cy;
  const lado = porX ? hx - 20 : hy - 20, c0 = porX ? cx : cy;
  let w = latFija != null ? c0 + latFija * lado : Math.max(c0 - lado, Math.min(c0 + lado, ref));
  if (porX) return [w, cy - Math.sign(dh[1] || 1) * (hy + 30), z0 - 4 - 70];
  return [cx - Math.sign(dh[0] || 1) * (hx + 30), w, z0 - 4 - 70];
}
function operarioCuerpo(fx, fy, s, incl = [0, 0], lado = 1) {
  // en cm, origen en los pies, y hacia arriba negativa; s = px por cm. Medidas de una persona de 1.75 m (17/12/2026: proporciones reales).
  // incl: cuánto se inclina el torso (px en pantalla) hacia lo que clava; lado: 1 = clava con la mano derecha (en pantalla), -1 = con la izquierda
  const X = (v) => (fx + v * s).toFixed(1), Y = (v) => (fy + v * s).toFixed(1), W = (v) => (v * s).toFixed(1);
  const R = (x, y, w, h, fill, rx = 2) => `<rect x="${X(x)}" y="${Y(y)}" width="${W(w)}" height="${W(h)}" rx="${W(rx)}" fill="${fill}" stroke="#1f2937" stroke-width="${Math.max(1.5, s * 0.6).toFixed(1)}"/>`;
  const libre = lado > 0 ? -27 : 19; // el brazo que no clava cuelga del otro lado
  return `<g>` +
    R(-15, -12, 13, 12, "#2b2b2b", 3) + R(2, -12, 13, 12, "#2b2b2b", 3) + R(-15, -5, 13, 5, "#f5b800", 2) + R(2, -5, 13, 5, "#f5b800", 2) + // botas con casquillo
    R(-15, -92, 13, 82, "#2b3a55") + R(2, -92, 13, 82, "#2b3a55") + // pantalón
    `<g transform="translate(${X(0)} ${Y(-90)}) matrix(1 0 ${(-incl[0] / (54 * s)).toFixed(4)} 1 0 0) translate(${-(+X(0))} ${-(+Y(-90))})">` + // torso y cabeza: se doblan desde la cintura hacia la unión
    R(-21, -150, 42, 62, "#3b6ea5", 6) + // camisa
    R(-19, -148, 38, 56, "#ff7a1a", 5) + R(-19, -118, 38, 4, "#e5e7eb", 1) + R(-19, -104, 38, 4, "#e5e7eb", 1) + R(-2, -148, 4, 56, "#c85a0c", 1) + // chaleco reflejante
    R(libre, -146, 8, 44, "#3b6ea5", 4) + `<circle cx="${X(libre + 4)}" cy="${Y(-98)}" r="${W(5)}" fill="#9ca3af" stroke="#1f2937" stroke-width="${Math.max(1.5, s * 0.6).toFixed(1)}"/>` + // brazo izquierdo con guante anticorte gris (como en el video del taller)
    R(-4, -157, 8, 8, "#d9a77c", 2) + // cuello
    `<ellipse cx="${X(0)}" cy="${Y(-166)}" rx="${W(10)}" ry="${W(12)}" fill="#d9a77c" stroke="#1f2937" stroke-width="${Math.max(1.5, s * 0.6).toFixed(1)}"/>` + // cabeza
    R(-8, -163, 16, 7, "#ffffff", 3) + // cubrebocas
    R(-10, -171, 20, 5, "#9fd3ff", 2) + // lentes de seguridad
    R(-14, -172, 5, 11, "#d62828", 2) + R(9, -172, 5, 11, "#d62828", 2) + // orejeras
    `<path d="M${X(-13)} ${Y(-175)} Q${X(-13)} ${Y(-190)} ${X(0)} ${Y(-190)} Q${X(13)} ${Y(-190)} ${X(13)} ${Y(-175)} Z" fill="#f5b800" stroke="#1f2937" stroke-width="${Math.max(1.5, s * 0.6).toFixed(1)}"/>` +
    R(-16, -177, 32, 3, "#e0a800", 1.5) + // casco con ala
    `</g></g>`;
}
// ---------- el operador gira el mueble sobre la mesa y clava en cada unión (17/12/2026, usuario: «lo que hace en realidad es girar el mueble… la engrapación debe verse real y justo donde va») ----------
const RANURA = 0.5; // s por grapa: primero gira el mueble (si hace falta) y luego clava
// punto de la unión: donde la pieza toca a otra ya puesta (centro de la cara de contacto)
function puntoUnion(E, pz) {
  const A = pz.env, tol = 0.6; let mejor = null, mA = -1;
  for (const B of piezasPoligonos(E)) {
    if (B === pz || B.paso > pz.paso) continue;
    let ok = true, area = 1; const p = [];
    for (let k = 0; k < 3; k++) { const lo = Math.max(A[2 * k], B.env[2 * k]), hi = Math.min(A[2 * k + 1], B.env[2 * k + 1]); if (hi < lo - tol) { ok = false; break; } area *= Math.max(hi - lo, 0.3); p.push((lo + hi) / 2); }
    if (ok && area > mA) { mA = area; mejor = p; }
  }
  return mejor || [(A[0] + A[1]) / 2, (A[2] + A[3]) / 2, A[5]];
}
function centroMueble(E) {
  if (E._cm) return E._cm;
  const env = [1e9, -1e9, 1e9, -1e9];
  piezasPoligonos(E).forEach((p) => { env[0] = Math.min(env[0], p.env[0]); env[1] = Math.max(env[1], p.env[1]); env[2] = Math.min(env[2], p.env[2]); env[3] = Math.max(env[3], p.env[3]); });
  const ax = env[1] - env[0], ay = env[3] - env[2];
  return (E._cm = { c: [(env[0] + env[1]) / 2, (env[2] + env[3]) / 2], giros: Math.max(ax, ay) / Math.min(ax, ay) <= 1.3 ? [0, 90, 180, 270] : [0, 180] }); // si es largo solo se voltea de punta a punta (no cabe atravesado)
}
// volteo (17/12/2026, usuario: «en las bases se le da vuelta para poner los elementos de abajo»): en un paso con «voltear», el mueble se voltea de cabeza
// sobre la mesa (180° sobre su eje largo, levantándolo para que no atraviese la mesa) y las piezas de ese paso caen desde arriba ya con el mueble volteado.
function ejeVolteo(E) {
  if (E._eje) return E._eje;
  const env = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
  piezasPoligonos(E).forEach((p) => p.env.forEach((v, k) => (env[k] = k % 2 ? Math.max(env[k], v) : Math.min(env[k], v))));
  const ax = env[1] - env[0] >= env[3] - env[2] ? "x" : "y";
  return (E._eje = { ax, c: [(env[0] + env[1]) / 2, (env[2] + env[3]) / 2, (env[4] + env[5]) / 2], h: (ax === "x" ? env[3] - env[2] : env[1] - env[0]) / 2 });
}
function volteo(p, phi, V, vec = false) {
  if (!phi) return p;
  const r = (phi * Math.PI) / 180, co = Math.cos(r), si = Math.sin(r), c = vec ? [0, 0, 0] : V.c, sube = vec ? 0 : Math.abs(si) * V.h;
  if (V.ax === "x") { const y = p[1] - c[1], z = p[2] - c[2]; return [p[0], c[1] + y * co - z * si, c[2] + y * si + z * co + sube]; }
  const x = p[0] - c[0], z = p[2] - c[2]; return [c[0] + x * co + z * si, p[1], c[2] - x * si + z * co + sube];
}
const voltPaso = (E, i) => (i >= 0 && i < E.pasos.length && E.pasos[i].voltear ? 180 : 0);
const rotZ = (p, th, c) => { const r = (th * Math.PI) / 180, co = Math.cos(r), si = Math.sin(r), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * si, c[1] + x * si + y * co, p[2]]; };
function planClavado(E, i) {
  E._plan = E._plan || {};
  if (E._plan[i]) return E._plan[i];
  if (i < 0) return { inicio: 0, fin: 0, grapas: [] };
  const ant = planClavado(E, i - 1), v = vistaPaso(E, i), camP = camara(v.a, v.e), { c, giros } = centroMueble(E);
  const ref = operarioPos(E, camP, []), L = Math.hypot(camP.d[0], camP.d[1]) || 1;
  const env = [1e9, -1e9, 1e9, -1e9]; piezasPoligonos(E).forEach((p) => { env[0] = Math.min(env[0], p.env[0]); env[1] = Math.max(env[1], p.env[1]); env[2] = Math.min(env[2], p.env[2]); env[3] = Math.max(env[3], p.env[3]); });
  const porX = Math.abs(camP.d[1] / L) * ((env[1] - env[0]) / 2 + 15) >= Math.abs(camP.d[0] / L) * ((env[3] - env[2]) / 2 + 15);
  const lejos = (q) => (porX ? Math.abs(q[1] - ref[1]) : Math.abs(q[0] - ref[0])); // qué tan lejos queda la unión del lado del operador
  let th = ant.fin; const grapas = [];
  piezasPoligonos(E).filter((p) => p.paso === i).forEach((pz) => {
    const p = puntoUnion(E, pz), pf = volteo(p, voltPaso(E, i), ejeVolteo(E)); // la unión como queda con el mueble volteado (si el paso lo voltea)
    let mejor = th, dm = lejos(rotZ(pf, th, c));
    for (const g of giros) { const d = lejos(rotZ(pf, g, c)); if (d < dm - 8) { dm = d; mejor = g; } } // solo gira si la unión queda bastante más cerca
    th = mejor; grapas.push({ p, pf, th });
  });
  return (E._plan[i] = { inicio: ant.fin, fin: th, grapas, camP });
}
const angCorto = (a, b, k) => { let d = ((b - a) % 360 + 540) % 360 - 180; return a + d * k; };
function vista3Dgira(E, hasta, t, color) {
  const suave = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  // vista del momento: de la del paso anterior a la de este paso (en 1 s); en «Así queda», una vuelta completa
  let a, e, sc, c, cam;
  const centro = (v, cm) => [0, 1, 2].map((k) => cm.r[k] * v.cx + cm.u[k] * v.cy); // punto 3D que cae en el centro del encuadre
  const final = hasta >= E.pasos.length;
  if (!final) {
    const v0 = vistaPaso(E, hasta - 1), v1 = vistaPaso(E, hasta), k = suave(t / 1.0);
    a = v0.a + (v1.a - v0.a) * k; e = v0.e + (v1.e - v0.e) * k; sc = v0.sc + (v1.sc - v0.sc) * k;
    const c0 = centro(v0, camara(v0.a, v0.e)), c1 = centro(v1, camara(v1.a, v1.e));
    c = c0.map((v, i) => v + (c1[i] - v) * k);
  } else {
    // «Así queda» (16/12/2026): ya no da la vuelta sola; pasa a la vista completa y se queda ahí para moverla a mano
    const v0 = vistaPaso(E, E.pasos.length - 1), V = vistaVuelta(E), k = suave(t / 0.8);
    let a0 = v0.a; while (a0 < -45 - 180) a0 += 360; while (a0 > -45 + 180) a0 -= 360;
    a = a0 + (-45 - a0) * k; e = v0.e + (CAM0[1] - v0.e) * k; sc = v0.sc + (V.sc - v0.sc) * k;
    const c0 = centro(v0, camara(v0.a, v0.e));
    c = c0.map((v, i) => v + (V.c[i] - v) * k);
  }
  // lo que la persona movió a mano (arrastrar, rueda, pellizcar); se borra al cambiar de paso o con ↻
  const U = VISTA_MANO;
  if (!E._id) E._id = ++__idEns;
  if (U.clave !== E._id + ":" + hasta || t < U.t - 0.05) Object.assign(U, { da: 0, de: 0, z: 1, px: 0, py: 0, clave: E._id + ":" + hasta });
  U.t = t; window.__en3D = true;
  a += U.da; e = Math.max(-88, Math.min(88, e + U.de)); sc *= U.z;
  cam = camara(a, e);
  if (E.mesa && e >= 0) {
    // con operador: el encuadre abarca la mesa, el mueble y al operador completo (casco incluido); el zoom a mano se respeta
    const pzs = piezasPoligonos(E), env = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    pzs.forEach((p) => p.env.forEach((v, k) => (env[k] = k % 2 ? Math.max(env[k], v) : Math.min(env[k], v))));
    const camOp = !final ? planClavado(E, hasta).camP : cam;
    const pie = operarioPos(E, camOp, pzs.filter((p) => p.paso === hasta).map((p) => p.env)), pts = [];
    for (const x of [env[0] - 15, env[1] + 15]) for (const y of [env[2] - 15, env[3] + 15]) for (const z of [pie[2], env[5]]) pts.push([x, y, z]);
    if (!final) for (const lf of [-1, 1]) { const q = operarioPos(E, camOp, [], lf); pts.push([q[0], q[1], q[2] + 192], [q[0], q[1], q[2] + 150]); } // el operador camina a lo largo de la mesa
    const xs = pts.map((q) => dot3(q, cam.r)), ys = pts.map((q) => dot3(q, cam.u));
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    sc = Math.min(960 / (x1 - x0), 900 / (y1 - y0)) * U.z;
    c = [0, 1, 2].map((k) => cam.r[k] * (x0 + x1) / 2 + cam.u[k] * (y0 + y1) / 2);
  }
  const P3 =(x, y, z) => { const q = [x - c[0], y - c[1], z - c[2]]; return [540 + U.px + dot3(q, cam.r) * sc, 840 + U.py - dot3(q, cam.u) * sc]; };
  // con mesa y operador, el mueble gira sobre la mesa para que la unión que se clava quede del lado del operador
  const conMesa = !!E.mesa && e >= 0, cm = centroMueble(E).c;
  let th = 0;
  if (conMesa && !final) {
    const pl = planClavado(E, hasta), n = pl.grapas.length, t0g = 0.8 + n * 0.35, kr = Math.floor((t - t0g) / RANURA);
    if (!n || t <= t0g) th = pl.inicio; else if (kr >= n) th = pl.fin; else th = angCorto(kr ? pl.grapas[kr - 1].th : pl.inicio, pl.grapas[kr].th, suave(((t - t0g) - kr * RANURA) / 0.2));
  } else if (conMesa) th = angCorto(planClavado(E, E.pasos.length - 1).fin, 0, suave(t / 0.8));
  const V = ejeVolteo(E), phi = !final ? voltPaso(E, hasta - 1) + (voltPaso(E, hasta) - voltPaso(E, hasta - 1)) * suave(t / 0.5) : voltPaso(E, E.pasos.length - 1) * (1 - suave(t / 0.8));
  const R3 = (p) => (th ? rotZ(p, th, cm) : p), rt = (-th * Math.PI) / 180;
  const dR = th ? [cam.d[0] * Math.cos(rt) - cam.d[1] * Math.sin(rt), cam.d[0] * Math.sin(rt) + cam.d[1] * Math.cos(rt), cam.d[2]] : cam.d;
  const dM = volteo(dR, -phi, V, true), arriba = volteo([0, 0, 1], -phi, V, true); // la cámara y «arriba», vistas desde el mueble girado y volteado
  const P3m = (x, y, z) => P3(...R3(volteo([x, y, z], phi, V)));
  const luz = [0.35, -0.55, 0.76];
  const lista = [];
  piezasPoligonos(E).forEach((pz) => {
    if (pz.paso > hasta) return;
    const nuevo = pz.paso === hasta, pr = nuevo ? P(t, 0.5 + pz.j * 0.35, 1.1 + pz.j * 0.35) : 1, dz = (1 - pr) * 25;
    const fill = E.mesa ? (nuevo ? "#d9a05b" : "#a8743f") : nuevo ? "#f2c879" : "#ece3cf", borde = nuevo ? color : E.mesa ? "#5e3b17" : E.malla ? "#8f866f" : "#a09784";
    const caras = pz.caras.filter((f) => dot3(f.n, dM) > (E.malla ? -1e-6 : 0.001)).map((f) => {
      const v = f.v.map((q) => [q[0] + arriba[0] * dz, q[1] + arriba[1] * dz, q[2] + arriba[2] * dz]); // las piezas nuevas caen desde arriba (también con el mueble volteado)
      const tono = E.malla ? mezclaC(fill, "#5b4614", 0.34 * (1 - Math.abs(dot3(f.n, luz)))) : f.n[2] > 0.6 ? fill : mezclaC(fill, "#5b4614", f.n[2] > 0 ? 0.18 : 0.3);
      return { v, f, tono, prof: v.reduce((s, q) => s + dot3(q, dM), 0) / v.length };
    }).sort((p, q) => p.prof - q.prof);
    lista.push({ env: [pz.env[0], pz.env[1], pz.env[2], pz.env[3], pz.env[4] + arriba[2] * dz, pz.env[5] + arriba[2] * dz], caras, op: nuevo ? pr : 1, borde, pz, nuevo, dz });
  });
  const ptos = (q) => q.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
  let s = ordenarPiezas(lista, dM).map((p) => `<g opacity="${p.op.toFixed(3)}">` + p.caras.map(({ v, f, tono }) => {
    const q = v.map((w) => P3m(...w));
    if (!E.malla) return `<polygon points="${ptos(q)}" fill="${tono}" stroke="${p.borde}" stroke-width="2.5" stroke-linejoin="round"/>`;
    const lineas = f.ed.map((k) => { const A = q[k], B = q[(k + 1) % 3]; return `M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}`; }).join("");
    return `<polygon points="${ptos(q)}" fill="${tono}" stroke="${tono}" stroke-width="0.8" stroke-linejoin="round"/>${lineas ? `<path d="${lineas}" stroke="${p.borde}" stroke-width="2" fill="none" stroke-linecap="round"/>` : ""}`;
  }).join("") + "</g>").join("");
  // clavadora: golpes en las piezas nuevas, uno tras otro (por el lado que se ve)
  const nuevas = lista.filter((p) => p.nuevo), t0 = 0.8 + nuevas.length * 0.35;
  if (E.mesa) {
    const m = dibujaMesa(E, cam, P3);
    if (e < 0) { /* desde abajo (mueble volteado): sin mesa ni operador, para que se vean las piezas de abajo */ }
    else if (final) {
      // «Así queda» sin operador (17/12/2026, mejora 2 de las salas): que no tape el casco terminado
      return `<svg x="0" y="340" width="1080" height="970" viewBox="0 340 1080 970" overflow="hidden">${pisoTaller(E, P3)}${m}${s}</svg>` +
        T(540, 1330, "geometría del ensamble de SolidWorks", { s: 26, w: 700, c: C.gris }) + (window.__mano3D ? T(540, 1384, "☝ Arrastra para girar · rueda o pellizca para acercar · ↻ vista inicial", { s: 26, w: 800, c: C.navy }) : "");
    }
    else {
      // operador detrás de la mesa (17/12/2026): se queda de su lado y GIRA EL MUEBLE para tener enfrente la unión; la clavadora pega justo en la unión.
      // Medidas reales: persona de 1.75 m, brazo 31 + 29 cm, clavadora de 30 cm; si no alcanza, se inclina (hasta 40 cm), no se le estira el brazo.
      const pl = !final ? planClavado(E, hasta) : null, camOp = pl ? pl.camP : cam, n = pl ? pl.grapas.length : 0, kr = n && t > t0 ? Math.floor((t - t0) / RANURA) : -1, k = Math.min(n - 1, kr);
      const posDe = (g) => { const q = rotZ(g.pf, g.th, cm); return operarioPos(E, camOp, [[q[0], q[0], q[1], q[1]]]); };
      let pie3 = n ? posDe(pl.grapas[0]) : operarioPos(E, camOp, []);
      if (k >= 0) { const A = posDe(pl.grapas[kr >= n ? k : Math.max(0, k - 1)]), B = posDe(pl.grapas[k]), w = kr >= n ? 1 : suave(((t - t0) - kr * RANURA) / 0.2); pie3 = A.map((v, i) => v + (B[i] - v) * w); }
      const [fx, fy] = P3(...pie3), so = sc * Math.cos((e * Math.PI) / 180), kk = (so * 30) / 204; // la clavadora del dibujo mide 204 unidades = 30 cm
      let mano, tr, f = 0, golpe = "", lado = 1, espejo = false;
      if (k >= 0) {
        const g = pl.grapas[k], fase = kr >= n ? 1 : ((t - t0) - kr * RANURA) / RANURA;
        const [px, py] = P3(...rotZ(g.pf, th, cm));
        lado = px >= fx ? 1 : -1; espejo = lado > 0; // la mano que queda del lado de la unión; el mango hacia el operador
        const baja = fase < 0.4 ? 1 : fase < 0.55 ? 1 - (fase - 0.4) / 0.15 : fase < 0.75 ? 0 : (fase - 0.75) / 0.25; // se acerca, pega y vuelve a subir
        f = fase >= 0.55 && fase < 1 ? (fase - 0.55) / 0.45 : 0;
        const N = [px, py - baja * 10 * so]; // punta de la clavadora
        tr = espejo ? [N[0] + 37 * kk, N[1] - 74 * kk] : [N[0] - 37 * kk, N[1] - 74 * kk];
        mano = espejo ? [tr[0] + 107 * kk, tr[1] + 40 * kk] : [tr[0] - 107 * kk, tr[1] + 40 * kk];
        const acerca = suave((fase - 0.25) / 0.15); // antes de 0.25 el mueble está girando: la clavadora junto al cuerpo
        if (acerca < 1) { const m0 = [fx + lado * 26 * so, fy - 100 * so], t0b = espejo ? [m0[0] - 107 * kk, m0[1] - 40 * kk] : [m0[0] + 107 * kk, m0[1] - 40 * kk]; mano = m0.map((v, i) => v + (mano[i] - v) * acerca); tr = t0b.map((v, i) => v + (tr[i] - v) * acerca); }
        if (f > 0) golpe = `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${((3 + 9 * f) * so).toFixed(1)}" fill="${C.rojo}" opacity="${(0.6 * (1 - f)).toFixed(2)}"/>`;
      } else { mano = [fx + 26 * so, fy - 100 * so]; tr = [mano[0] + 107 * kk, mano[1] - 40 * kk]; } // espera con la clavadora en la mano
      // brazo con medidas reales (cinemática de 2 tramos); si no alcanza, el torso se inclina hacia la unión
      const L1 = 31 * so, L2 = 29 * so, Lmax = 0.97 * (L1 + L2);
      let S = [fx + lado * 20 * so, fy - 144 * so], incl = [0, 0];
      let dx = mano[0] - S[0], dy = mano[1] - S[1], d = Math.hypot(dx, dy) || 1;
      if (d > Lmax) { const ex = Math.min(d - Lmax, 40 * so); incl = [(dx / d) * ex, 0]; S = [S[0] + incl[0], S[1]]; dx = mano[0] - S[0]; dy = mano[1] - S[1]; d = Math.hypot(dx, dy) || 1; }
      let codo;
      if (d >= L1 + L2) codo = [S[0] + (dx / d) * L1, S[1] + (dy / d) * L1];
      else { const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); let nx = -dy / d, ny = dx / d; if (ny < 0) { nx = -nx; ny = -ny; } codo = [S[0] + (dx / d) * a + nx * h, S[1] + (dy / d) * a + ny * h]; }
      const linea = (c, w) => `<polyline points="${[S, codo, mano].map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      const brazo = linea("#1f2937", 9 * so + 3) + linea("#3b6ea5", 9 * so) + `<circle cx="${mano[0].toFixed(1)}" cy="${mano[1].toFixed(1)}" r="${(5.5 * so).toFixed(1)}" fill="#9ca3af" stroke="#1f2937" stroke-width="2"/>`;
      return `<svg x="0" y="340" width="1080" height="970" viewBox="0 340 1080 970" overflow="hidden">${pisoTaller(E, P3)}${operarioCuerpo(fx, fy, so, incl, lado)}${m}${s}${golpe}${clavadora(tr[0], tr[1], kk, f, 1, espejo)}${brazo}</svg>` +
        T(540, 1330, "geometría del ensamble de SolidWorks · operador con su EPP", { s: 26, w: 700, c: C.gris }) + (window.__mano3D ? T(540, 1384, "☝ Arrastra para girar · rueda o pellizca para acercar · ↻ vista inicial", { s: 26, w: 800, c: C.navy }) : "");
    }
  }
  if (nuevas.length && t > t0) {
    const k = Math.min(nuevas.length - 1, Math.floor((t - t0) / 0.45)), en = nuevas[k].env, f = ((t - t0) % 0.45) / 0.45;
    const [px, py] = P3((en[0] + en[1]) / 2, (en[2] + en[3]) / 2, e >= 0 ? en[5] : en[4]);
    s += `<circle cx="${px}" cy="${py}" r="${10 + 30 * f}" fill="${C.rojo}" opacity="${0.55 * (1 - f)}"/>` + clavadora(px + 60, py - 120, 0.55, f);
  }
  const nota = e < 0 ? "vista desde abajo · " : "";
  const ayuda = window.__mano3D ? T(540, 1384, "☝ Arrastra para girar · rueda o pellizca para acercar · ↻ vista inicial", { s: 26, w: 800, c: C.navy }) : "";
  return `<svg x="0" y="340" width="1080" height="970" viewBox="0 340 1080 970" overflow="hidden">${s}</svg>` +
    T(540, 1330, nota + (E.malla ? "geometría del ensamble de SolidWorks" : "esquema según el dibujo del plano · medidas exactas en el plano"), { s: 26, w: 700, c: C.gris }) + ayuda;
}

// ---------- mover el 3D a mano (16/12/2026, pedido del usuario: «hacerlo movible y con zoom») ----------
// Arrastrar (ratón o un dedo): gira, también para ver por debajo. Rueda o pellizcar: acerca/aleja donde está el puntero.
// Clic derecho, Shift + arrastrar o dos dedos: desplaza. Un toque sin arrastrar sigue cambiando de paso como antes. ↻ vuelve a la vista inicial.
const VISTA_MANO = { da: 0, de: 0, z: 1, px: 0, py: 0, clave: null, t: 0 };
let __idEns = 0;
function activarMano3D() {
  const el = document.getElementById("video");
  if (!el || !document.body.classList.contains("panel") || !window.renderAt) return;
  window.__mano3D = true;
  el.style.touchAction = "none";
  const pinta0 = window.renderAt;
  let tUlt = 0, pend = 0;
  window.renderAt = (t) => { tUlt = t; window.__en3D = false; pinta0(t); };
  const repinta = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; window.renderAt(tUlt); }); };
  const aSvg = (cx, cy) => { const r = el.getBoundingClientRect(), k = 1080 / r.width; return [(cx - r.left) * k, (cy - r.top) * k, k]; };
  const enZona = (cx, cy) => { const [, y] = aSvg(cx, cy); return window.__en3D && y > 340 && y < 1310; };
  const zoomEn = (f, mx, my) => {
    const U = VISTA_MANO, z = Math.max(0.5, Math.min(8, U.z * f)); f = z / U.z;
    U.px = mx + (540 + U.px - mx) * f - 540; U.py = my + (840 + U.py - my) * f - 840; U.z = z;
  };
  const dedos = new Map();
  let movio = false, quitarClic = false, ant = null;
  const estado = () => {
    const p = [...dedos.values()];
    if (p.length === 1) return { x: p[0].x, y: p[0].y, d: 0 };
    return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) };
  };
  el.addEventListener("pointerdown", (ev) => {
    if (!enZona(ev.clientX, ev.clientY)) return;
    dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, mover: ev.button === 2 || ev.shiftKey });
    el.setPointerCapture(ev.pointerId);
    if (dedos.size === 1) movio = false;
    ant = estado();
  });
  el.addEventListener("pointermove", (ev) => {
    const d = dedos.get(ev.pointerId); if (!d) return;
    d.x = ev.clientX; d.y = ev.clientY;
    const s = estado(), U = VISTA_MANO, [, , k] = aSvg(0, 0), dx = s.x - ant.x, dy = s.y - ant.y;
    if (!movio && Math.hypot(dx, dy) < 6 && !(s.d && ant.d && Math.abs(s.d - ant.d) > 6)) return;
    movio = true;
    if (dedos.size >= 2) {
      if (ant.d) { const [mx, my] = aSvg(s.x, s.y); zoomEn(s.d / ant.d, mx, my); }
      U.px += dx * k; U.py += dy * k;
    } else if (d.mover) { U.px += dx * k; U.py += dy * k; }
    else { U.da -= dx * 0.45; U.de = Math.max(-150, Math.min(150, U.de + dy * 0.35)); }
    ant = s; repinta();
  });
  const suelta = (ev) => {
    if (!dedos.delete(ev.pointerId)) return;
    if (movio) quitarClic = true;
    ant = dedos.size ? estado() : null;
  };
  el.addEventListener("pointerup", suelta);
  el.addEventListener("pointercancel", suelta);
  // tras arrastrar, el «clic» no debe cambiar de paso
  document.addEventListener("click", (ev) => { if (quitarClic && el.contains(ev.target)) { ev.stopPropagation(); ev.preventDefault(); } quitarClic = false; }, true);
  el.addEventListener("contextmenu", (ev) => { if (enZona(ev.clientX, ev.clientY)) ev.preventDefault(); });
  el.addEventListener("wheel", (ev) => {
    if (!enZona(ev.clientX, ev.clientY)) return;
    ev.preventDefault();
    const [mx, my] = aSvg(ev.clientX, ev.clientY);
    zoomEn(Math.exp(-ev.deltaY * 0.0015), mx, my); repinta();
  }, { passive: false });
}
document.addEventListener("DOMContentLoaded", activarMano3D);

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
    escenas.push({ d: 3 + g.length * 1, tit: "Las piezas" + (np > 1 ? ` (${i / 6 + 1} de ${np})` : ""), txt: D.sinPlano ? "Del <b>ensamble de SolidWorks</b> (no hay plano): número, medida (cm) y cuántas. Junta las del mueble antes de empezar." : "Del <b>plano de carpintería</b>: número, medida (cm) y cuántas. Junta las del mueble antes de empezar.",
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
      const txtC = `${ps.txt ? ps.txt + " " : ""}<b>${ps.piezas.length} piezas</b>, en color en el dibujo. Únelas con la <b>clavadora</b>.`;
      // si ni así cabe en el recuadro (unas 4 renglones, 17/12/2026): solo cuántas piezas
      const txt = largo(txtL) <= 118 ? txtL : largo(txtM) <= 118 ? txtM : largo(txtC) <= 140 ? txtC : `${ps.txt ? ps.txt + " " : ""}<b>${ps.piezas.length} piezas</b>.`;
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
    // con ensamble en 3D solo salen las piezas que el ensamble NO trae (las demás ya se arman en su paso) (16/12/2026)
    const ps = D.ensamble ? porEt(e).filter((p) => !enEns.has(p[0])) : porEt(e); if (!ps.length || !pendiente(e)) return;
    const k = Math.min(9, 800 / Math.max(...ps.map((p) => p[2])));
    const pags = paginas(ps, k, 400, 1250);
    pags.forEach((pg, ip) => {
      escenas.push({ d: 4 + pg.length * 0.9, tit: ETAPAS[e].tit + (pags.length > 1 ? ` (${ip + 1}/${pags.length})` : "") + " · por confirmar",
        txt: D.ensamble ? `Estas piezas están en el plano pero <b>no en el ensamble de SolidWorks</b>: confirma con carpintería <b>dónde y cuándo</b> van.` : `Estas piezas están en el plano, pero <b>en qué momento se arman: por confirmar</b> con carpintería.`,
        dib: (t) => {
          let s = "";
          pg.forEach(({ p, y }, j) => (s += tira(p, 150, y, k, P(t, 0.3 + j * 0.8, 0.8 + j * 0.8), e)));
          return s + aviso(1290, "en qué momento se arman", "POR CONFIRMAR", P(t, 1, 1.5));
        } });
    });
  });

  // 6. ojo
  // con la geometría real de SolidWorks el orden ya sale del ensamble y del video del taller: la nota de «etapa por su nombre» ya no aplica (17/12/2026, mejora 3)
  const real = !!(D.ensamble && D.ensamble.malla);
  const notas = real ? [] : ["La etapa de cada pieza (base, postes, respaldo, soportes) sale de su nombre en el plano: confírmala con carpintería."];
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
  // un paso partido en 2 («(1 de 2)», «(2 de 2)») sale una sola vez en la lista (17/12/2026)
  const items = D.ensamble ? [...new Set(D.ensamble.pasos.map((ps) => ps.tit.replace(/ \(\d de \d\)$/, "")))].map((x) => [x, true]) : ORDEN.filter((e) => porEt(e).length).map((e) => [tit(e), true]);
  EXTRAS.forEach((e) => { if (porEt(e).length && pendiente(e)) items.push([ETAPAS[e].tit + ": cuándo", false]); });
  if (!real) items.push(["Etapa de cada pieza: confirmar", false]);
  escenas.push({ d: 7, tit: "Lo que sigue", txt: "Revisa que el casco quede como el dibujo del plano y pásalo al siguiente proceso.", dib: (t) => listaSigue(t, items.slice(0, 7)) });

  window.__DUR = escenas.map((e) => e.d);
  return { sala: "CASCO", titulo: D.mueble, sub: `ARMADO DE CASCO · ${(D.subTit || D.titulo.replace(/^Converticama /, "")).toUpperCase()} ${D.id}`, escenas };
}
