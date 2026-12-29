// El fondo: un suelo de cuadrícula luminosa que se pierde en el horizonte y estelas de luz que lo recorren.
// Dos lienzos: el suelo solo se redibuja cuando cambia algo; las luces, en cada cuadro.
import { menosMovimiento } from './util.js';

const CELDA = 0.62, LEJOS = 70, MURO = 0.13, LARGO = 15, NARANJA = [255, 162, 63], HIELO = [214, 249, 255], CIAN = [110, 238, 255];
/** Dónde queda el horizonte (0 arriba, 1 abajo) y cuánta luz lleva cada tipo de pantalla. */
const PLANOS = {
  portada: { horizonte: 0.6, suelo: 1, estelas: 1 },
  pagina: { horizonte: 0.8, suelo: 0.62, estelas: 0.5 },
  leccion: { horizonte: 0.84, suelo: 0.5, estelas: 0 },   // sin nada que se mueva detrás de una pregunta
  final: { horizonte: 0.66, suelo: 1, estelas: 1 },
};

let suelo, s, luces, l, ancho = 0, alto = 0, cx = 0;
let vista = { ...PLANOS.pagina, c: CIAN }, meta = vista;
let estelas = [], chispas = [], ondas = [], rayos = [];
let desfase = 0, empuje = 0, objetivo = 0, sucio = true, cuadro = 0, ultimo = 0;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const tinta = (c, a) => `rgb(${c.map(Math.round).join(' ')} / ${a})`;
const azar = (a, b) => a + Math.random() * (b - a);
/** Punto del suelo en pantalla: `x` a los lados, `z` hacia el fondo, `y` altura. */
const enX = (x, z) => cx + x / z * alto, enY = (z, y = 0) => (vista.horizonte + (1 - y) / z) * alto;
const cerca = () => 1 / (1 - vista.horizonte);

// ---------- suelo ----------
function pintarSuelo() {
  const { c, suelo: fuerza } = vista, h = vista.horizonte * alto, z0 = cerca();
  s.clearRect(0, 0, ancho, alto);
  // Resplandor detrás del horizonte
  s.save(); s.translate(cx, h); s.scale(1, 0.34);
  const r = Math.max(ancho * 0.62, 420), brillo = s.createRadialGradient(0, 0, 0, 0, 0, r);
  brillo.addColorStop(0, tinta(c, 0.3 * fuerza)); brillo.addColorStop(0.35, tinta(c, 0.1 * fuerza)); brillo.addColorStop(1, tinta(c, 0));
  s.fillStyle = brillo; s.fillRect(-r, -r, r * 2, r * 2); s.restore();

  const fondo = s.createLinearGradient(0, h, 0, alto);
  fondo.addColorStop(0, tinta(c, 0.04)); fondo.addColorStop(0.1, tinta(c, 0.16 * fuerza)); fondo.addColorStop(0.3, tinta(c, 0.4 * fuerza)); fondo.addColorStop(1, tinta(c, 0.2 * fuerza));
  const lados = s.createLinearGradient(0, 0, ancho, 0);
  lados.addColorStop(0, tinta(c, 0.12)); lados.addColorStop(0.5, tinta(c, 1)); lados.addColorStop(1, tinta(c, 0.12));

  const n = Math.ceil(cx / alto * LEJOS / CELDA);
  const largas = new Path2D();
  for (let k = -n; k <= n; k++) { largas.moveTo(enX(k * CELDA, LEJOS), enY(LEJOS)); largas.lineTo(enX(k * CELDA, z0), alto); }
  s.strokeStyle = fondo;
  s.globalAlpha = 0.22; s.lineWidth = 4; s.stroke(largas);
  s.globalAlpha = 1; s.lineWidth = 1; s.stroke(largas);
  s.fillStyle = lados;
  for (let z = Math.ceil(z0 / CELDA) * CELDA - desfase; z < LEJOS; z += CELDA) {
    if (z <= z0) continue;
    const y = enY(z), a = fuerza * 0.4 * Math.min(1, 9 / z) * Math.min(1, 0.45 + z / 14);
    if (z > 26 && Math.round((z + desfase) / CELDA) % 3) continue;   // al fondo, una de cada tres: juntas se verían como una mancha
    s.globalAlpha = a * 0.22; s.fillRect(0, y - 2, ancho, 4);
    s.globalAlpha = a; s.fillRect(0, y - 0.5, ancho, 1);
  }
  // Línea del horizonte
  const y = enY(LEJOS);   // donde acaba la última casilla, para que no quede un hueco
  s.globalAlpha = 0.16 * fuerza; s.fillRect(0, y - 3, ancho, 6);
  s.globalAlpha = 0.75 * fuerza; s.fillRect(0, y - 0.5, ancho, 1);
  s.globalAlpha = 1;
}

// ---------- estelas ----------
const borde = (z) => cx / alto * z / CELDA;   // casillas visibles a cada lado
function nacer(i) {
  const z = Math.round(azar(cerca() * 1.25, 12) / CELDA), lado = Math.random() < 0.5 ? -1 : 1;
  return { x: Math.round(lado * (borde(z * CELDA) + 1)), z, dx: -lado, dz: 0, t: 0, v: azar(3.4, 5.2), puntos: [], color: i, espera: azar(0, i * 2600) };
}
function mover(e, seg) {
  if ((e.espera -= seg * 1000) > 0) return;
  e.t += seg * e.v;
  while (e.t >= 1) {
    e.t--; e.puntos.push([e.x, e.z]); if (e.puntos.length > LARGO) e.puntos.shift();
    e.x += e.dx; e.z += e.dz;
    const dentro = Math.abs(e.x) < borde(e.z * CELDA), zMin = cerca() / CELDA + 1;
    if (e.dz && (e.z < zMin || e.z > 20)) { e.dz = 0; e.dx = Math.random() < 0.5 ? -1 : 1; } else if (dentro && Math.random() < 0.24) {
      if (e.dx) { e.dx = 0; e.dz = e.z < zMin + 2 ? 1 : e.z > 17 || Math.random() < 0.5 ? -1 : 1; } else { e.dz = 0; e.dx = e.x > 0 ? -1 : 1; }
    }
    if (!dentro && Math.abs(e.x) > borde(e.z * CELDA) + LARGO + 2) { Object.assign(e, nacer(e.color), { espera: azar(500, 3500) }); return; }
  }
}
function pintarEstela(e, fuerza) {
  if (e.espera > 0 || !e.puntos.length) return;
  const c = [vista.c, NARANJA, HIELO][e.color % 3], [ux, uz] = e.puntos.at(-1);
  l.lineCap = 'butt';   // redondeadas se solaparían y dejarían un punto en cada casilla
  // El último tramo crece con `t` hasta la casilla a la que va.
  const camino = [...e.puntos, [ux + (e.x - ux) * e.t, uz + (e.z - uz) * e.t]].map(([x, z]) => [x * CELDA, z * CELDA - desfase]), n = camino.length;
  for (let i = 1; i < n; i++) {
    const [x1, z1] = camino[i - 1], [x2, z2] = camino[i], a = fuerza * (i / n) ** 1.3 * Math.min(1, 9 / z2);
    if (z1 < 1 || z2 < 1) continue;
    const ax = enX(x1, z1), bx = enX(x2, z2), ay = enY(z1), by = enY(z2), at = enY(z1, MURO), bt = enY(z2, MURO);
    l.globalAlpha = a * 0.2; l.fillStyle = tinta(c, 1);
    l.beginPath(); l.moveTo(ax, ay); l.lineTo(bx, by); l.lineTo(bx, bt); l.lineTo(ax, at); l.fill();
    l.strokeStyle = tinta(c, 1);
    l.globalAlpha = a * 0.3; l.lineWidth = Math.max(3, 34 / z2); l.beginPath(); l.moveTo(ax, at); l.lineTo(bx, bt); l.stroke();
    l.globalAlpha = a; l.lineWidth = Math.max(1, 9 / z2); l.beginPath(); l.moveTo(ax, at); l.lineTo(bx, bt); l.stroke();
  }
  const [x, z] = camino[n - 1]; if (z < 1) return;
  const px = enX(x, z), py = enY(z, MURO * 0.6), r = Math.max(5, 60 / z), g = l.createRadialGradient(px, py, 0, px, py, r);
  g.addColorStop(0, '#fff'); g.addColorStop(0.2, tinta(c, 0.9)); g.addColorStop(1, tinta(c, 0));
  l.globalAlpha = fuerza * Math.min(1, 10 / z); l.fillStyle = g; l.fillRect(px - r, py - r, r * 2, r * 2);
}

// ---------- celebración ----------
function pintarFiesta(seg) {
  chispas = chispas.filter((c) => (c.vida -= seg) > 0);
  for (const c of chispas) {
    c.vx *= 0.965; c.vy = c.vy * 0.965 + 150 * seg; c.x += c.vx * seg; c.y += c.vy * seg;
    l.lineCap = 'round'; l.globalAlpha = Math.min(1, c.vida * 1.5); l.strokeStyle = c.color; l.lineWidth = c.r;
    l.beginPath(); l.moveTo(c.x, c.y); l.lineTo(c.x - c.vx * 0.07, c.y - c.vy * 0.07); l.stroke();
  }
  ondas = ondas.filter((o) => (o.t += seg / 1.1) < 1);
  for (const o of ondas) {
    if (o.t < 0) continue;
    const k = 1 - (1 - o.t) ** 3; l.strokeStyle = o.color;
    l.globalAlpha = (1 - o.t) * 0.25; l.lineWidth = 12 * (1 - o.t) + 2; l.beginPath(); l.arc(o.x, o.y, 60 + k * 420, 0, 7); l.stroke();
    l.globalAlpha = 1 - o.t; l.lineWidth = 2; l.beginPath(); l.arc(o.x, o.y, 60 + k * 420, 0, 7); l.stroke();
  }
}
/** Al acelerar, rayos que salen del punto de fuga. */
function pintarRayos(seg) {
  const h = vista.horizonte * alto, d = Math.hypot(ancho, alto) * 0.75;
  while (rayos.length < Math.min(70, empuje * 5)) rayos.push({ a: azar(0, 6.283), r: azar(0.02, 0.5), v: azar(0.5, 1.4), c: Math.random() < 0.2 ? NARANJA : Math.random() < 0.5 ? HIELO : vista.c });
  rayos = rayos.filter((r) => {
    const antes = r.r; r.r += r.v * seg * (0.3 + r.r * 2.4) * Math.min(1, empuje / 6);
    l.globalAlpha = Math.min(1, r.r * 1.6) * Math.min(1, empuje / 5); l.strokeStyle = tinta(r.c, 1); l.lineWidth = 0.6 + r.r * 2.4;
    const x = Math.cos(r.a), y = Math.sin(r.a), cola = Math.max(0, antes - 0.05 - r.r * 0.16);
    l.beginPath(); l.moveTo(cx + x * cola * d, h + y * cola * d); l.lineTo(cx + x * r.r * d, h + y * r.r * d); l.stroke();
    return r.r < 1.2;
  });
}

// ---------- bucle ----------
function acercar() {   // color y horizonte cambian con suavidad
  let falta = 0;
  const ir = (a, b) => { falta += Math.abs(b - a) / (b > 2 ? 255 : 1); return Math.abs(b - a) < (b > 2 ? 1 : 0.002) ? b : a + (b - a) * 0.11; };
  vista = { horizonte: ir(vista.horizonte, meta.horizonte), suelo: ir(vista.suelo, meta.suelo), estelas: ir(vista.estelas, meta.estelas), c: vista.c.map((v, i) => ir(v, meta.c[i])) };
  if (falta < 0.004) { vista = meta; return false; }
  return true;
}
function bucle(t) {
  const ms = Math.min(50, t - ultimo), seg = ms / 1000; ultimo = t;
  empuje += (objetivo - empuje) * Math.min(1, ms / 240);
  if (vista !== meta) { acercar(); sucio = true; }
  if (empuje > 0.05) {
    desfase += empuje * seg; sucio = true;
    while (desfase >= CELDA) { desfase -= CELDA; estelas.forEach((e) => { e.z--; e.puntos.forEach((p) => p[1]--); }); }
  }
  if (sucio) { pintarSuelo(); sucio = false; }
  l.clearRect(0, 0, ancho, alto);
  if (vista.estelas > 0.02) for (const e of estelas) { mover(e, seg); pintarEstela(e, vista.estelas); }
  if (empuje > 0.4) pintarRayos(seg); else rayos = [];
  if (chispas.length || ondas.length) pintarFiesta(seg);
  l.globalAlpha = 1;
  cuadro = requestAnimationFrame(bucle);
}

function medir() {
  const k = Math.min(devicePixelRatio || 1, 2);
  ancho = innerWidth || 1; alto = innerHeight || 1; cx = ancho / 2;   // en una pestaña de fondo pueden valer 0
  for (const [lienzo, ctx] of [[suelo, s], [luces, l]]) { lienzo.width = ancho * k; lienzo.height = alto * k; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.lineCap = 'round'; }
  pintarSuelo();
}

/** Arranca o detiene las luces según el ajuste de movimiento y si la pestaña se ve. */
export function revisarFondo() {
  cancelAnimationFrame(cuadro);
  if (menosMovimiento()) { chispas = []; ondas = []; empuje = objetivo = 0; vista = meta; pintarSuelo(); l.clearRect(0, 0, ancho, alto); return; }
  if (!document.hidden) cuadro = requestAnimationFrame((t) => { ultimo = t; bucle(t); });
}

export function iniciarFondo(elSuelo, elLuces) {
  suelo = elSuelo; s = suelo.getContext('2d'); luces = elLuces; l = luces.getContext('2d');
  medir(); estelas = [0, 1, 2].map(nacer);
  addEventListener('resize', medir);
  document.addEventListener('visibilitychange', revisarFondo);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', revisarFondo);
  revisarFondo();
}

/** Cambia la luz del suelo y, si se indica, el encuadre: portada, pagina, leccion o final. */
export function iluminar(color, plano) {
  meta = { ...(plano ? PLANOS[plano] : meta), c: color ? rgb(color) : CIAN };
  if (menosMovimiento()) { vista = meta; pintarSuelo(); }
}

let freno = 0;
export function acelerar(ms = 1500) {
  if (menosMovimiento()) return;
  objetivo = 14; clearTimeout(freno); freno = setTimeout(calmar, ms);
}
/** Vuelve al reposo. Al cambiar de pantalla también retira las chispas que queden, para no tapar el texto. */
export function calmar(limpiar = false) {
  clearTimeout(freno); objetivo = 0;
  if (limpiar) { chispas = []; ondas = []; empuje = Math.min(empuje, 1); }
}

/** Celebración desde el centro de un elemento: anillos de luz que se abren y chispas. */
export function estallido(el, color) {
  if (menosMovimiento()) return;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, tonos = [color, '#FFA23F', '#D6F9FF'];
  ondas.push({ x, y, t: 0, color }, { x, y, t: -0.18, color: '#D6F9FF' });
  for (let i = 0; i < 80; i++) {
    const a = Math.random() * 6.283, v = azar(180, 900);
    chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: azar(1.2, 3), vida: azar(0.8, 1.9), color: tonos[i % 3] });
  }
}
