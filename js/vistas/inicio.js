import { h } from '../util.js';
import { icono } from '../iconos.js';
import { mascota } from '../mascota.js';
import { planeta } from '../planetas.js';
import { hipervelocidad } from '../estrellas.js';
import { sectores, totalLecciones } from '../contenido.js';
import { LABS } from '../laboratorios.js';

export function vistaInicio() {
  const primera = sectores[0].lecciones[0].id;
  const despegar = () => { hipervelocidad(900); setTimeout(() => { location.hash = `#/leccion/${primera}`; }, 700); };
  return {
    pantalla: true,
    el: h('main', { class: 'inicio' },
      h('section', { class: 'portada' },
        h('div', { class: 'portada-texto' },
          h('p', { class: 'portada-marca' }, 'IA-Go'),
          h('h1', null, 'Entiende la IA. Después, constrúyela.'),
          h('p', { class: 'portada-bajada' }, 'Una ruta de lecciones cortas que empieza en «¿qué es un modelo?» y termina contigo armando RAG, agentes y automatizaciones.'),
          h('div', { class: 'portada-botones' },
            h('button', { class: 'boton grande', type: 'button', onclick: despegar }, 'Despegar'),
            h('a', { class: 'boton fantasma grande', href: '#/mapa' }, 'Ver el mapa')),
          h('p', { class: 'portada-nota' }, 'Gratis y sin cuenta. Tu progreso se guarda en este navegador.')),
        h('div', { class: 'portada-escena' }, planeta('redes', '#FF7A6B', 'portada-planeta'), planeta('rag', '#7DB0FF', 'portada-luna'), mascota('feliz', 'flota'))),
      h('section', { class: 'portada-ruta', 'aria-labelledby': 'ruta-titulo' },
        h('h2', { id: 'ruta-titulo' }, `${sectores.length} sectores, ${totalLecciones()} lecciones, ${LABS.length} laboratorios`),
        h('ol', null, sectores.map((s) => h('li', { style: `--c:${s.color}` }, planeta(s.motivo, s.color), h('div', null, h('b', null, s.titulo), h('span', null, s.lema)))))),
      h('footer', { class: 'portada-pie' }, h('button', { class: 'boton grande', type: 'button', onclick: despegar }, 'Empezar la primera lección', icono('flecha')))),
  };
}
