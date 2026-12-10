// Paneles de capacitación de ESPUMA, armados desde los datos del plano de corte (tendidos_trabajo/espuma_datos.mjs).
// Se carga después de motor.js y comun_paneles.js. Cada HTML define D (los datos de la sala) y llama arrancar(panelEspuma(D)).
// Confirmado por el usuario (09/12/2026): reglas grandes de madera como guía, cuchillo grande (como machete), pegamento (spray o brocha);
// la espuma NO se raya; el cuchillo corre pegado a la regla de arriba abajo; el delcron solo lo lleva la Portugal 501.
// Lo que el plano marca como pendiente (pend) o que viene del plano anterior de SolidWorks (plano) sale como POR CONFIRMAR.
const ESP = "#f3e1a0", ESP_B = "#a8842c", ESP2 = "#f8edc8", PEG = "#38bdf8", TAC = "#f6c9c9", TAC_B = "#b04040";
const KX = 0.42, KY = 0.30;

// ---------- herramientas ----------
function regla(x, y, w, h, op = 1) {
  let s = `<g opacity="${op}">${R(x, y, w, h, C.madera, { st: "#7a5a2e", sw: 3, rx: 4 })}`;
  const vert = h > w, n = Math.floor((vert ? h : w) / 22);
  for (let i = 1; i < n; i++) {
    const k = i * 22, lar = i % 5 === 0 ? 0.55 : 0.3;
    s += vert ? L(x, y + k, x + w * lar, y + k, { c: "#7a5a2e", w: 2 }) : L(x + k, y, x + k, y + h * lar, { c: "#7a5a2e", w: 2 });
  }
  return s + "</g>";
}
function cuchillo(x, y, op = 1) {
  return `<g transform="translate(${x} ${y})" opacity="${op}">
    <path d="M -9 -230 L 9 -230 L 12 -20 Q 6 0 0 6 Q -6 0 -12 -20 Z" fill="#d8dde5" stroke="#4a5568" stroke-width="3"/>
    <line x1="0" y1="-222" x2="0" y2="-30" stroke="#fff" stroke-width="3" opacity=".8"/>
    <rect x="-18" y="-244" width="36" height="16" rx="4" fill="#4a5568"/>
    <rect x="-14" y="-340" width="28" height="98" rx="12" fill="#3b2a1a" stroke="#1f150c" stroke-width="3"/></g>`;
}
function spray(x, y, op = 1, rocio = 0) {
  let s = `<g transform="translate(${x} ${y})" opacity="${op}">${R(-34, -10, 68, 130, "#e5e7eb", { rx: 12, st: C.navy, sw: 3 })}${R(-16, -34, 32, 26, "#9ca3af", { rx: 6, st: C.navy, sw: 3 })}${R(-30, 30, 60, 40, PEG, { sw: 0 })}${T(0, 58, "PEG", { s: 20, w: 900, c: "#fff" })}`;
  for (let i = 0; i < 10 * rocio; i++) s += `<circle cx="${30 + (i % 4) * 16}" cy="${-30 + ((i * 7) % 5) * 8}" r="4" fill="${PEG}" opacity=".7"/>`;
  return s + "</g>";
}
function brocha(x, y, op = 1) {
  return `<g transform="translate(${x} ${y}) rotate(-30)" opacity="${op}">${R(-12, -120, 24, 90, "#8b5a2b", { rx: 8, st: "#4a2f14", sw: 3 })}${R(-26, -34, 52, 20, "#9ca3af", { st: C.navy, sw: 3 })}${R(-24, -14, 48, 44, "#f1d28a", { st: "#a8842c", sw: 3, rx: 3 })}</g>`;
}
// texto largo en el área del dibujo
const parrafo = (x, y, w, h, html, op = 1, tam = 38, color = C.tinta) =>
  `<foreignObject x="${x}" y="${y}" width="${w}" height="${h}" opacity="${op}"><div xmlns="http://www.w3.org/1999/xhtml" style="font:600 ${tam}px/1.3 'Segoe UI',Arial,sans-serif;color:${color}">${html}</div></foreignObject>`;

// ---------- piezas ----------
const fmtN = (v) => (Number.isInteger(v) ? String(v) : String(v).replace(".", "."));
function medidaTxt(p) {
  if (p.forma && p.forma.tipo === "trap") return `${p.forma.top} / ${fmtN(p.w)} × ${fmtN(p.h)}`;
  return `${p.wl || fmtN(p.w)} × ${p.hl || fmtN(p.h)}`;
}
const cantTxt = (p) => (p.q == null ? "cant. ?" : "×" + p.q);
const grosorTxt = (p) => (p.f === "carton" ? "cartón" : p.t == null ? "grosor ?" : p.t + " cm");
const CARTON = "#dcc6a2";
// forma de la pieza vista desde arriba, a escala k (px por cm)
function formaPieza(p, x, y, k, f = ESP) {
  if (p.f === "carton") f = CARTON;
  const w = p.w * k, h = p.h * k, fo = p.forma, st = `fill="${f}" stroke="${ESP_B}" stroke-width="4" stroke-linejoin="round"`;
  if (fo && fo.tipo === "trap") { const tw = fo.top * k; return `<polygon points="${x},${y} ${x + tw},${y} ${x + w},${y + h} ${x},${y + h}" ${st}/>`; }
  if (fo && fo.tipo === "tri") return `<polygon points="${x},${y + h} ${x + w},${y + h} ${x + w},${y}" ${st}/>`;
  if (fo && fo.tipo === "notch") {
    const nw = fo.nw * k, nh = fo.nh * k;
    return `<polygon points="${x + nw},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h} ${x},${y + nh} ${x + nw},${y + nh}" ${st}/>` +
      `<path d="M${x} ${y + nh} H${x + nw} V${y}" stroke="${C.rojo}" stroke-width="4" stroke-dasharray="10 7" fill="none"/>` +
      T(x + nw / 2, y + nh / 2 + 10, `recorte ${fo.nw} × ${fo.nh}`, { s: 24, w: 900, c: C.rojo, halo: 6 });
  }
  return R(x, y, w, h, f, { st: ESP_B, sw: 4, rx: 3 });
}
// acomodo en renglones a escala común; regresa páginas [{items:[{p,x,y}]}]
function acomodo(pzs, k, x0 = 110, y0 = 400, ancho = 860, yMax = 1440) {
  const pags = [];
  let pag = { items: [] }, x = x0, y = y0, alto = 0;
  for (const p of pzs) {
    const pw = p.w * k, ph = p.h * k, slot = Math.max(pw, 250);
    if (x > x0 && x + slot > x0 + ancho) { x = x0; y += alto + 30; alto = 0; }
    if (pag.items.length && y + ph + 120 > yMax) { pags.push(pag); pag = { items: [] }; x = x0; y = y0; alto = 0; }
    pag.items.push({ p, x, y });
    x += slot + 40; alto = Math.max(alto, ph + 110);
  }
  if (pag.items.length) pags.push(pag);
  return pags;
}
function piezaConRotulo(p, x, y, k, op, f) {
  const ph = p.h * k;
  let s = `<g opacity="${op}">${formaPieza(p, x, y, k, f)}`;
  s += T(x, y + ph + 38, p.n, { s: 28, w: 900, a: "start", c: C.navy });
  s += T(x, y + ph + 74, `${medidaTxt(p)} · ${cantTxt(p)}`, { s: 28, w: 800, a: "start", c: p.q == null ? AMB : C.rojo });
  if (p.plano) s += `${R(x + Math.max(p.w * k, 250) - 150, y + 6, 146, 34, "#fff8e1", { rx: 17, st: "#c58a00", sw: 2, d: "6 4" })}${T(x + Math.max(p.w * k, 250) - 77, y + 30, "plano anterior", { s: 20, w: 800, c: AMB })}`;
  return s + "</g>";
}

// ---------- esquema en oblicuo (como el del plano) ----------
function caja(sx, sy, sc, o, fill, stroke, op = 1) {
  const Pp = (x, y, z) => [sx + (o.x + x + (o.y + y) * KX) * sc, sy - (o.z + z + (o.y + y) * KY) * sc];
  const pt = (a) => a.map((q) => q.map((n) => n.toFixed(1)).join(",")).join(" ");
  const { w, d, h } = o;
  const st = `stroke="${stroke}" stroke-width="4" stroke-linejoin="round" opacity="${op}"`;
  return `<polygon points="${pt([Pp(0, 0, 0), Pp(w, 0, 0), Pp(w, 0, h), Pp(0, 0, h)])}" fill="${mezclaColor(fill, stroke, 0.18)}" ${st}/>` +
    `<polygon points="${pt([Pp(w, 0, 0), Pp(w, d, 0), Pp(w, d, h), Pp(w, 0, h)])}" fill="${mezclaColor(fill, stroke, 0.32)}" ${st}/>` +
    `<polygon points="${pt([Pp(0, 0, h), Pp(w, 0, h), Pp(w, d, h), Pp(0, d, h)])}" fill="${fill}" ${st}/>`;
}
function mezclaColor(a, b, p) {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = h(a), B = h(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * p).toString(16).padStart(2, "0")).join("");
}
// esquema de losa con pestañas (paredes / contorno), tacones, cuña y velcro; t = tiempo de la escena
function esquemaLosa(a, t) {
  const paredes = [];
  if (a.contorno) ["atras", "izq", "der", "frente"].forEach((l) => paredes.push({ lado: l, alto: a.contorno.alto, esp: a.contorno.esp || 2 }));
  (a.paredes || []).forEach((p) => paredes.push({ esp: 2, ...p }));
  const tacH = a.tacones ? 9 : 0;
  const altoMax = a.t + tacH + Math.max(0, ...paredes.map((p) => p.alto), a.cuna ? a.cuna.a : 0);
  const xExt = a.w + a.d * KX, yExt = altoMax + a.d * KY;
  const sc = Math.min(820 / xExt, 700 / yExt, 9);
  const sx = 540 - (xExt * sc) / 2, sy = 1180;
  const z0 = tacH + a.t;
  let s = "";
  if (a.tacones) a.tacones.forEach((l) => (s += caja(sx, sy, sc, { x: l === "izq" ? 0 : a.w - 9, y: (a.d - 19) / 2, z: 0, w: 9, d: 19, h: tacH }, TAC, TAC_B)));
  s += caja(sx, sy, sc, { x: 0, y: 0, z: tacH, w: a.w, d: a.d, h: a.t }, ESP, ESP_B);
  const Pp = (x, y, z) => [sx + (x + y * KX) * sc, sy - (z + y * KY) * sc];
  const pt = (arr) => arr.map((q) => q.map((n) => n.toFixed(1)).join(",")).join(" ");
  // pegamento: franja azul donde va cada pestaña, se va pintando
  const pg = P(t, 1, 3.2);
  const franja = (p) => {
    const e = p.esp;
    const o = p.lado === "atras" ? [0, a.d - e, a.w, e] : p.lado === "frente" ? [0, 0, a.w, e] : p.lado === "izq" ? [0, 0, e, a.d] : [a.w - e, 0, e, a.d];
    const largoX = o[2] > o[3];
    const [x, y, w, d] = largoX ? [o[0], o[1], o[2] * pg, o[3]] : [o[0], o[1], o[2], o[3] * pg];
    return `<polygon points="${pt([Pp(x, y, z0), Pp(x + w, y, z0), Pp(x + w, y + d, z0), Pp(x, y + d, z0)])}" fill="${PEG}" opacity=".85"/>`;
  };
  paredes.forEach((p) => (s += franja(p)));
  if (a.cuna) s += franja({ lado: "atras", esp: a.cuna.a });
  if (paredes.length || a.cuna) {
    const ini = Pp(a.w * pg, a.d, z0);
    s += spray(ini[0] - 10, ini[1] - 220, P(t, 0.6, 1) * (1 - P(t, 3.4, 3.8)), pg > 0 && pg < 1 ? 1 : 0);
  }
  // pestañas que bajan a su lugar
  const pp = P(t, 4, 6), baja = (1 - pp) * 40;
  const orden = { atras: 0, izq: 1, der: 1, frente: 2 };
  [...paredes].sort((u, v) => orden[u.lado] - orden[v.lado]).forEach((p) => {
    const e = p.esp;
    const o = p.lado === "atras" ? { x: 0, y: a.d - e, w: a.w, d: e } : p.lado === "frente" ? { x: 0, y: 0, w: a.w, d: e } : p.lado === "izq" ? { x: 0, y: 0, w: e, d: a.d } : { x: a.w - e, y: 0, w: e, d: a.d };
    s += caja(sx, sy, sc, { ...o, z: z0 + baja, h: p.alto }, ESP2, ESP_B, P(t, 3.8, 4.2) * (p.lado === "frente" ? 0.8 : 1));
  });
  if (a.cuna) {
    const c = a.cuna.a, yb = a.d - c, zz = z0 + baja;
    const slope = [Pp(0, yb, zz), Pp(a.w, yb, zz), Pp(a.w, a.d, zz + c), Pp(0, a.d, zz + c)];
    const end = [Pp(a.w, yb, zz), Pp(a.w, a.d, zz), Pp(a.w, a.d, zz + c)];
    s += `<g opacity="${P(t, 3.8, 4.2)}"><polygon points="${pt(end)}" fill="${mezclaColor(ESP2, ESP_B, 0.3)}" stroke="${ESP_B}" stroke-width="4"/><polygon points="${pt(slope)}" fill="${ESP2}" stroke="${ESP_B}" stroke-width="4"/></g>`;
  }
  if (a.velcro) {
    const m = Math.min(a.w, a.d) * 0.06, pv = P(t, 1, 5);
    const esq = [[m, m], [a.w - m, m], [a.w - m, a.d - m], [m, a.d - m], [m, m]];
    for (let i = 0; i < 4; i++) {
      const q = clamp(pv * 4 - i);
      const A = Pp(esq[i][0], esq[i][1], z0), B = Pp(esq[i + 1][0], esq[i + 1][1], z0);
      s += Lp(A[0], A[1], B[0], B[1], q, { c: C.rojo, w: 9, d: "16 10", cap: "butt" });
    }
    s += T(540, 1300, "velcro", { s: 34, w: 900, c: C.rojo, op: P(t, 4.5, 5) });
  }
  // rótulos de medida de cada pestaña
  const visto = {};
  paredes.forEach((p) => {
    const lado = p.lado === "atras" || p.lado === "frente" ? a.w : a.d;
    const key = `pestaña ${p.alto} · lado de ${fmtN(lado)}`;
    if (visto[key]) return; visto[key] = 1;
    const nR = Object.keys(visto).length - 1;
    s += T(540, 440 + nR * 48, `pestaña ${p.alto} · lado de ${fmtN(lado)}`, { s: 30, w: 900, c: C.rojo, halo: 8, op: P(t, 6.4, 7) });
  });
  return s;
}
// piezas en pila (Pijamero): la más larga abajo, alineadas por la izquierda; grosor exagerado para que se vea
function esquemaPila(a, t) {
  const cs = [...a.capas].sort((u, v) => v - u), gr = 7, wmax = cs[0];
  const xExt = wmax + a.d * KX, yExt = gr * cs.length + a.d * KY;
  const sc = Math.min(720 / xExt, 500 / yExt, 8), sx = 160, sy = 1150;
  let s = "";
  cs.forEach((w, i) => {
    const p = P(t, 0.4 + i * 1.3, 1.4 + i * 1.3), baja = (1 - p) * 30;
    s += caja(sx, sy, sc, { x: 0, y: 0, z: i * gr + baja, w, d: a.d, h: gr }, i % 2 ? ESP2 : ESP, ESP_B, P(t, 0.3 + i * 1.3, 0.6 + i * 1.3));
    const yy = sy - (i * gr + gr / 2 + a.d * KY) * sc;
    s += T(sx + (w + a.d * KX) * sc + 24, yy + 10, String(w), { s: 40, w: 900, a: "start", c: C.rojo, op: P(t, 1.2 + i * 1.3, 1.6 + i * 1.3) });
  });
  s += L(sx - 20, sy + 20, sx - 20, sy - (gr * cs.length + a.d * KY) * sc - 20, { c: C.navy, w: 5, d: "14 8" });
  return s + T(sx - 30, sy + 70, "alineadas por este lado", { s: 28, w: 800, a: "start", c: C.navy, op: P(t, 5, 5.5) });
}
// vista de arriba de los asientos con tacón (Manchester)
function esquemaTacones(a, t) {
  const gap = 30, k = Math.min((860 - gap * (a.n - 1)) / (a.n * a.w), 3.4);
  const sw = a.w * k, sd = a.d * k, x0 = 540 - (a.n * sw + gap * (a.n - 1)) / 2, y0 = 640;
  let s = "";
  a.lados.forEach((l, i) => {
    const x = x0 + i * (sw + gap), op = P(t, 0.4 + i * 0.5, 0.9 + i * 0.5);
    s += `<g opacity="${op}">${R(x, y0, sw, sd, ESP, { st: ESP_B, sw: 4 })}`;
    if (l !== "sin") { const tw = 9 * k, th = 19 * k; s += R(l === "izq" ? x : x + sw - tw, y0 + (sd - th) / 2, tw, th, TAC, { st: TAC_B, sw: 3 }); }
    s += T(x + sw / 2, y0 + sd + 44, l === "der" ? "tacón der." : l === "izq" ? "tacón izq." : "sin tacón", { s: 26, w: 900, c: l === "sin" ? C.gris : TAC_B }) + "</g>";
  });
  return s + T(540, y0 - 40, "vista desde arriba", { s: 30, w: 700, c: C.gris }) + T(540, y0 + sd + 130, "tacón 19 × 9", { s: 34, w: 900, c: TAC_B, op: P(t, 3.5, 4) });
}

// ---------- el panel ----------
function panelEspuma(D) {
  const pzs = D.piezas, tipos = pzs.length;
  const sinCant = pzs.some((p) => p.q == null);
  const total = pzs.reduce((a, p) => a + (p.q || 0), 0);
  const pend = (D.notas || []).filter((n) => n.pend), info = (D.notas || []).filter((n) => !n.pend);
  const hayPlano = pzs.some((p) => p.plano);
  const escenas = [];
  const nombreCorto = D.titulo.replace(/^Sala /, "");
  const art = D.art || "la", esSala = D.grupo !== "Recámaras";
  const sinCodigo = D.id === "—", prod = sinCodigo ? "Sin código de producto (por confirmar)." : `Producto <b>${D.id}</b>.`;
  const tams = D.porTamano ? pzs.filter((p) => p.f === "cabecera").length : 0;
  const hayCarton = pzs.some((p) => p.f === "carton");

  // 1. la sala en números (las cabeceras: una pieza del tamaño que se pida)
  escenas.push({ d: 6, tit: `Así es ${art} ${nombreCorto}`,
    txt: D.porTamano ? `${prod} Se corta <b>una cabecera del tamaño que se pida</b>: hay <b>${tams} tamaños</b>${hayCarton ? ", cada uno con su <b>cartón</b>" : ""}.`
      : total ? `${prod} De espuma se cortan <b>${total} piezas</b>${sinCant ? " (más las de cantidad por confirmar)" : ""} de <b>${tipos} tipos</b>.` : `${prod} De espuma se cortan <b>${tipos} tipos</b> de pieza; <b>cuántas: por confirmar</b>.`,
    dib: (t) => {
      const kk = Math.min(860 / Math.max(...pzs.map((p) => p.w)), 2.2);
      const n1 = D.porTamano ? "1" : total ? String(total) : "?", l1 = D.porTamano ? "pieza por pedido" : !total ? "cantidad por confirmar" : sinCant ? "piezas + por confirmar" : "piezas";
      const n2 = D.porTamano ? String(tams) : String(tipos), l2 = D.porTamano ? "tamaños" : "tipos de pieza";
      let s = `<g opacity="${P(t, 0.2, 0.8)}">${R(110, 400, 400, 230, C.navy, { rx: 30, sw: 0 })}${T(310, 520, n1, { s: 110, w: 900, c: C.amarillo })}${T(310, 590, l1, { s: 30, w: 800, c: "#fff" })}</g>`;
      s += `<g opacity="${P(t, 0.8, 1.4)}">${R(570, 400, 400, 230, "#fff", { rx: 30, st: C.navy, sw: 4 })}${T(770, 520, n2, { s: 110, w: 900, c: C.navy })}${T(770, 590, l2, { s: 30, w: 800, c: C.navy })}</g>`;
      let x = 110, y = 700, alto = 0;
      pzs.forEach((p, i) => {
        const w = p.w * kk, h = p.h * kk;
        if (x + w > 970) { x = 110; y += alto + 24; alto = 0; }
        if (y + h < 1440) s += `<g opacity="${P(t, 1.6 + i * 0.25, 2 + i * 0.25)}">${formaPieza(p, x, y, kk, p.tn && p.tn >= 4 ? ESP : ESP2)}</g>`;
        x += w + 24; alto = Math.max(alto, h);
      });
      return s;
    } });

  // 2. herramientas
  escenas.push({ d: 8, tit: "Lo que necesitas", txt: "<b>Regla grande de madera</b>, <b>cuchillo grande</b> (como machete) y <b>pegamento</b> (spray o brocha).",
    dib: (t) => {
      let s = `<g opacity="${P(t, 0.3, 0.9)}">${R(90, 380, 900, 270, "#fff", { rx: 24, st: "#d6dce6", sw: 3 })}${regla(140, 470, 520, 70)}${T(820, 520, "REGLA DE MADERA", { s: 30, w: 900, c: C.navy })}${T(820, 560, "grande", { s: 28, w: 700, c: C.gris })}</g>`;
      s += `<g opacity="${P(t, 1.5, 2.1)}">${R(90, 680, 900, 360, "#fff", { rx: 24, st: "#d6dce6", sw: 3 })}<g transform="rotate(-90 420 860)">${cuchillo(420, 1060)}</g>${T(820, 850, "CUCHILLO", { s: 30, w: 900, c: C.navy })}${T(820, 890, "grande, como machete", { s: 28, w: 700, c: C.gris })}</g>`;
      s += `<g opacity="${P(t, 2.7, 3.3)}">${R(90, 1070, 900, 330, "#fff", { rx: 24, st: "#d6dce6", sw: 3 })}${spray(260, 1170)}${brocha(460, 1290)}${T(780, 1220, "PEGAMENTO", { s: 30, w: 900, c: C.navy })}${T(780, 1260, "spray o brocha", { s: 28, w: 700, c: C.gris })}</g>`;
      return s;
    } });

  // 3. lista de piezas (5 por escena)
  for (let i = 0; i < pzs.length; i += 5) {
    const grupo = pzs.slice(i, i + 5), parte = pzs.length > 5 ? ` (${i / 5 + 1} de ${Math.ceil(pzs.length / 5)})` : "";
    escenas.push({ d: 4 + grupo.length * 1.2, tit: "Las piezas" + parte, txt: "Del <b>plano de corte de espuma</b>: medida, grosor y cuántas." + (hayPlano && i === 0 ? " Las marcadas <b>«plano anterior»</b> están por confirmar." : ""),
      dib: (t) => {
        let s = "", y = 370;
        grupo.forEach((p, j) => {
          const kk = Math.min(330 / p.w, 150 / p.h, 2.6), op = P(t, 0.4 + j * 1.1, 1 + j * 1.1), h = p.h * kk;
          s += `<g opacity="${op}">${formaPieza(p, 90, y + Math.max(0, (150 - h) / 2), kk, p.tn && p.tn >= 4 ? ESP : ESP2)}${T(460, y + 46, p.n, { s: 30, w: 900, a: "start", c: C.navy })}${T(460, y + 86, `${medidaTxt(p)} · ${grosorTxt(p)}`, { s: 28, w: 800, a: "start", c: p.t == null ? AMB : C.rojo })}${T(990, y + 66, cantTxt(p), { s: p.q == null ? 30 : 44, w: 900, a: "end", c: p.q == null ? AMB : C.navy })}${p.plano ? T(460, y + 122, "plano anterior · por confirmar", { s: 24, w: 800, a: "start", c: AMB }) : ""}</g>`;
          y += 210;
        });
        return s;
      } });
  }

  // 4. medir y 5. cortar (con la primera pieza como ejemplo)
  const ej = pzs.find((p) => p.t) || pzs[0], LAM = { x: 150, y: 470, w: 780, h: 820 };
  const kL = Math.min(5.4, (LAM.w - 120) / ej.w), xc = LAM.x + ej.w * kL;
  escenas.push({ d: 9, paso: "PASO 1", tit: "Medir y poner la regla", txt: "<b>No se raya la espuma.</b> Se mide con la regla de madera y se <b>deja puesta en la medida</b>: ella es la guía del corte.",
    dib: (t) => {
      const pr = P(t, 3, 4.4);
      let s = `<g opacity="${P(t, 0, 0.6)}">${R(LAM.x, LAM.y, LAM.w, LAM.h, ESP, { st: ESP_B, sw: 4, rx: 6 })}${T(540, LAM.y + LAM.h + 56, ej.t ? `LÁMINA DE ${ej.t} cm` : "LÁMINA DE ESPUMA", { s: 32, w: 900, c: ESP_B })}</g>`;
      s += cotaH(LAM.x, mezcla(LAM.x, xc, P(t, 0.8, 2.4)), LAM.y - 30, ej.wl || fmtN(ej.w), P(t, 0.8, 1.2));
      s += regla(mezcla(1000, xc - 60, pr), LAM.y - 10, 60, LAM.h + 20, P(t, 2.8, 3.2));
      return s + T(540, 1430, "sin raya: la regla marca el corte", { s: 34, w: 900, c: C.navy, op: P(t, 5, 5.6) });
    } });
  escenas.push({ d: 10, paso: "PASO 2", tit: "Cortar pegado a la regla", txt: "Sostén la regla firme. El <b>cuchillo corre pegado a la regla, de arriba abajo</b>.",
    dib: (t) => {
      const pc = P(t, 1, 6), sep = P(t, 6.6, 7.6) * 40;
      let s = `<g transform="translate(${-sep} 0)">${R(LAM.x, LAM.y, xc - LAM.x, LAM.h, ESP, { st: ESP_B, sw: 4, rx: 6 })}</g><g transform="translate(${sep} 0)">${R(xc, LAM.y, LAM.x + LAM.w - xc, LAM.h, ESP, { st: ESP_B, sw: 4, rx: 6 })}</g>`;
      s += L(xc, LAM.y, xc, mezcla(LAM.y, LAM.y + LAM.h, pc), { c: "#5b4614", w: 5 });
      s += `<g transform="translate(${-sep} 0)">${regla(xc - 60, LAM.y - 10, 60, LAM.h + 20)}</g>`;
      s += cuchillo(xc + 14, mezcla(LAM.y + 40, LAM.y + LAM.h, pc), P(t, 0.3, 0.8) * (1 - P(t, 6.4, 6.9)));
      const fx = Math.min(xc + 90, 960);
      s += `<g opacity="${P(t, 0.6, 1)}"><path d="M ${fx} ${LAM.y + 200} l 0 300" stroke="${C.rojo}" stroke-width="8" fill="none"/><path d="M ${fx - 20} ${LAM.y + 480} l 20 34 l 20 -34 z" fill="${C.rojo}"/></g>`;
      return s + T(LAM.x + (xc - LAM.x) / 2 - sep, LAM.y + LAM.h / 2, ej.wl || fmtN(ej.w), { s: 40, w: 900, c: C.rojo, op: P(t, 7.2, 7.8), halo: 8 });
    } });

  // 6. cortar por grosor
  const grosores = [];
  pzs.forEach((p) => { const g = p.f === "carton" ? "carton" : p.t == null ? "?" : p.t; let G = grosores.find((x) => x.g === g); if (!G) grosores.push((G = { g, tn: g === "carton" ? -2 : p.tn ?? -1, pzs: [] })); G.pzs.push(p); });
  grosores.sort((a, b) => b.tn - a.tn);
  let nPaso = 3;
  grosores.forEach((G) => {
    const k = Math.min(D.porTamano ? 2.2 : 6, 860 / Math.max(...G.pzs.map((p) => Math.max(p.w, 40))), 330 / Math.max(...G.pzs.map((p) => p.h)));
    const pags = acomodo(G.pzs, k);
    pags.forEach((pg, ip) => {
      const lista = pg.items.map(({ p }) => `${p.q == null ? "" : p.q + " "}${p.n.toLowerCase()} ${medidaTxt(p)}`).join(", ");
      const sin = G.g === "?", carton = G.g === "carton";
      escenas.push({ d: 4 + pg.items.length * 1.1, paso: "PASO " + nPaso++, tit: carton ? "Cortar el cartón" : sin ? "Cortar · grosor por confirmar" : `Cortar las de ${G.g} cm` + (pags.length > 1 ? ` (${ip + 1}/${pags.length})` : ""),
        txt: carton ? "El <b>cartón</b> de la cabecera, del tamaño que se pida. <b>Con qué se corta: por confirmar.</b>"
          : D.porTamano ? `De la lámina de <b>${G.g} cm</b>: <b>solo la del tamaño que se pida</b> (${pg.items.length} ${pg.items.length === 1 ? "tamaño" : "tamaños"} en el dibujo).`
          : sin ?(lista.length > 70 ? `El plano <b>no dice el grosor</b> de estas <b>${pg.items.length} piezas</b>. Pregunta antes de cortar.` : `El plano <b>no dice el grosor</b> de: ${lista}. Pregunta antes de cortar.`) : (lista.length > 95 ? `De la lámina de <b>${G.g} cm</b>: las <b>${pg.items.length} piezas</b> del dibujo, con su medida y cuántas.` : `De la lámina de <b>${G.g} cm</b>: ${lista}.`),
        dib: (t) => {
          let s = "";
          pg.items.forEach(({ p, x, y }, j) => (s += piezaConRotulo(p, x, y, k, P(t, 0.4 + j * 0.9, 0.9 + j * 0.9), (p.tn || 0) >= 4 ? ESP : ESP2)));
          if (sin) s += aviso(1300, "grosor de estas piezas", "POR CONFIRMAR", P(t, 1, 1.5));
          if (carton) s += aviso(1300, "con qué se corta el cartón", "POR CONFIRMAR", P(t, 1, 1.5));
          return s;
        } });
    });
  });

  // 7. armado (pestañas, tacones, cuña, velcro)
  const quien = (a) => { if (/^[^:]{2,22}:/.test(a.texto)) return " · " + a.texto.split(":")[0]; const m = a.texto.match(/^Pegar pestaña (love|taburete|silla|sofá|chaise) /i); return m ? " · " + m[1][0].toUpperCase() + m[1].slice(1) : ""; };
  (D.armado || []).forEach((a) => {
    if (a.tipo === "pila") {
      const cs = [...a.capas].sort((u, v) => v - u);
      escenas.push({ d: 9, paso: "PASO " + nPaso++, tit: "Cortar en pila",
        txt: `Las ${cs.length} piezas se acomodan <b>en pila</b>: <b>${cs[0]} abajo</b>, <b>${cs[1]} en medio</b> y <b>${cs[2]} arriba</b>, alineadas por el mismo lado.`,
        dib: (t) => esquemaPila(a, t) + T(540, 1400, "como en la foto del taller · sin escala", { s: 26, w: 700, c: C.gris, op: P(t, 6, 6.5) }) });
      return;
    }
    const tit = (a.velcro ? "Pegar el velcro" : a.tipo === "tacones" || (a.tacones && !a.paredes && !a.contorno) ? "Los tacones" : a.cuna ? "Pegar la pestaña en cuña" : "Pegar la pestaña");
    const titQ = (tit + quien(a)).length <= 30 ? tit + quien(a) : tit;
    escenas.push({ d: a.tipo === "tacones" ? 7 : 9, paso: "PASO " + nPaso++, tit: titQ,
      txt: a.texto + "." + (a.tipo === "tacones" || a.velcro || (a.tacones && !a.paredes && !a.contorno) ? "" : " Con <b>pegamento en la cara que toca</b>."),
      dib: (t) => (a.tipo === "tacones" ? esquemaTacones(a, t) : esquemaLosa(a, t)) + T(540, 1400, "esquema del plano, sin escala", { s: 26, w: 700, c: C.gris, op: P(t, 6, 6.5) }) });
  });

  // 8. delcron
  if (D.delcron) {
    escenas.push({ d: 7, paso: "PASO " + nPaso++, tit: "El delcron", txt: "En esta sala el <b>delcron se pega a la espuma</b> (no a la tela). Dónde va y de qué medida: <b>por confirmar</b>.",
      dib: (t) => {
        let s = `<g opacity="${P(t, 0.3, 0.9)}">${R(240, 480, 600, 380, "#ffffff", { rx: 30, st: "#cbd5e1", sw: 4 })}`;
        for (let i = 0; i < 7; i++) s += `<path d="M 280 ${540 + i * 46} q 60 -22 120 0 t 120 0 t 120 0 t 120 0" fill="none" stroke="#cbd5e1" stroke-width="6"/>`;
        s += T(540, 920, "DELCRON → a la espuma", { s: 40, w: 900, c: C.navy }) + "</g>";
        return s + aviso(1060, "dónde va y de qué medida", "POR CONFIRMAR", P(t, 1.6, 2.2));
      } });
  } else {
    escenas.push({ d: 6, tit: esSala ? "Esta sala no lleva delcron" : "No lleva delcron", txt: `En espuma, el <b>delcron solo lo lleva la Portugal</b>. ${esSala ? "Esta sala" : "Este producto"} <b>no lleva</b>.`,
      dib: (t) => {
        let s = `<g opacity="${P(t, 0.3, 0.9)}">${R(240, 520, 600, 380, "#ffffff", { rx: 30, st: "#cbd5e1", sw: 4 })}`;
        for (let i = 0; i < 7; i++) s += `<path d="M 280 ${580 + i * 46} q 60 -22 120 0 t 120 0 t 120 0 t 120 0" fill="none" stroke="#cbd5e1" stroke-width="6"/>`;
        s += T(540, 960, "DELCRON", { s: 40, w: 900, c: C.gris }) + "</g>";
        s += `<g opacity="${P(t, 1.4, 1.9)}">${L(220, 500, 860, 920, { c: C.rojo, w: 18 })}${L(860, 500, 220, 920, { c: C.rojo, w: 18 })}</g>`;
        return s + T(540, 1120, `${sinCodigo ? nombreCorto : D.id} · sin delcron`, { s: 40, w: 900, c: C.rojo, op: P(t, 2.4, 3) });
      } });
  }

  // 9. notas del plano: datos del área (azul) y lo pendiente (amarillo)
  if (info.length || pend.length) {
    escenas.push({ d: 4 + (info.length + pend.length) * 2.5, tit: pend.length ? "Ojo: datos y pendientes" : "Ojo", txt: pend.length ? "Lo <b>amarillo</b> está <b>por confirmar</b>: pregunta antes de cortar." : "Datos de la hoja del área de espuma.",
      dib: (t) => {
        let s = "", y = 380;
        [...info.map((n) => [n, false]), ...pend.map((n) => [n, true])].forEach(([n, pe], j) => {
          const h = Math.min(330, 110 + Math.ceil(n.txt.length / 40) * 46);
          s += `<g opacity="${P(t, 0.4 + j * 1.2, 1 + j * 1.2)}">${R(90, y, 900, h, pe ? "#fff8e1" : "#eef4fb", { rx: 22, st: pe ? "#c58a00" : "#9fb4d4", sw: 3, d: pe ? "10 6" : "" })}`;
          s += T(130, y + 48, pe ? "POR CONFIRMAR" : "DE LA HOJA DE ESPUMA", { s: 24, w: 900, a: "start", c: pe ? AMB : C.navy });
          s += parrafo(130, y + 62, 830, h - 70, n.txt, 1, 32, pe ? "#7a5300" : C.tinta) + "</g>";
          y += h + 26;
        });
        return s;
      } });
  }

  // 10. lo que sigue
  const items = [D.porTamano ? ["Cortar la del tamaño pedido", true] : total ? [`Cortar ${total} piezas${sinCant ? " (+ por confirmar)" : ""}`, true] : ["Cuántas piezas: por confirmar", false]];
  if (hayCarton) items.push(["Con qué se corta el cartón", false]);
  (D.armado || []).forEach((a) => { if (a.tipo === "pila") items.push(["Cortar en pila", true]); else items.push([(a.velcro ? "Pegar el velcro" : a.tipo === "tacones" || (a.tacones && !a.paredes && !a.contorno) ? "Tacones" : "Pegar la pestaña") + quien(a), true]); });
  items.push(D.delcron ? ["Delcron: dónde y medida", false] : ["Sin delcron", true]);
  if (pend.length) items.push([`${pend.length} ${pend.length === 1 ? "dato" : "datos"} por confirmar`, false]);
  if (hayPlano) items.push(["Piezas del plano anterior", false]);
  escenas.push({ d: 7, tit: "Lo que sigue", txt: "Revisa que tengas todas las piezas antes de entregarlas.", dib: (t) => listaSigue(t, items.slice(0, 7)) });

  window.__DUR = escenas.map((e) => e.d); // para revisar por cuadros (revisar_espuma.mjs)
  return { sala: "ESPUMA", titulo: nombreCorto, sub: sinCodigo ? "CORTE DE ESPUMA · RECÁMARAS" : `CORTE DE ESPUMA · PRODUCTO ${D.id}`, escenas };
}
