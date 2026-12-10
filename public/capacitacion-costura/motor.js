// Motor de las animaciones de capacitación (Sala Antara). Cuadro por cuadro: cada escena dibuja un SVG a partir del tiempo.
// En el navegador corre solo; para grabar, ?rec=1 y window.renderAt(segundos) dibuja un cuadro exacto.
// Colores = los de las guías de costura (simbologia_costura.mjs).
const C = { navy: "#1f3552", tinta: "#0f1f3d", gris: "#52607a", tela: "#dde8f6", banda: "#c4d6ee", recta: "#1f3552", pesp: "#c2410c", doble: "#0f766e", engrapa: "#4a5568",
  rojo: "#b3261e", amarillo: "#fbbf24", sobr: "#eceae4", vinil: "#7a5a3c", gis: "#ffffff", madera: "#c79a5b" };

// ---------- tiempo ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = (p) => p * p * (3 - 2 * p);
// avance 0→1 entre los segundos a y b de la escena
const P = (t, a, b) => suave(clamp((t - a) / (b - a)));
const mezcla = (a, b, p) => a + (b - a) * p;

// ---------- dibujo ----------
const esc = (s) => String(s);
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 34}" font-weight="${o.w || 700}" fill="${o.c || C.tinta}" text-anchor="${o.a || "middle"}" opacity="${o.op ?? 1}" ${o.halo ? `stroke="#fff" stroke-width="${o.halo}" paint-order="stroke" stroke-linejoin="round"` : ""} ${o.r ? `transform="rotate(${o.r} ${x} ${y})"` : ""}>${esc(s)}</text>`;
const R = (x, y, w, h, f, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx || 0}" fill="${f}" stroke="${o.st || C.navy}" stroke-width="${o.sw ?? 3}" opacity="${o.op ?? 1}" ${o.d ? `stroke-dasharray="${o.d}"` : ""}/>`;
const L = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.c || C.navy}" stroke-width="${o.w || 3}" stroke-linecap="${o.cap || "round"}" opacity="${o.op ?? 1}" ${o.d ? `stroke-dasharray="${o.d}"` : ""}/>`;
// línea que se va dibujando (p = 0…1)
const Lp = (x1, y1, x2, y2, p, o) => (p <= 0 ? "" : L(x1, y1, mezcla(x1, x2, p), mezcla(y1, y2, p), o));
// costuras con la simbología de las guías
const recta = (x1, y1, x2, y2, p = 1) => Lp(x1, y1, x2, y2, p, { c: C.recta, w: 9 });
const pespunte = (x1, y1, x2, y2, p = 1) => Lp(x1, y1, x2, y2, p, { c: C.pesp, w: 6, d: "18 11", cap: "butt" });
function doble(x1, y1, x2, y2, p = 1, sep = 11) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (-(y2 - y1) / len) * sep, ny = ((x2 - x1) / len) * sep;
  const o = { c: C.doble, w: 6, d: "18 11", cap: "butt" };
  return Lp(x1 + nx, y1 + ny, x2 + nx, y2 + ny, p, o) + Lp(x1 - nx, y1 - ny, x2 - nx, y2 - ny, p, o);
}
// marca de gis: trazo blanco con borde gris claro
const gis = (x1, y1, x2, y2, p = 1) => Lp(x1, y1, x2, y2, p, { c: "#94a3b8", w: 13 }) + Lp(x1, y1, x2, y2, p, { c: C.gis, w: 8 });
// gis (pedazo) en la punta de la línea mientras se dibuja
const tiza = (x, y) => `<g transform="translate(${x} ${y}) rotate(-35)"><rect x="-10" y="-46" width="20" height="46" rx="5" fill="#fff" stroke="#94a3b8" stroke-width="3"/></g>`;
// aguja en la punta de la costura
const agujaEn = (x, y, color) => `<g transform="translate(${x} ${y})"><circle r="16" fill="${color}" opacity=".22"/><line x1="0" y1="-60" x2="0" y2="0" stroke="#6b7280" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-48" r="3" fill="#fff"/></g>`;
// cota roja con su medida
function cotaH(x1, x2, y, s, op = 1) {
  return `<g opacity="${op}">${L(x1, y, x2, y, { c: C.rojo, w: 3 })}${L(x1, y - 12, x1, y + 12, { c: C.rojo, w: 3 })}${L(x2, y - 12, x2, y + 12, { c: C.rojo, w: 3 })}${T((x1 + x2) / 2, y - 14, s, { s: 34, c: C.rojo, w: 800, halo: 8 })}</g>`;
}
function cotaV(x, y1, y2, s, op = 1) {
  return `<g opacity="${op}">${L(x, y1, x, y2, { c: C.rojo, w: 3 })}${L(x - 12, y1, x + 12, y1, { c: C.rojo, w: 3 })}${L(x - 12, y2, x + 12, y2, { c: C.rojo, w: 3 })}${T(x + 18, (y1 + y2) / 2 + 12, s, { s: 34, c: C.rojo, w: 800, a: "start", halo: 8 })}</g>`;
}
const grupo = (s, o = {}) => `<g transform="translate(${o.x || 0} ${o.y || 0}) scale(${o.k ?? 1})" opacity="${o.op ?? 1}">${s}</g>`;

// ---------- máquinas (las mismas de las tarjetas) ----------
function maquina(agujas, acento, t = 0) {
  const dx = agujas === 2 ? [-11, 11] : [0];
  const sube = Math.sin(t * Math.PI * 5) * 14 - 8, gira = (t * 450) % 360;
  return `<ellipse cx="450" cy="520" rx="400" ry="18" fill="#0f1f3d14"/>
  <rect x="20" y="420" width="860" height="34" rx="6" fill="${C.madera}" stroke="#7a5a2e" stroke-width="3"/>
  <line x1="650" y1="120" x2="650" y2="40" stroke="#4a5568" stroke-width="5"/>
  <rect x="628" y="34" width="44" height="40" rx="6" fill="${acento}" stroke="${C.navy}" stroke-width="3"/>
  ${dx.map((d) => `<polyline points="650,58 560,96 300,96 ${222 + d},128 ${222 + d},300" fill="none" stroke="${acento}" stroke-width="2.4"/>`).join("")}
  <g transform="translate(772 205)"><circle r="62" fill="#cfd6e0" stroke="${C.navy}" stroke-width="4"/><g transform="rotate(${gira})"><line x1="-50" y1="0" x2="50" y2="0" stroke="${C.navy}" stroke-width="6"/><line x1="0" y1="-50" x2="0" y2="50" stroke="${C.navy}" stroke-width="6"/></g><circle r="16" fill="${C.navy}"/></g>
  <rect x="612" y="150" width="124" height="236" rx="20" fill="#e6ebf2" stroke="${C.navy}" stroke-width="4"/>
  <rect x="160" y="112" width="578" height="96" rx="44" fill="#e6ebf2" stroke="${C.navy}" stroke-width="4"/>
  <rect x="300" y="146" width="290" height="14" rx="7" fill="${acento}"/>
  ${T(445, 192, agujas === 2 ? "DOBLE AGUJA" : "1 AGUJA", { s: 24, w: 800, c: C.navy })}
  <rect x="150" y="112" width="146" height="222" rx="24" fill="#e6ebf2" stroke="${C.navy}" stroke-width="4"/>
  <rect x="122" y="372" width="660" height="50" rx="10" fill="#e6ebf2" stroke="${C.navy}" stroke-width="4"/>
  <rect x="40" y="360" width="720" height="14" rx="3" fill="${C.tela}" stroke="${C.navy}" stroke-width="2"/>
  <rect x="214" y="300" width="10" height="50" fill="#9aa4b5"/>
  <rect x="${agujas === 2 ? 186 : 196}" y="346" width="${agujas === 2 ? 72 : 52}" height="14" rx="4" fill="#9aa4b5" stroke="${C.navy}" stroke-width="2"/>
  <g transform="translate(0 ${sube})"><rect x="${agujas === 2 ? 200 : 214}" y="300" width="${agujas === 2 ? 44 : 16}" height="32" rx="3" fill="#4a5568"/>
  ${dx.map((d) => `<line x1="${222 + d}" y1="330" x2="${222 + d}" y2="362" stroke="#6b7280" stroke-width="4" stroke-linecap="round"/>`).join("")}</g>`;
}
// tarjeta chica de máquina para la esquina: «Máquina: RECTA»
function tarjetaMaquina(tipo, t, op = 1, x = 640, y = 30) {
  const m = { recta: [1, C.recta, "RECTA · 1 AGUJA"], doble: [2, C.doble, "DOBLE AGUJA"] }[tipo];
  return `<g transform="translate(${x} ${y})" opacity="${op}">${R(0, 0, 400, 300, "#fff", { rx: 24, st: m[1], sw: 5 })}
    <svg x="20" y="14" width="360" height="216" viewBox="0 0 900 540">${maquina(m[0], m[1], t)}</svg>
    ${R(0, 236, 400, 64, m[1], { rx: 0, st: m[1], sw: 0 })}${T(200, 280, "MÁQUINA: " + m[2], { s: 28, w: 900, c: "#fff" })}</g>`;
}

// ---------- corte visto de lado: tela al derecho arriba, tira de vinil atrás bajo el gis, doble aguja atraviesa las dos ----------
// pv = aparece el vinil (0..1), pd = entra la doble aguja (0..1). Ancho 760 px, centrado en cx.
function corteCapas(cx, y, pv, pd, op = 1) {
  const x = cx - 380, w = 760;
  let s = `<g opacity="${op}">` + T(cx, y - 70, "VISTA DE LADO", { s: 28, w: 900, c: C.gris });
  s += `<path d="M${cx - 14} ${y - 44} l14 26 l14 -26 z" fill="#fff" stroke="#94a3b8" stroke-width="3"/>` + T(cx + 26, y - 24, "gis", { s: 28, w: 800, a: "start", c: C.gris });
  s += R(x, y, w, 30, C.tela, { sw: 3 }) + T(x, y - 14, "TELA · al derecho", { s: 26, w: 800, a: "start", c: C.navy });
  s += `<g opacity="${pv}" transform="translate(0 ${mezcla(60, 0, pv)})">${R(cx - 90, y + 32, 180, 26, C.vinil, { sw: 2 })}${T(cx, y + 100, "VINIL 4 cm · atrás", { s: 28, w: 800, c: C.vinil })}</g>`;
  [-22, 22].forEach((dx) => { s += L(cx + dx, y - 6, cx + dx, mezcla(y - 6, y + 64, pd), { c: C.doble, w: 7, d: "10 6", cap: "butt" }); });
  s += `<g opacity="${P(pd, 0.6, 1)}">${T(cx, y + 146, "doble aguja: cose tela y vinil juntos", { s: 28, w: 800, c: C.doble })}</g>`;
  return s + "</g>";
}

// ---------- marco del video (vertical 1080 × 1920) ----------
// esc = { d: duración, paso: "PASO 1", tit: "Marcar con gis", txt: "subtítulo", dib: (t) => svg }
function cuadro(V, t) {
  let ini = 0, i = 0;
  for (; i < V.escenas.length - 1 && t >= ini + V.escenas[i].d; i++) ini += V.escenas[i].d;
  const e = V.escenas[i], lt = t - ini, entra = P(lt, 0, 0.45);
  const n = V.escenas.length;
  const puntos = V.escenas.map((_, j) => `<circle cx="${540 + (j - (n - 1) / 2) * 34}" cy="1868" r="${j === i ? 11 : 7}" fill="${j <= i ? C.amarillo : "#cbd2dc"}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920" font-family="Segoe UI, Arial, sans-serif">
  <rect width="1080" height="1920" fill="#f6f8fb"/>
  <rect width="1080" height="200" fill="#111827"/>
  ${R(48, 52, 300, 96, C.amarillo, { rx: 14, sw: 0 })}${T(198, 116, V.sala, { s: 40, w: 900, c: "#111827" })}
  ${T(380, 96, V.titulo, { s: 46, w: 800, c: "#fff", a: "start" })}${T(380, 146, V.sub, { s: 30, w: 700, c: C.amarillo, a: "start" })}
  ${e.paso ? `<g opacity="${entra}">${R(48, 236, 210, 74, C.navy, { rx: 37, sw: 0 })}${T(153, 286, e.paso, { s: 36, w: 900, c: "#fff" })}</g>` : ""}
  ${T(e.paso ? 282 : 48, 290, e.tit || "", { s: 50, w: 800, a: "start", op: entra })}
  <g>${e.dib(lt)}</g>
  ${R(40, 1500, 1000, 330, "#fff", { rx: 30, st: "#d6dce6", sw: 3 })}
  <foreignObject x="80" y="1530" width="920" height="280"><div xmlns="http://www.w3.org/1999/xhtml" style="font:600 48px/1.28 'Segoe UI',Arial,sans-serif;color:${C.tinta};opacity:${P(lt, 0.15, 0.6)}">${e.txt || ""}</div></foreignObject>
  ${puntos}
  </svg>`;
}

function arrancar(V) {
  const total = V.escenas.reduce((a, e) => a + e.d, 0);
  const el = document.getElementById("video");
  window.DURACION = total;
  window.renderAt = (t) => { el.innerHTML = cuadro(V, Math.min(t, total - 0.001)); };
  const q = new URLSearchParams(location.search);
  if (q.get("rec")) { document.body.classList.add("rec"); window.renderAt(0); return; }
  if (q.get("modo") === "video") {
    const t0 = performance.now();
    const loop = () => { window.renderAt(((performance.now() - t0) / 1000) % total); requestAnimationFrame(loop); };
    return loop();
  }
  panel(V, el);
}

// ---------- panel interactivo: un paso a la vez, avanzar / retroceder / repetir ----------
// Cada paso se anima una vez y se queda en su último cuadro. Teclado ← → y espacio; en celular, tocar el lado izquierdo o derecho del dibujo.
// Si una escena trae voz: "archivo.mp3", se reproduce al entrar al paso.
function panel(V, el) {
  const n = V.escenas.length, ini = [];
  V.escenas.reduce((a, e, j) => { ini[j] = a; return a + e.d; }, 0);
  const css = document.createElement("style");
  css.textContent = `
    body.panel { display: flex; flex-direction: column; align-items: center; min-height: 100vh; margin: 0; }
    body.panel #video { width: min(96vw, calc((100vh - 110px) * 9 / 16)); height: auto; aspect-ratio: 9 / 16; margin: 10px auto 0; cursor: pointer; }
    #controles { display: flex; gap: 8px; align-items: center; justify-content: center; padding: 10px 8px 14px; width: min(96vw, 560px); box-sizing: border-box; font: 600 15px 'Segoe UI', Arial, sans-serif; color: #1f3552; }
    #controles button { border: 0; border-radius: 10px; padding: 12px 14px; white-space: nowrap; font: 800 15px 'Segoe UI', Arial, sans-serif; cursor: pointer; background: #1f3552; color: #fff; }
    #controles button.sec { background: #fff; color: #1f3552; box-shadow: inset 0 0 0 2px #1f3552; }
    #controles button.sig { background: #f5b800; color: #111827; flex: 1; }
    #controles button:disabled { opacity: .35; cursor: default; }
    #contador { min-width: 52px; text-align: center; white-space: nowrap; }`;
  document.head.appendChild(css);
  document.body.classList.add("panel");
  const bar = document.createElement("div");
  bar.id = "controles";
  const archivo = (location.pathname.split("/").pop() || ""), areaMenu = /^espuma_/.test(archivo) ? "espuma" : /^casco_/.test(archivo) ? "casco" : "costura";
  bar.innerHTML = `<a href="index.html?area=${areaMenu}" title="Volver al menú" style="text-decoration:none;font-weight:900;font-size:20px;color:#1f3552;padding:8px 4px">☰</a><button id="bAnt" class="sec">◀ Anterior</button><button id="bRep" class="sec" title="Ver otra vez">↻</button><span id="contador"></span><button id="bSig" class="sig">Siguiente ▶</button>`;
  el.after(bar);
  const $ = (id) => document.getElementById(id);
  let i = 0, t0 = 0, raf = 0, audio = null;
  const pinta = () => {
    const e = V.escenas[i], lt = Math.min((performance.now() - t0) / 1000, e.d - 0.001);
    window.renderAt(ini[i] + lt);
    if (lt < e.d - 0.001) raf = requestAnimationFrame(pinta);
  };
  const ir = (j) => {
    i = Math.max(0, Math.min(n - 1, j));
    cancelAnimationFrame(raf);
    if (audio) { audio.pause(); audio = null; }
    if (V.escenas[i].voz) { audio = new Audio(V.escenas[i].voz); audio.play().catch(() => {}); }
    t0 = performance.now(); pinta();
    $("contador").textContent = `${i + 1} / ${n}`;
    $("bAnt").disabled = i === 0;
    $("bSig").textContent = i === n - 1 ? "↺ Desde el inicio" : "Siguiente ▶";
    if (window.__ajustePaso) window.__ajustePaso(i);
  };
  $("bAnt").onclick = () => ir(i - 1);
  $("bRep").onclick = () => ir(i);
  $("bSig").onclick = () => ir(i === n - 1 ? 0 : i + 1);
  el.onclick = (ev) => { const r = el.getBoundingClientRect(); ir(ev.clientX - r.left < r.width / 3 ? i - 1 : i + 1); };
  document.addEventListener("keydown", (ev) => {
    if (ev.target.closest && ev.target.closest("textarea, input, dialog")) return;
    if (ev.key === "ArrowRight") ir(i + 1);
    else if (ev.key === "ArrowLeft") ir(i - 1);
    else if (ev.key === " ") { ev.preventDefault(); ir(i); }
  });
  ajustes(V, bar, () => i);
  ir(0);
}

// ---------- «Proponer ajuste»: la supervisora escribe o dicta un cambio del paso; se guarda para revisarlo ----------
// Cada propuesta es un documento en la colección «ajustes» (sala, panel, paso, título, texto, autor, fecha, estado).
// Sin base de datos (abierto como archivo o en localhost) el botón no aparece.
function ajustes(V, bar, pasoActual) {
  const css = document.createElement("style");
  css.textContent = `
    #ajBar { display: none; width: min(96vw, 560px); box-sizing: border-box; padding: 0 8px 16px; font: 600 14px 'Segoe UI', Arial, sans-serif; color: #1f3552; }
    #ajBar.si { display: block; }
    #ajBtn { width: 100%; border: 2px dashed #1f3552; background: #fff; color: #1f3552; border-radius: 10px; padding: 10px; font: 800 15px 'Segoe UI', Arial, sans-serif; cursor: pointer; }
    #ajLista { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 6px; }
    #ajLista li { background: #fff; border: 1px solid #d6dce6; border-radius: 8px; padding: 8px 10px; font-weight: 500; }
    #ajLista .est { display: inline-block; font: 800 11px 'Segoe UI', Arial, sans-serif; padding: 2px 8px; border-radius: 6px; margin-right: 6px; text-transform: uppercase; }
    #ajLista .pendiente { background: #fff3c4; color: #7a5a00; }
    #ajLista .aplicado { background: #d9f2e1; color: #1d6b3a; }
    #ajLista .fecha { color: #52607a; font-size: 12px; }
    #ajDlg { border: 0; border-radius: 14px; padding: 18px; width: min(92vw, 520px); box-sizing: border-box; font: 15px 'Segoe UI', Arial, sans-serif; color: #0f1f3d; }
    #ajDlg::backdrop { background: rgba(15, 31, 61, .55); }
    #ajDlg h3 { margin: 0 0 4px; font-size: 18px; }
    #ajDlg p { margin: 0 0 10px; color: #52607a; font-size: 13px; }
    #ajTxt { width: 100%; box-sizing: border-box; min-height: 130px; font: 16px 'Segoe UI', Arial, sans-serif; padding: 10px; border: 2px solid #d6dce6; border-radius: 10px; resize: vertical; }
    #ajDlg .fila { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
    #ajDlg button { border: 0; border-radius: 10px; padding: 11px 14px; font: 800 15px 'Segoe UI', Arial, sans-serif; cursor: pointer; }
    #ajMic { background: #fff; color: #1f3552; box-shadow: inset 0 0 0 2px #1f3552; }
    #ajMic.oye { background: #c0392b; color: #fff; box-shadow: none; }
    #ajCan { background: #fff; color: #52607a; box-shadow: inset 0 0 0 2px #d6dce6; margin-left: auto; }
    #ajOk { background: #f5b800; color: #111827; }
    #ajOk:disabled { opacity: .4; cursor: default; }
    #ajMsg { min-height: 18px; margin-top: 8px; font-size: 13px; color: #52607a; }`;
  document.head.appendChild(css);
  const caja = document.createElement("div");
  caja.id = "ajBar";
  caja.innerHTML = `<button id="ajBtn" type="button">✎ Proponer ajuste a este paso</button><ul id="ajLista"></ul>`;
  bar.after(caja);
  const dlg = document.createElement("dialog");
  dlg.id = "ajDlg";
  dlg.innerHTML = `<h3>Proponer ajuste</h3><p id="ajPaso"></p><textarea id="ajTxt" placeholder="Escribe qué hay que cambiar en este paso, o usa 🎤 Dictar."></textarea><div class="fila"><button id="ajMic" type="button" hidden>🎤 Dictar</button><button id="ajCan" type="button">Cancelar</button><button id="ajOk" type="button">Enviar</button></div><div id="ajMsg"></div>`;
  document.body.appendChild(dlg);
  const $ = (id) => document.getElementById(id);
  const panelId = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "");
  const sala = document.title;
  const tituloDe = (k) => { const e = V.escenas[k]; return [e.paso, e.tit].filter(Boolean).join(" · ") || `Paso ${k + 1}`; };
  let todas = [], dic = null, oyendo = false;

  const pintaLista = () => {
    const k = pasoActual(), ul = $("ajLista");
    ul.textContent = "";
    todas.filter((a) => a.paso === k).forEach((a) => {
      const li = document.createElement("li"), est = document.createElement("span"), f = document.createElement("div");
      est.className = "est " + (a.estado === "aplicado" ? "aplicado" : "pendiente");
      est.textContent = a.estado === "aplicado" ? "aplicado" : "pendiente";
      li.append(est, document.createTextNode(String(a.texto || "")));
      f.className = "fecha";
      f.textContent = a.fecha ? new Date(a.fecha).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" }) : "";
      li.append(f);
      ul.append(li);
    });
  };
  window.__ajustePaso = () => pintaLista();

  (async () => {
    for (let w = 0; w < 100 && !(window.claude && window.claude.use); w++) await new Promise((r) => setTimeout(r, 100));
    if (!window.claude || !window.claude.use) return;
    const db = await window.claude.use("db");
    if (!db) return;
    const usr = await window.claude.use("user");
    dic = await window.claude.use("dictation");
    $("ajBar").classList.add("si");
    if (dic) {
      $("ajMic").hidden = false;
      dic.onFinal(({ text }) => { const t = $("ajTxt"); t.value = (t.value ? t.value.replace(/\s*$/, " ") : "") + text; });
      dic.onState(({ state }) => { oyendo = state === "listening"; $("ajMic").classList.toggle("oye", oyendo); $("ajMic").textContent = oyendo ? "■ Parar" : "🎤 Dictar"; });
    }
    const q = db.collection("ajustes").where("panel", "==", panelId);
    const tope = setTimeout(() => { $("ajMsg").textContent = ""; }, 10000);
    q.onSnapshot((s) => {
      clearTimeout(tope);
      todas = s.docs.map((d) => d.data()).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
      pintaLista();
    }, () => clearTimeout(tope));

    $("ajBtn").onclick = () => {
      $("ajPaso").textContent = `${sala} · paso ${pasoActual() + 1}: ${tituloDe(pasoActual())}`;
      $("ajMsg").textContent = "";
      $("ajOk").disabled = false;
      dlg.showModal();
      $("ajTxt").focus();
    };
    $("ajMic").onclick = () => {
      if (oyendo) { dic.stop().catch(() => {}); return; }
      dic.start().catch((e) => {
        const no = e && (e.code || e.message) === "not_granted";
        $("ajMsg").textContent = no ? "Sin permiso para el micrófono: escribe el cambio." : "No se pudo dictar; escribe el cambio.";
        if (no) $("ajMic").hidden = true;
      });
    };
    const cerrar = () => { if (oyendo) dic.stop().catch(() => {}); dlg.close(); };
    $("ajCan").onclick = cerrar;
    $("ajOk").onclick = async () => {
      if (oyendo) await dic.stop().catch(() => {});
      const texto = $("ajTxt").value.trim();
      if (!texto) { $("ajMsg").textContent = "Escribe o dicta el cambio primero."; return; }
      $("ajOk").disabled = true;
      $("ajMsg").textContent = "Enviando…";
      const k = pasoActual();
      try {
        const autor = usr ? await usr.id() : "";
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        await db.doc("ajustes/" + id).set({ sala, panel: panelId, paso: k, titulo: tituloDe(k), texto, autor, fecha: new Date().toISOString(), estado: "pendiente" });
        $("ajTxt").value = "";
        dlg.close();
      } catch (e) {
        $("ajOk").disabled = false;
        $("ajMsg").textContent = "No se pudo enviar. Revisa que tengas permiso para contribuir en esta página.";
      }
    };
  })();
}
