// Cada sector tiene un planeta cuya superficie cuenta de qué trata.
// Se dibuja en 3D (gpu.js); los trazos planos de este archivo son el respaldo sin WebGL.
import { svg } from './util.js';
import { hayGpu, crearMundo } from './gpu.js';

// Los motivos heredan el color del sector (currentColor) sobre una esfera negra.
const punto = (x, y, r, o = 0.5) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="${o}"/>`;
const linea = (d, w = 3, o = 0.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" opacity="${o}"/>`;

const MOTIVOS = {
  despegue: '<path d="M20 70l22-14 20 6 8 22-26 14-22-8zM92 44l24-12 22 16-8 24-26 4zM76 112l30-8 18 14-20 20-26-6z" opacity=".38"/>',
  datos: Array.from({ length: 40 }, (_, i) => punto(18 + (i * 37) % 126, 20 + (i * 53) % 122, 2.500 + (i % 4) * 1.6, 0.3 + (i % 3) * 0.12)).join(''),
  redes: linea('M42 48 80 34M42 48l38 32M42 48l38 78M42 104 80 34M42 104l38-24M42 104l38 22M80 34l40 32M80 80l40-14M80 126l40-60M80 34l40 66M80 80l40 20M80 126l40-26', 2, 0.42)
    + [[42, 48], [42, 104], [80, 34], [80, 80], [80, 126], [120, 66], [120, 100]].map(([x, y]) => punto(x, y, 7, 0.7)).join(''),
  lenguaje: [0, 1, 2, 3, 4, 5].map((i) => `<path d="M${14 + (i % 2) * 14} ${34 + i * 18}h${34 + (i * 23) % 40}M${64 + (i * 23) % 40} ${34 + i * 18}h${30 + (i * 11) % 24}" stroke="currentColor" stroke-width="9" opacity=".36" fill="none"/>`).join(''),
  prompts: linea('M80 80m-22 0a22 22 0 1 0 44 0a22 22 0 1 0-44 0M80 80m-44 0a44 44 0 1 0 88 0a44 44 0 1 0-88 0', 8, 0.32) + punto(80, 80, 8, 0.6),
  embeddings: linea('M36 62l26-20 34 12 20-20M62 42l-6 48 40-36M56 90l34 30 34-24-28-42', 1.8, 0.5)
    + [[36, 62], [62, 42], [96, 54], [116, 34], [56, 90], [90, 120], [124, 96]].map(([x, y], i) => punto(x, y, 4 + (i % 3) * 2, 0.75)).join(''),
  rag: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${20 + i * 16}" y="${46 + ((i * 7) % 5) * 4}" width="11" height="${64 - ((i * 7) % 5) * 4}" opacity="${0.26 + (i % 3) * 0.12}"/>`).join('') + linea('M10 114h140', 5, 0.5),
  automatizacion: linea('M54 66m-20 0a20 20 0 1 0 40 0a20 20 0 1 0-40 0', 11, 0.42) + linea('M104 100m-26 0a26 26 0 1 0 52 0a26 26 0 1 0-52 0', 13, 0.32) + punto(54, 66, 6, 0.6) + punto(104, 100, 8, 0.5),
  agentes: linea('M20 96q60-70 124-34M16 60q70 78 130 40', 3, 0.42) + punto(60, 58, 9, 0.65) + punto(110, 108, 12, 0.5) + punto(112, 50, 5, 0.7),
  ajuste: [0, 1, 2, 3, 4].map((i) => linea(`M8 ${40 + i * 20}h144`, 4, 0.28) + punto([58, 100, 74, 118, 48][i], 40 + i * 20, 8, 0.65)).join(''),
  generativa: Array.from({ length: 36 }, (_, i) => `<rect x="${20 + (i % 6) * 20}" y="${20 + Math.floor(i / 6) * 20}" width="19" height="19" opacity="${((i * 7) % 5) * 0.12}"/>`).join(''),
  etica: '<path d="M80 34l38 15v28c0 26-16 42-38 52-22-10-38-26-38-52V49z" opacity=".34"/>' + linea('M62 80l14 14 26-30', 8, 0.6),
};
const CON_ANILLO = new Set(['rag', 'embeddings', 'agentes']);

export function planeta(motivo, color, clase = '', opciones = {}) {
  return hayGpu() ? crearMundo({ motivo, color, clase, ...opciones }) : planetaPlano(motivo, color, `${clase}${opciones.oculto ? ' oculto' : ''}`);
}

let serie = 0;
function planetaPlano(motivo, color, clase) {
  const id = `pl${++serie}`;
  const anillo = CON_ANILLO.has(motivo);
  return svg(`
  <svg class="planeta ${clase}" viewBox="-16 -4 192 168" aria-hidden="true" style="color:${color}">
    <defs>
      <clipPath id="${id}"><circle cx="80" cy="80" r="62"/></clipPath>
      <radialGradient id="${id}h"><stop offset=".72" stop-color="${color}" stop-opacity=".5"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
    </defs>
    ${anillo ? `<path d="M-8 100Q80 20 168 60" fill="none" stroke="${color}" stroke-width="2" opacity=".6"/>` : ''}
    <circle cx="80" cy="80" r="80" fill="url(#${id}h)"/><circle cx="80" cy="80" r="62" fill="#02070B"/>
    <g clip-path="url(#${id})" fill="${color}">${MOTIVOS[motivo] || ''}</g>
    <circle cx="80" cy="80" r="62" fill="none" stroke="${color}" stroke-width="3"/><circle cx="80" cy="80" r="62" fill="none" stroke="#fff" stroke-width=".8"/>
    ${anillo ? `<path d="M-8 100Q72 140 168 60" fill="none" stroke="${color}" stroke-width="3"/><path d="M-8 100Q72 140 168 60" fill="none" stroke="#fff" stroke-width=".8"/>` : ''}
  </svg>`);
}
