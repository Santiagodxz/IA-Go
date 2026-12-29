import { h, plural, dia } from '../util.js';
import { mascota } from '../mascota.js';
import { estado, vencidas } from '../estado.js';
import { pregunta, preguntasVistas, buscarLeccion, buscarSector } from '../contenido.js';

export function vistaRepaso() {
  const listas = vencidas().filter(pregunta), futuras = Object.entries(estado.repaso).filter(([id, r]) => r.vence > dia() && pregunta(id));
  const hayPractica = preguntasVistas().length > 0;
  const porTema = new Map();
  for (const id of listas) {
    const origen = id.split(':')[0];
    const s = origen.endsWith('-jefe') ? buscarSector(origen.slice(0, -5)) : buscarLeccion(origen).sector;
    porTema.set(s, (porTema.get(s) || 0) + 1);
  }
  return {
    titulo: 'Repaso', nav: 'repaso',
    el: h('div', { class: 'pagina' },
      h('header', { class: 'pagina-cab' }, h('h1', null, 'Repaso'), h('p', null, 'Lo que fallas vuelve a los 1, 3 y 7 días. Así pasa de «me suena» a «lo sé».')),
      h('section', { class: 'tarjeta repaso-principal' }, mascota(listas.length ? 'piensa' : 'feliz'),
        h('div', null,
          h('h2', null, listas.length ? `${plural(listas.length, 'pregunta lista', 'preguntas listas')} para hoy` : hayPractica ? 'Estás al día' : 'Todavía no hay nada que repasar'),
          h('p', null, listas.length ? 'Sesiones de hasta 10 preguntas.' : hayPractica ? 'Si quieres más, haz una mezcla al azar de las lecciones que ya completaste.' : 'Termina tu primera lección y vuelve por aquí.'),
          listas.length || hayPractica ? h('a', { class: 'boton', href: '#/repasar' }, listas.length ? 'Empezar repaso' : 'Mezcla al azar') : h('a', { class: 'boton', href: '#/mapa' }, 'Ir al mapa'))),
      porTema.size > 0 && h('section', { class: 'tarjeta' }, h('h2', null, 'Por reforzar'), h('ul', { class: 'temas' }, [...porTema].map(([s, n]) => h('li', { style: `--c:${s.color}` }, h('a', { href: `#/sector/${s.id}` }, s.titulo), h('b', null, n))))),
      futuras.length > 0 && h('p', { class: 'nota' }, `${plural(futuras.length, 'pregunta más volverá', 'preguntas más volverán')} en los próximos días.`)),
  };
}
