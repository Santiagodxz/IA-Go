import { h, svg, menosMovimiento, plural } from '../util.js';
import { icono } from '../iconos.js';
import { mascota } from '../mascota.js';
import { planeta } from '../planetas.js';
import { estado, hoy, misiones, vencidas, PREMIO_MISION } from '../estado.js';
import { sectores, abierto, superado, hecha, leccionAbierta, siguiente } from '../contenido.js';

const ALTO = 152, ANCHO = 360;
const CURVA = [0, 62, 88, 62, 0];

function ruta(sector, actual) {
  const lado = sector.n % 2 ? 1 : -1;
  const centros = CURVA.map((x, i) => [ANCHO / 2 + x * lado, i * ALTO + 46]);
  const listas = sector.lecciones.map((l) => hecha(l.id) || superado(sector));
  const tramo = (i) => { const [x1, y1] = centros[i], [x2, y2] = centros[i + 1], m = (y1 + y2) / 2; return `<path class="${listas[i] ? 'hecho' : ''}" d="M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}"/>`; };
  const esActual = (id) => actual?.id === id;

  const nodos = sector.lecciones.map((l, i) => {
    const disponible = leccionAbierta(sector, i), lista = listas[i], ahora = esActual(l.id);
    const clase = `nodo${lista ? ' hecho' : ''}${ahora ? ' ahora' : ''}${disponible ? '' : ' cerrado'}`;
    const cara = [h('span', { class: 'nodo-cara' }, icono(!disponible ? 'candado' : lista ? (estado.lecciones[l.id]?.perfecta ? 'estrella' : 'listo') : 'play')), h('span', { class: 'nodo-nombre' }, l.titulo)];
    const estilo = `left:${centros[i][0] / ANCHO * 100}%;top:${i * ALTO}px`;
    const marca = ahora && h('span', { class: 'nodo-globo', 'aria-hidden': 'true' }, 'Sigue aquí');
    return h('li', { style: estilo, class: clase }, marca, disponible
      ? h('a', { href: `#/leccion/${l.id}`, 'aria-label': `Lección ${i + 1}: ${l.titulo}${lista ? ', completada' : ''}` }, cara)
      : h('span', { class: 'nodo-inerte', 'aria-label': `Lección ${i + 1}: ${l.titulo}, bloqueada`, role: 'img' }, cara));
  });
  const libre = abierto(sector), ganado = superado(sector);
  const caraJefe = [h('span', { class: 'nodo-cara' }, icono(libre ? 'nucleo' : 'candado')), h('span', { class: 'nodo-nombre' }, ganado ? 'Núcleo conseguido' : 'Desafío del sector')];
  nodos.push(h('li', { class: `nodo jefe${ganado ? ' hecho' : ''}${esActual(sector.id) ? ' ahora' : ''}${libre ? '' : ' cerrado'}`, style: `left:${centros[4][0] / ANCHO * 100}%;top:${4 * ALTO}px` },
    esActual(sector.id) && h('span', { class: 'nodo-globo', 'aria-hidden': 'true' }, 'Sigue aquí'),
    libre ? h('a', { href: `#/jefe/${sector.id}`, 'aria-label': `Desafío: ${sector.jefe.titulo}${ganado ? ', superado' : ''}` }, caraJefe) : h('span', { class: 'nodo-inerte', role: 'img', 'aria-label': 'Desafío bloqueado' }, caraJefe)));

  return h('div', { class: 'ruta', style: `height:${5 * ALTO}px` },
    svg(`<svg class="ruta-linea" viewBox="0 0 ${ANCHO} ${5 * ALTO}" preserveAspectRatio="none" aria-hidden="true">${[0, 1, 2, 3].map(tramo).join('')}</svg>`),
    h('div', { class: `ruta-planeta ${lado > 0 ? 'izq' : 'der'}`, 'aria-hidden': 'true' }, planeta(sector.motivo, sector.color), actual?.sector === sector && mascota('feliz', 'flota')),
    h('ol', null, nodos));
}

function bloqueSector(sector, actual) {
  const libre = abierto(sector), hechas = sector.lecciones.filter((l) => hecha(l.id) || superado(sector)).length;
  return h('section', { class: `sector${libre ? '' : ' bloqueado'}`, style: `--c:${sector.color}`, id: `s-${sector.id}`, 'aria-labelledby': `t-${sector.id}` },
    h('header', { class: 'sector-cab' },
      h('div', null,
        h('p', { class: 'sector-num' }, `Sector ${sector.n}`, libre && h('span', null, superado(sector) ? 'superado' : `${hechas} de ${sector.lecciones.length} lecciones`)),
        h('h2', { id: `t-${sector.id}` }, sector.titulo), h('p', null, sector.lema)),
      h('a', { class: 'sector-guia', href: `#/sector/${sector.id}`, 'aria-label': `Guía del sector ${sector.titulo}` }, icono('guia'), h('span', null, 'Guía'))),
    ruta(sector, actual),
    !libre && h('p', { class: 'sector-cerrado' }, icono('candado'), `Se abre al superar el desafío de «${sectores[sector.n - 2].titulo}». Si ya dominas ese tema, ve directo al desafío.`));
}

export function panelDia() {
  const d = hoy(), avance = Math.min(1, d.xp / estado.meta), pendientes = vencidas().length;
  return h('aside', { class: 'panel', 'aria-label': 'Tu día' },
    h('section', { class: 'tarjeta dia' },
      svg(`<svg viewBox="0 0 80 80" role="img" aria-label="${d.xp} de ${estado.meta} XP hoy"><path class="dia-fondo" pathLength="100" d="M26 6h28l20 20v28L54 74H26L6 54V26z"/><path class="dia-avance" pathLength="100" stroke-dasharray="${avance * 100} 100" d="M40 6h14l20 20v28L54 74H26L6 54V26L26 6h14"/></svg>`),
      h('div', null, h('h2', null, avance >= 1 ? 'Meta cumplida' : 'Meta de hoy'), h('p', null, `${d.xp} de ${estado.meta} XP`))),
    h('section', { class: 'tarjeta' }, h('h2', null, 'Misiones de hoy'),
      h('ul', { class: 'misiones' }, misiones().map((m) => h('li', { class: m.lista ? 'lista' : '' }, icono(m.lista ? 'listo' : m.icono),
        h('div', null, h('span', null, m.texto), h('span', { class: 'riel' }, h('i', { style: `width:${m.hecho / m.total * 100}%` }))),
        h('small', null, m.lista ? 'Lista' : `+${PREMIO_MISION} XP`))))),
    h('section', { class: 'tarjeta' }, h('h2', null, 'Repaso'),
      h('p', null, pendientes ? `Tienes ${plural(pendientes, 'pregunta', 'preguntas')} por reforzar.` : 'Las preguntas que falles aparecerán aquí para que las refuerces a tiempo.'),
      pendientes > 0 && h('a', { class: 'boton secundario', href: '#/repasar' }, 'Repasar ahora')));
}

export function vistaMapa() {
  const actual = siguiente();
  const el = h('div', { class: 'con-panel' },
    h('div', { class: 'mapa' }, h('h1', { class: 'solo-lector' }, 'Mapa de la ruta'), sectores.map((s) => bloqueSector(s, actual)),
      h('p', { class: 'mapa-fin' }, actual ? 'Más allá de aquí, construyes tú.' : 'Completaste la ruta. Vuelve cuando quieras para repasar o practicar en el laboratorio.')),
    panelDia());
  return {
    el, nav: 'mapa', titulo: 'Mapa',
    alEntrar() {
      if (Object.keys(estado.lecciones).length === 0) return;
      el.querySelector('.nodo.ahora')?.scrollIntoView({ block: 'center', behavior: menosMovimiento() ? 'auto' : 'smooth' });
    },
  };
}
