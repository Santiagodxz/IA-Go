// Piezas de los desafíos: los núcleos que se coleccionan y el guardián que los protege.
import { h, svg } from './util.js';

/** Hexágono de esquinas redondas. */
const HEXA = 'M50 7.5a7 7 0 0 0-4 1L15 26.5a7 7 0 0 0-3.5 6V69.5a7 7 0 0 0 3.5 6L46 93.5a7 7 0 0 0 8 0L85 75.5a7 7 0 0 0 3.5-6V32.5a7 7 0 0 0-3.5-6L54 8.5a7 7 0 0 0-4-1z';

let serie = 0;
/** Núcleo del sector, igual al que Go lleva en el pecho. Sin conseguir, queda solo la silueta apagada. */
export function nucleo(color, { ganado = true, clase = '' } = {}) {
  const k = `nu${++serie}`;
  return svg(ganado ? `<svg class="nucleo ${clase}" viewBox="-14 -12 128 126" aria-hidden="true">
      <defs><radialGradient id="${k}h"><stop offset=".3" stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
      <radialGradient id="${k}c"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
      <circle class="nucleo-halo" cx="50" cy="51" r="62" fill="url(#${k}h)"/>
      <path d="${HEXA}" fill="#010409" stroke="${color}" stroke-width="9" stroke-opacity=".35"/><path d="${HEXA}" fill="none" stroke="${color}" stroke-width="4"/><path d="${HEXA}" fill="none" stroke="#fff" stroke-width="1.2"/>
      <path d="${HEXA}" fill="none" stroke="${color}" stroke-width="2" transform="translate(50 51) scale(.68) translate(-50 -51)" opacity=".75"/>
      <circle cx="50" cy="51" r="22" fill="url(#${k}c)"/><circle cx="50" cy="51" r="9" fill="#fff"/>
    </svg>` : `<svg class="nucleo vacio ${clase}" viewBox="-14 -12 128 126" aria-hidden="true"><path d="${HEXA}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`);
}

/**
 * Guardián de un desafío: cada pregunta gasta un segmento de su anillo.
 * resolver(true) rompe el segmento; resolver(false) hace que ataque.
 */
export function crearGuardian({ color, total, nombre }) {
  const paso = 360 / total, hueco = Math.min(12, paso * .32), polar = (r, g) => { const a = (g - 90) * Math.PI / 180; return `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`; };
  const arco = (i) => { const a = i * paso + hueco / 2, b = (i + 1) * paso - hueco / 2, m = ((i + .5) * paso - 90) * Math.PI / 180;
    return `<path class="guardian-seg" style="--dx:${(Math.cos(m) * 26).toFixed(1)}px;--dy:${(Math.sin(m) * 26).toFixed(1)}px" d="M${polar(88, a)}A88 88 0 0 1 ${polar(88, b)}"/>`; };
  const k = `gu${++serie}`;
  const dibujo = svg(`<svg viewBox="-6 -6 212 212" aria-hidden="true">
    <defs><radialGradient id="${k}h"><stop offset=".3" stop-color="${color}" stop-opacity=".5"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
      <radialGradient id="${k}m"><stop offset=".55" stop-color="#010409"/><stop offset="1" stop-color="${color}" stop-opacity=".28"/></radialGradient>
      <radialGradient id="${k}i"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="var(--ojo)"/><stop offset="1" stop-color="var(--ojo)" stop-opacity="0"/></radialGradient></defs>
    <circle cx="100" cy="100" r="104" fill="url(#${k}h)"/>
    <g stroke="${color}">${Array.from({ length: total }, (_, i) => arco(i)).join('')}</g>
    <g class="guardian-cuerpo">
      <circle cx="100" cy="100" r="64" fill="#010409"/><circle cx="100" cy="100" r="64" fill="url(#${k}m)" stroke="${color}" stroke-width="3"/><circle cx="100" cy="100" r="64" fill="none" stroke="#fff" stroke-width="1" opacity=".8"/>
      <circle cx="100" cy="100" r="46" fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="58 14.3" stroke-linecap="round" opacity=".8"/>
      <g class="guardian-ojo"><circle cx="100" cy="100" r="32" fill="#010409" stroke="var(--ojo)" stroke-width="2"/><circle class="guardian-iris" cx="100" cy="100" r="21" fill="url(#${k}i)"/></g>
      <path class="guardian-parpado" d="M66 78q34-20 68 0l-6 10q-28-12-56 0z" fill="#041219" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
    </g></svg>`);
  const segmentos = [...dibujo.querySelectorAll('.guardian-seg')], cuenta = h('b', null, `${total} preguntas`);
  const el = h('div', { class: 'guardian' }, dibujo, h('div', null, h('span', null, nombre), cuenta));
  let gastados = 0;
  return {
    el,
    resolver(ok) {
      segmentos[gastados++]?.classList.add(ok ? 'roto' : 'gastado');
      const quedan = total - gastados;
      cuenta.textContent = quedan ? `${quedan === 1 ? 'Queda' : 'Quedan'} ${quedan} de ${total}` : 'Anillo agotado';
      el.classList.remove('golpe', 'ataque'); void el.offsetWidth;   // reinicia la animación
      el.classList.add(ok ? 'golpe' : 'ataque');
    },
  };
}
