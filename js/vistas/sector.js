// Guía de un sector: ideas clave de sus lecciones y fuentes para profundizar.
import { h, rico } from '../util.js';
import { icono } from '../iconos.js';
import { planeta } from '../planetas.js';
import { buscarSector, leccionAbierta, abierto, herramientas } from '../contenido.js';
import { LABS } from '../laboratorios.js';

export function vistaSector(id) {
  const s = buscarSector(id);
  if (!s) return null;
  const labs = LABS.filter((l) => l.sector === id), utiles = herramientas.filter((t) => t.s === id);
  return {
    titulo: s.titulo, nav: 'mapa', color: s.color,
    el: h('div', { class: 'pagina guia', style: `--c:${s.color}` },
      h('a', { class: 'volver', href: '#/mapa' }, icono('atras'), 'Mapa'),
      h('header', { class: 'guia-cab' }, planeta(s.motivo, s.color, '', { oculto: !abierto(s) }), h('div', null, h('p', { class: 'sector-num' }, `Sector ${s.n}`), h('h1', null, s.titulo), h('p', null, s.lema))),
      s.lecciones.map((l, i) => h('section', { class: 'tarjeta' }, h('h2', null, l.titulo), h('p', null, l.resumen),
        h('ul', { class: 'claves' }, l.pasos.filter((p) => p.t === 'teoria' && p.clave).map((p) => h('li', null, rico(p.clave)))),
        leccionAbierta(s, i) && h('a', { class: 'boton secundario', href: `#/leccion/${l.id}` }, 'Abrir lección'))),
      labs.length > 0 && h('section', { class: 'tarjeta' }, h('h2', null, 'Experimentos'), h('ul', { class: 'fuentes' }, labs.map((l) => h('li', null, h('a', { href: `#/laboratorio/${l.id}` }, l.nombre), h('span', null, l.texto))))),
      utiles.length > 0 && h('section', { class: 'tarjeta' }, h('h2', null, 'Herramientas relacionadas'), h('ul', { class: 'fuentes' }, utiles.map((t) => h('li', null, h('a', { href: `#/herramientas/${t.id}` }, t.n), h('span', null, t.q))))),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Fuentes para profundizar'),
        h('ul', { class: 'fuentes' }, s.fuentes.map((f) => h('li', null, h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.nombre, icono('enlace')), h('span', null, f.nota))))),
      abierto(s) && h('a', { class: 'boton grande', href: `#/jefe/${s.id}` }, 'Ir al desafío del sector')),
  };
}
