// Figuras que acompañan a la teoría. El contenido solo aporta datos.
import { h, rico, pct } from './util.js';
import { icono } from './iconos.js';
import { escena } from './escenas.js';

const TIPOS = {
  escena,
  flujo: (pasos) => h('ol', { class: 'fig-flujo' }, pasos.map((p, i) => h('li', { style: `--i:${i}` }, rico(p), i < pasos.length - 1 && icono('flecha', 'fig-flecha')))),
  capas: (capas) => capas.reduceRight((dentro, nombre) => h('div', { class: 'fig-capa' }, h('span', null, nombre), dentro), null),
  barras: (filas) => {
    const max = Math.max(...filas.map(([, v]) => v));
    return h('div', { class: 'fig-barras' }, filas.map(([nombre, v]) => h('div', { class: 'fig-barra' },
      h('span', null, nombre), h('span', { class: 'fig-riel' }, h('i', { style: `width:${(v / max) * 100}%` })), h('b', null, pct(v)))));
  },
  tabla: ([cabecera, ...filas]) => h('div', { class: 'fig-tabla', tabIndex: 0, role: 'region', 'aria-label': 'Tabla' }, h('table', null,
    h('thead', null, h('tr', null, cabecera.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', null, filas.map((f) => h('tr', null, f.map((c) => h('td', null, rico(c)))))))),
  codigo: (texto) => h('pre', { class: 'fig-codigo', tabIndex: 0 }, h('code', null, texto)),
  chat: (turnos) => h('div', { class: 'fig-chat' }, turnos.map(([quien, texto]) => h('p', { class: quien === 'ia' ? 'de-ia' : 'de-ti' },
    h('b', null, quien === 'ia' ? 'IA' : 'Tú'), rico(texto)))),
};

export function figura(fig) {
  const [tipo, datos] = Object.entries(fig)[0];
  return h('div', { class: `figura${tipo === 'escena' ? ' con-escena' : ''}` }, TIPOS[tipo](datos));
}
