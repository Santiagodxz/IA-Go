import { h } from '../util.js';
import { icono } from '../iconos.js';
import { LABS, crearLab } from '../laboratorios.js';
import { estado, registrar } from '../estado.js';
import { buscarSector } from '../contenido.js';
import { sonar } from '../sonido.js';

export function vistaLaboratorio(id) {
  if (id) return vistaLab(LABS.find((l) => l.id === id));
  const orden = LABS.map((l) => ({ ...l, s: buscarSector(l.sector) })).sort((a, b) => a.s.n - b.s.n);
  return {
    titulo: 'Laboratorio', nav: 'laboratorio',
    el: h('div', { class: 'pagina' },
      h('header', { class: 'pagina-cab' }, h('h1', null, 'Laboratorio'), h('p', null, 'Toca las piezas por dentro. Todos los experimentos están abiertos, sin importar en qué sector vayas.')),
      h('ul', { class: 'labs' }, orden.map((l) => h('li', { style: `--c:${l.s.color}` }, h('a', { href: `#/laboratorio/${l.id}` },
        h('span', { class: 'labs-icono' }, icono(l.icono)), h('div', null, h('h2', null, l.nombre), h('p', null, l.texto), h('small', null, `Sector ${l.s.n}: ${l.s.titulo}`)),
        estado.labs[l.id] && h('span', { class: 'labs-hecho' }, icono('listo'), 'Superado')))))),
  };
}

function vistaLab(lab) {
  if (!lab) return null;
  const s = buscarSector(lab.sector);
  const premio = h('p', { class: `lab-premio${estado.labs[lab.id] ? ' listo' : ''}`, role: 'status' }, icono(estado.labs[lab.id] ? 'listo' : 'diana'), h('span', null, estado.labs[lab.id] ? `Reto superado: ${lab.reto}` : lab.reto));
  let avisado = !!estado.labs[lab.id];
  function alLograr() {
    if (avisado) return;
    avisado = true; sonar('fin');
    const r = registrar({ tipo: 'lab', id: lab.id });
    premio.classList.add('listo');
    premio.replaceChildren(icono('listo'), h('span', null, `¡Reto superado! +${r.xp} XP`));
  }
  return {
    titulo: lab.nombre, nav: 'laboratorio', color: s.color,
    el: h('div', { class: 'pagina pagina-lab', style: `--c:${s.color}` },
      h('a', { class: 'volver', href: '#/laboratorio' }, icono('atras'), 'Laboratorio'),
      h('header', { class: 'pagina-cab' }, h('h1', null, lab.nombre), h('p', null, lab.texto)),
      premio, crearLab(lab.id, { alLograr, libre: true }),
      h('p', { class: 'nota' }, 'Este experimento acompaña al sector ', h('a', { href: `#/sector/${s.id}` }, s.titulo), '.')),
  };
}
