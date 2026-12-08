// Piezas comunes de los paneles nuevos (se carga después de motor.js).
const AMB = "#9a5b00";
// recuadro amarillo punteado para lo que está POR CONFIRMAR
function aviso(y, l1, l2, op = 1) {
  return `<g opacity="${op}">${R(110, y, 860, l2 ? 130 : 96, "#fff8e1", { rx: 18, st: "#c58a00", sw: 3, d: "10 6" })}${T(540, y + 58, l1, { s: 34, w: 900, c: AMB })}${l2 ? T(540, y + 102, l2, { s: 28, w: 700, c: AMB }) : ""}</g>`;
}
// «Lo que sigue»: [texto, confirmado?]
function listaSigue(t, items, y0 = 470) {
  let s = "";
  items.forEach(([x, ok], i) => {
    const op = P(t, 0.4 + i * 0.6, 0.9 + i * 0.6), y = y0 + i * 130;
    s += `<g opacity="${op}">${R(110, y, 860, 100, ok ? "#e8f5ec" : "#fff8e1", { rx: 20, st: ok ? "#1b7a3a" : "#c58a00", sw: 3, d: ok ? "" : "10 6" })}`;
    s += ok ? `<circle cx="170" cy="${y + 50}" r="26" fill="#1b7a3a"/><path d="M157 ${y + 50} l10 10 l17 -20" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>` : T(170, y + 62, "?", { s: 44, w: 900, c: AMB });
    s += T(220, y + 62, x, { s: 32, w: 800, a: "start", c: ok ? "#14532d" : "#7a5300" }) + `</g>`;
  });
  return s;
}
// palomitas con texto (HTML permitido: es texto nuestro, no de usuarios)
function palomitas(t, lista, y0 = 560, t0 = 0.5) {
  let s = "";
  lista.forEach((x, i) => {
    const op = P(t, t0 + i, t0 + 0.5 + i), y = y0 + i * 110;
    s += `<g opacity="${op}"><circle cx="150" cy="${y}" r="28" fill="#1b7a3a"/><path d="M136 ${y} l10 10 l18 -20" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
      <foreignObject x="200" y="${y - 30}" width="820" height="70"><div xmlns="http://www.w3.org/1999/xhtml" style="font:600 40px/1.3 'Segoe UI',Arial;color:#0f1f3d">${x}</div></foreignObject></g>`;
  });
  return s;
}
// signo de pregunta en un círculo punteado
const duda = (x, y, op = 1) => `<g opacity="${op}"><circle cx="${x}" cy="${y}" r="26" fill="#fff" stroke="#c58a00" stroke-width="5" stroke-dasharray="6 5"/>${T(x, y + 11, "?", { s: 30, w: 900, c: AMB })}</g>`;
