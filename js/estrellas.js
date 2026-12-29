// Campo de estrellas. En reposo deriva; al completar una lección salta a hipervelocidad.
import { menosMovimiento } from './util.js';

const COLORES = ['#ECFBFF', '#8DEBFF', '#FFDC85', '#ECFBFF'];
let ctx, lienzo, estrellas = [], ancho = 0, alto = 0;
let velocidad = 0.35, objetivo = 0.35, cuadro = 0;

const nueva = () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() * 0.95 + 0.05, c: COLORES[Math.floor(Math.random() * 4)] });

function medir() {
  const escala = Math.min(devicePixelRatio || 1, 2);
  ancho = innerWidth; alto = innerHeight;
  lienzo.width = ancho * escala; lienzo.height = alto * escala;
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  pintar(0);
}

function pintar(avance) {
  ctx.clearRect(0, 0, ancho, alto);
  const cx = ancho / 2, cy = alto / 2;
  const veloz = velocidad > 2;
  ctx.lineCap = 'round';
  for (const e of estrellas) {
    const antes = e.z;
    e.z -= avance * 0.0006 * velocidad;
    if (e.z <= 0.03) { Object.assign(e, nueva(), { z: 1 }); continue; }
    const px = cx + (e.x / e.z) * cx * 0.6, py = cy + (e.y / e.z) * cy * 0.6;
    if (px < 0 || px > ancho || py < 0 || py > alto) { if (avance) Object.assign(e, nueva(), { z: 1 }); continue; }
    const brillo = Math.min(1, (1 - e.z) * 1.1 + 0.12);
    ctx.globalAlpha = brillo * (veloz ? 0.95 : 0.7);
    if (veloz) {
      const cola = Math.min(1, antes + 0.012 * velocidad);
      ctx.strokeStyle = e.c; ctx.lineWidth = (1 - e.z) * 2.4 + 0.4;
      ctx.beginPath(); ctx.moveTo(cx + (e.x / cola) * cx * 0.6, cy + (e.y / cola) * cy * 0.6); ctx.lineTo(px, py); ctx.stroke();
    } else {
      ctx.fillStyle = e.c;
      ctx.beginPath(); ctx.arc(px, py, (1 - e.z) * 1.5 + 0.3, 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

let ultimo = 0;
function bucle(t) {
  const avance = Math.min(50, t - ultimo); ultimo = t;
  velocidad += (objetivo - velocidad) * Math.min(1, avance / 260);
  pintar(avance);
  cuadro = requestAnimationFrame(bucle);
}

export function iniciarEstrellas(el) {
  lienzo = el; ctx = el.getContext('2d');
  estrellas = Array.from({ length: innerWidth < 700 ? 130 : 240 }, nueva);
  medir();
  addEventListener('resize', medir);
  if (menosMovimiento()) return;
  cuadro = requestAnimationFrame(bucle);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(cuadro);
    if (!document.hidden) cuadro = requestAnimationFrame((t) => { ultimo = t; bucle(t); });
  });
}

let freno = 0;
export function hipervelocidad(ms = 1500) {
  if (menosMovimiento()) return;
  objetivo = 26;
  clearTimeout(freno);
  freno = setTimeout(calmar, ms);
}

/** Vuelve a la deriva; se usa al cambiar de pantalla para no tapar el texto. */
export function calmar() {
  clearTimeout(freno);
  objetivo = 0.35; velocidad = Math.min(velocidad, 2);
}
