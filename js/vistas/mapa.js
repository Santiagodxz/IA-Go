import { h, svg, plural } from '../util.js';
import { icono } from '../iconos.js';
import { mascota } from '../mascota.js';
import { planeta } from '../planetas.js';
import { nucleo } from '../reliquias.js';
import { iluminar } from '../cuadricula.js';
import { estado, hoy, misiones, vencidas, PREMIO_MISION } from '../estado.js';
import { sectores, abierto, superado, hecha, leccionAbierta, siguiente } from '../contenido.js';

const ALTO = 152, ANCHO = 360;
const CURVA = [0, 62, 88, 62, 0];
const orbita = () => svg('<svg class="nodo-orbita" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55"/></svg>');

function ruta(sector, actual) {
  const lado = sector.n % 2 ? 1 : -1;
  const centros = CURVA.map((x, i) => [ANCHO / 2 + x * lado, i * ALTO + 38]);
  const listas = sector.lecciones.map((l) => hecha(l.id) || superado(sector));
  // Como una estela: recta, giro de 45 grados con la esquina redonda, y recta.
  const tramo = (i) => {
    const [x1, y1] = centros[i], [x2, y2] = centros[i + 1], dx = x2 - x1, q = Math.sign(dx) * 12, m = (y1 + y2) / 2 + 14, a = m - Math.abs(dx) / 2, b = m + Math.abs(dx) / 2;
    const d = `M${x1} ${y1}V${a - 16}Q${x1} ${a} ${x1 + q} ${a + 12}L${x2 - q} ${b - 12}Q${x2} ${b} ${x2} ${b + 16}V${y2}`;
    return listas[i] ? ['halo', 'hecho', 'filo', 'pulso'].map((c) => `<path class="${c}" d="${d}"/>`).join('') : `<path d="${d}"/>`;
  };
  const esActual = (id) => actual?.id === id;

  const nodos = sector.lecciones.map((l, i) => {
    const disponible = leccionAbierta(sector, i), lista = listas[i], ahora = esActual(l.id);
    const clase = `nodo${lista ? ' hecho' : ''}${ahora ? ' ahora' : ''}${disponible ? '' : ' cerrado'}`;
    const cara = [h('span', { class: 'nodo-cara' }, icono(!disponible ? 'candado' : lista ? (estado.lecciones[l.id]?.perfecta ? 'estrella' : 'listo') : 'play')), h('span', { class: 'nodo-nombre' }, l.titulo)];
    const estilo = `left:${centros[i][0] / ANCHO * 100}%;top:${i * ALTO}px`;
    const marca = ahora && h('span', { class: 'nodo-globo', 'aria-hidden': 'true' }, 'Sigue aquí');
    return h('li', { style: estilo, class: clase }, ahora && orbita(), marca, disponible
      ? h('a', { href: `#/leccion/${l.id}`, 'aria-label': `Lección ${i + 1}: ${l.titulo}${lista ? ', completada' : ''}` }, cara)
      : h('span', { class: 'nodo-inerte', 'aria-label': `Lección ${i + 1}: ${l.titulo}, bloqueada`, role: 'img' }, cara));
  });
  const libre = abierto(sector), ganado = superado(sector);
  const caraJefe = [h('span', { class: 'nodo-cara' }, libre ? nucleo(sector.color) : icono('candado')), h('span', { class: 'nodo-nombre' }, ganado ? 'Núcleo conseguido' : 'Desafío del sector')];
  nodos.push(h('li', { class: `nodo jefe${ganado ? ' hecho' : ''}${esActual(sector.id) ? ' ahora' : ''}${libre ? '' : ' cerrado'}`, style: `left:${centros[4][0] / ANCHO * 100}%;top:${4 * ALTO}px` },
    esActual(sector.id) && orbita(), esActual(sector.id) && h('span', { class: 'nodo-globo', 'aria-hidden': 'true' }, 'Sigue aquí'),
    libre ? h('a', { href: `#/jefe/${sector.id}`, 'aria-label': `Desafío: ${sector.jefe.titulo}${ganado ? ', superado' : ''}` }, caraJefe) : h('span', { class: 'nodo-inerte', role: 'img', 'aria-label': 'Desafío bloqueado' }, caraJefe)));

  return h('div', { class: 'ruta', style: `height:${5 * ALTO}px` },
    svg(`<svg class="ruta-linea" viewBox="0 0 ${ANCHO} ${5 * ALTO}" preserveAspectRatio="none" aria-hidden="true">${[0, 1, 2, 3].map(tramo).join('')}</svg>`),
    h('div', { class: `ruta-planeta ${lado > 0 ? 'izq' : 'der'}`, 'aria-hidden': 'true' }, planeta(sector.motivo, sector.color, '', { oculto: !libre }), actual?.sector === sector && mascota('feliz', 'flota')),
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
      svg(`<svg viewBox="0 0 80 80" role="img" aria-label="${d.xp} de ${estado.meta} XP hoy"><circle class="dia-fondo" cx="40" cy="40" r="34"/>${avance ? `<circle class="dia-avance" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="${avance * 100} 100" transform="rotate(-90 40 40)"/>` : ''}</svg>`),
      h('div', null, h('h2', null, avance >= 1 ? 'Meta cumplida' : 'Meta de hoy'), h('p', null, `${d.xp} de ${estado.meta} XP`))),
    h('section', { class: 'tarjeta' }, h('h2', null, 'Misiones de hoy'),
      h('ul', { class: 'misiones' }, misiones().map((m) => h('li', { class: m.lista ? 'lista' : '' }, icono(m.lista ? 'listo' : m.icono),
        h('div', null, h('span', null, m.texto), h('span', { class: 'riel' }, h('i', { style: `width:${m.hecho / m.total * 100}%` }))),
        h('small', null, m.lista ? 'Lista' : `+${PREMIO_MISION} XP`))))),
    pendientes > 0 && h('section', { class: 'tarjeta' }, h('h2', null, 'Repaso'),
      h('p', null, `Tienes ${plural(pendientes, 'pregunta', 'preguntas')} por reforzar.`),
      h('a', { class: 'boton secundario', href: '#/repasar' }, 'Repasar ahora')));
}

export function vistaMapa() {
  const actual = siguiente();
  const el = h('div', { class: 'con-panel' },
    h('div', { class: 'mapa' }, h('h1', { class: 'solo-lector' }, 'Mapa de la ruta'), sectores.map((s) => bloqueSector(s, actual)),
      h('p', { class: 'mapa-fin' }, actual ? 'Más allá de aquí, construyes tú.' : 'Completaste la ruta. Vuelve cuando quieras para repasar o practicar en el laboratorio.')),
    panelDia());
  // El fondo toma el color del sector que está en el centro de la pantalla.
  const vigia = new IntersectionObserver((entradas) => entradas.forEach((e) => e.isIntersecting && iluminar(e.target.style.getPropertyValue('--c'))), { rootMargin: '-45% 0px -45% 0px' });
  el.querySelectorAll('.sector').forEach((s) => vigia.observe(s));
  return {
    el, nav: 'mapa', titulo: 'Mapa', color: (actual?.sector || sectores[0]).color, alSalir: () => vigia.disconnect(),
    alEntrar() {
      if (Object.keys(estado.lecciones).length === 0) return;
      const nodo = el.querySelector('.nodo.ahora'), sector = nodo?.closest('.sector');
      if (!nodo) return;
      // Si el título del sector y la lección caben juntos, se enseñan los dos; si no, manda la lección.
      const caben = nodo.getBoundingClientRect().bottom - sector.getBoundingClientRect().top < innerHeight * .72;
      (caben ? sector : nodo).scrollIntoView({ block: caben ? 'start' : 'center' });   // de golpe: al entrar no hay nada que seguir con la vista
    },
  };
}
