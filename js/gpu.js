// Motor gráfico: un único contexto WebGL dibuja todos los mundos y el robot,
// y copia cada cuadro al lienzo 2D que está en pantalla. Si no hay WebGL, `hayGpu()` lo dice.
import { menosMovimiento } from './util.js';
import { fuenteDe, ACENTOS } from './superficies.js';
import { ROBOT } from './robot.js';

const PROPORCION = 192 / 168, ANCHO_MAX = 880, INTERVALO = 33;
const VERTICE = '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }';

let gl = null, paralelo = null, intentado = false, lenta = false, calidad = 1, perdidas = 0;
const programas = new Map(), mundos = new Map();   // elemento -> datos del mundo
const vigia = 'IntersectionObserver' in window && new IntersectionObserver((entradas) => {
  for (const e of entradas) { const m = mundos.get(e.target); if (m) { m.visible = e.isIntersecting; m.ancho = e.boundingClientRect.width; } }
  despertar();
}, { rootMargin: '80px' });
const medidor = 'ResizeObserver' in window && new ResizeObserver((entradas) => {
  for (const e of entradas) { const m = mundos.get(e.target); if (m && Math.abs(m.ancho - e.contentRect.width) > 1) { m.ancho = e.contentRect.width; m.pintado = false; } }
  despertar();
});

function abrir() {
  if (intentado) return;
  intentado = true;
  const lienzo = document.createElement('canvas'), base = { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' };
  gl = lienzo.getContext('webgl2', { ...base, failIfMajorPerformanceCaveat: true });
  if (!gl) { gl = document.createElement('canvas').getContext('webgl2', base); lenta = true; } // sin aceleración: solo imagen fija
  if (!gl) return;
  paralelo = gl.getExtension('KHR_parallel_shader_compile');
  gl.bindVertexArray(gl.createVertexArray());
  gl.canvas.addEventListener('webglcontextlost', (ev) => { if (++perdidas < 3) ev.preventDefault(); programas.clear(); });   // a la tercera, no insiste
  gl.canvas.addEventListener('webglcontextrestored', () => {
    gl.bindVertexArray(gl.createVertexArray());
    mundos.forEach((m) => { m.pintado = false; }); despertar();
  });
}
export function hayGpu() { abrir(); return !!gl; }

/** Devuelve el programa cuando ya compiló; mientras tanto, null (sin congelar la página). */
function programa(clave) {
  let p = programas.get(clave);
  if (!p) {
    const compilar = (tipo, texto) => { const s = gl.createShader(tipo); gl.shaderSource(s, texto); gl.compileShader(s); return s; };
    const id = gl.createProgram(), v = compilar(gl.VERTEX_SHADER, VERTICE), f = compilar(gl.FRAGMENT_SHADER, clave === 'robot' ? ROBOT : fuenteDe(clave));
    gl.attachShader(id, v); gl.attachShader(id, f); gl.linkProgram(id);
    programas.set(clave, p = { id, f, listo: false });
    return null;
  }
  if (p.listo) return p;
  if (p.falla || (paralelo && !gl.getProgramParameter(p.id, paralelo.COMPLETION_STATUS_KHR))) return null;
  if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) { p.falla = true; console.error(`Mundo «${clave}»:`, gl.getShaderInfoLog(p.f) || gl.getProgramInfoLog(p.id)); }
    return null;
  }
  p.u = Object.fromEntries(['uTam', 'uT', 'uA', 'uB', 'uAnimo', 'uPose', 'uCuadro'].map((n) => [n, gl.getUniformLocation(p.id, n)]));
  p.listo = true;
  return p;
}

function trazar(p, ancho, alto, t, a, b, robot) {
  const c = gl.canvas;
  if (c.width < ancho || c.height < alto) { c.width = Math.max(c.width, ancho); c.height = Math.max(c.height, alto); }
  gl.viewport(0, 0, ancho, alto);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(p.id);
  gl.uniform2f(p.u.uTam, ancho, alto); gl.uniform1f(p.u.uT, t);
  if (robot) { gl.uniform4fv(p.u.uAnimo, robot.pesos); gl.uniform4fv(p.u.uPose, robot.pose); gl.uniform2fv(p.u.uCuadro, robot.cuadro); } else { gl.uniform3fv(p.u.uA, a); gl.uniform3fv(p.u.uB, b); }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const copiar = (ctx, w, h) => { ctx.clearRect(0, 0, w, h); ctx.drawImage(gl.canvas, 0, gl.canvas.height - h, w, h, 0, 0, w, h); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Crea un lienzo con un mundo giratorio. `oculto` lo muestra como holograma sin explorar. */
export function crearMundo({ motivo, color, clase = '', oculto = false, fijo = false }) {
  const el = document.createElement('span'), lienzo = document.createElement('canvas');
  el.className = `planeta mundo ${clase}`; el.setAttribute('aria-hidden', 'true'); el.append(lienzo);
  const semilla = [...motivo].reduce((s, l) => (s * 31 + l.charCodeAt(0)) % 997, 7) / 997;
  mundos.set(el, { el, lienzo, ctx: lienzo.getContext('2d'), clave: oculto ? 'holograma' : motivo, a: rgb(color), b: oculto ? [semilla, 0, 0] : ACENTOS[motivo] || [1, .8, .4], desfase: semilla * 60, ancho: 0, visible: !vigia, pintado: false, fijo, nacio: performance.now() });
  vigia && vigia.observe(el); medidor && medidor.observe(el);
  despertar();
  return el;
}

// ---------- robot ----------
const ANIMOS = ['feliz', 'piensa', 'ups', 'celebra'], ANCHO_ROBOT = 560;
const pesosDe = (animo) => ANIMOS.map((a) => +(a === animo));
const puntero = { x: 0, y: 0, cuando: -1e9 };
addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'touch') Object.assign(puntero, { x: ev.clientX, y: ev.clientY, cuando: performance.now() }); }, { passive: true });

/** Dibuja el robot sobre `el`, que ya trae su imagen fija. Al tocarlo celebra y da una vuelta. */
export function crearRobot(el, animo, busto) {
  if (!hayGpu() || lenta) return;
  const lienzo = document.createElement('canvas');
  el.append(lienzo);
  mundos.set(el, { el, lienzo, ctx: lienzo.getContext('2d'), clave: 'robot', robot: { animo, cuadro: busto ? [2.1, 0.42] : [2.98, -0.04], pesos: pesosDe(animo), pose: [0, 0, 0, 1], vuelta: animo === 'celebra' ? 0 : -1e9 }, desfase: Math.random() * 40, ancho: 0, visible: !vigia, pintado: false, nacio: performance.now() });
  el.addEventListener('pointerdown', () => { mundos.get(el).robot.vuelta = performance.now(); });
  vigia && vigia.observe(el); medidor && medidor.observe(el);
  despertar();
}
const azar = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const tope = (v) => Math.max(-1, Math.min(1, v));

/** Mirada, parpadeo, vuelta y paso suave de un ánimo a otro. */
function animarRobot(m, ms) {
  const r = m.robot, s = ms / 1000 + m.desfase;
  r.vuelta ||= ms;
  const edad = (ms - r.vuelta) / 1000, meta = pesosDe(edad < 1.600 && m.pintado ? 'celebra' : r.animo);
  r.pesos = r.pesos.map((v, i) => v + (meta[i] - v) * 0.24);
  let x, y;
  if (ms - puntero.cuando < 4000) {   // sigue el cursor
    const c = m.el.getBoundingClientRect();
    x = tope((puntero.x - c.left - c.width / 2) / (innerWidth * 0.34)); y = tope((c.top + c.height * 0.36 - puntero.y) / (innerHeight * 0.45));
  } else {                            // o mira alrededor por su cuenta
    const k = Math.floor(s / 2.7), quieto = azar(k) < 0.45;
    x = quieto ? 0 : azar(k + 9) * 1.300 - 0.65; y = quieto ? 0 : azar(k + 31) * 0.8 - 0.35;
  }
  const atento = 1 - 0.55 * (r.pesos[1] + r.pesos[2]), f = s % 3.9;
  r.pose[0] += (x * atento - r.pose[0]) * 0.16; r.pose[1] += (y * atento - r.pose[1]) * 0.16;
  r.pose[2] = edad < 1 ? 2 * Math.PI * (1 - (1 - edad) ** 3) : 0;
  r.pose[3] = f < 0.2 ? Math.abs(f - 0.1) / 0.1 : 1;
}
function dibujarRobot(m, ms) {
  const p = programa('robot');
  if (!p) return false;
  animarRobot(m, ms);
  // Los tamaños pequeños se dibujan al doble para que la cara quede nítida.
  const w = Math.min(ANCHO_ROBOT, Math.max(64, Math.round(m.ancho * Math.min(devicePixelRatio || 1, 2) * (m.ancho < 110 ? 2 : m.ancho < 240 ? 1.300 : 1.150) * calidad))), h = Math.round(w * 7 / 6);
  if (m.lienzo.width !== w || m.lienzo.height !== h) { m.lienzo.width = w; m.lienzo.height = h; }
  trazar(p, w, h, ms / 1000 + m.desfase, null, null, m.robot);
  copiar(m.ctx, w, h);
  m.el.classList.add('visto'); m.pintado = true;
  return true;
}

function dibujarMundo(m, t) {
  const listo = programa(m.clave), p = listo || programa('holograma');   // el holograma cubre la espera
  if (!p) return false;
  const w = Math.min(ANCHO_MAX, Math.max(48, Math.round(m.ancho * Math.min(devicePixelRatio || 1, 2) * calidad))), h = Math.round(w / PROPORCION);
  if (m.lienzo.width !== w || m.lienzo.height !== h) { m.lienzo.width = w; m.lienzo.height = h; }
  trazar(p, w, h, t + m.desfase, m.a, listo ? m.b : [m.desfase / 60, 0, 0]);
  copiar(m.ctx, w, h);
  m.el.classList.add('visto'); m.pintado = !!listo;
  return !!listo;
}

// ---------- bucle ----------
let cuadro = 0, ultimo = 0, lentos = 0;
function despertar() { if (!cuadro && gl && !document.hidden) cuadro = requestAnimationFrame(bucle); }
document.addEventListener('visibilitychange', () => { ultimo = 0; despertar(); });

function bucle(t) {
  cuadro = 0;
  if (gl.isContextLost()) return;
  const pasado = t - ultimo;
  if (ultimo && pasado < INTERVALO - 4) { cuadro = requestAnimationFrame(bucle); return; }
  const quieto = lenta || menosMovimiento();
  let sigue = false, activos = 0;
  for (const [el, m] of mundos) {
    if (!el.isConnected) {
      if (m.visto || t - m.nacio > 8000) { vigia && vigia.unobserve(el); medidor && medidor.unobserve(el); mundos.delete(el); }
      continue;
    }
    m.visto = true;
    if (!m.visible || !m.ancho || programas.get(m.clave)?.falla) continue;
    const animado = !quieto && !m.fijo;
    if (m.robot ? quieto : m.pintado && !animado) continue;   // quieto, el robot se queda en su imagen
    if (m.robot ? dibujarRobot(m, t) : dibujarMundo(m, t / 1000)) { if (animado) { activos++; sigue = true; } } else sigue = true;
  }
  // Si el equipo no da abasto, baja la resolución y, como último recurso, deja los mundos quietos.
  if (activos && ultimo) {
    lentos = pasado > 62 && pasado < 400 ? lentos + 1 : Math.max(0, lentos - .5);
    if (lentos > 24) { lentos = 0; if (calidad > .5) calidad *= .7; else lenta = true; }
  }
  ultimo = sigue ? t : 0;
  if (sigue) cuadro = requestAnimationFrame(bucle);
}
/** Vuelve a evaluar el movimiento cuando cambia el ajuste de animaciones. */
export const revisarMovimiento = () => { mundos.forEach((m) => { m.pintado = false; if (m.robot) m.el.classList.remove('visto'); }); despertar(); };

/** Para pruebas: estado de compilación de cada mundo. */
export const diagnostico = () => ({ gpu: !!gl, lenta, calidad, programas: Object.fromEntries([...programas].map(([k, p]) => [k, p.falla ? 'falla' : p.listo ? 'listo' : 'compilando'])) });
