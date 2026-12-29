import { h, menosMovimiento } from '../util.js';
import { icono } from '../iconos.js';
import { mascota } from '../mascota.js';
import { planeta } from '../planetas.js';
import { acelerar } from '../cuadricula.js';
import { sectores, totalLecciones } from '../contenido.js';
import { LABS } from '../laboratorios.js';

export function vistaInicio() {
  const primera = sectores[0].lecciones[0].id;
  const despegar = () => { acelerar(900); setTimeout(() => { location.hash = `#/leccion/${primera}`; }, 700); };
  const escena = h('div', { class: 'portada-escena' }, planeta('redes', '#22DDF5', 'portada-planeta'), planeta('rag', '#FFA23F', 'portada-luna'), mascota('feliz', 'flota'));
  // El planeta, la luna y los ojos de Go siguen al puntero con distinta profundidad.
  const seguir = (ev) => {
    if (menosMovimiento() || ev.pointerType === 'touch') return;
    escena.style.setProperty('--mx', (ev.clientX / innerWidth - .5).toFixed(3)); escena.style.setProperty('--my', (ev.clientY / innerHeight - .5).toFixed(3));
  };
  addEventListener('pointermove', seguir, { passive: true });
  return {
    pantalla: true, plano: 'portada', alSalir: () => removeEventListener('pointermove', seguir),
    el: h('main', { class: 'inicio' },
      h('section', { class: 'portada' },
        h('div', { class: 'portada-texto' },
          h('p', { class: 'portada-marca' }, 'IA-Go'),
          h('h1', null, 'Entiende la IA. Después, constrúyela.'),
          h('p', { class: 'portada-bajada' }, 'Una ruta de lecciones cortas que empieza en «¿qué es un modelo?» y termina contigo armando RAG, agentes y automatizaciones.'),
          h('div', { class: 'portada-botones' },
            h('button', { class: 'boton grande', type: 'button', onclick: despegar }, 'Despegar'),
            h('a', { class: 'boton fantasma grande', href: '#/mapa' }, 'Ver el mapa')),
          h('p', { class: 'portada-nota' }, 'Gratis y sin cuenta. Tu progreso se guarda en este navegador.')),
        escena),
      h('section', { class: 'portada-ruta', 'aria-labelledby': 'ruta-titulo' },
        h('h2', { id: 'ruta-titulo' }, `${sectores.length} sectores, ${totalLecciones()} lecciones, ${LABS.length} laboratorios`),
        h('ol', null, sectores.map((s) => h('li', { style: `--c:${s.color}` }, planeta(s.motivo, s.color), h('div', null, h('b', null, s.titulo), h('span', null, s.lema)))))),
      h('footer', { class: 'portada-pie' }, h('button', { class: 'boton grande', type: 'button', onclick: despegar }, 'Empezar la primera lección', icono('flecha')))),
  };
}
