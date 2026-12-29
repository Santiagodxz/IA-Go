// Go, el copiloto. Un solo dibujo con distintos ánimos.
import { svg } from './util.js';

const OJOS = {
  normal: '<circle cx="46" cy="52" r="6"/><circle cx="74" cy="52" r="6"/>',
  feliz: '<path d="M39 55q7-10 14 0M67 55q7-10 14 0" fill="none" stroke-width="5" stroke-linecap="round"/>',
  piensa: '<circle cx="49" cy="48" r="6"/><circle cx="77" cy="48" r="6"/>',
  ups: '<path d="M40 54l12-7M80 54l-12-7" fill="none" stroke-width="5" stroke-linecap="round"/>',
};
const BOCAS = {
  normal: '<path d="M54 65h12"/>',
  feliz: '<path d="M52 63q8 9 16 0"/>',
  piensa: '<path d="M58 66h8"/>',
  ups: '<path d="M53 68q7-7 14 0"/>',
};

export function mascota(animo = 'normal', clase = '') {
  return svg(`
  <svg class="mascota ${clase}" viewBox="0 0 120 140" aria-hidden="true">
    <path class="mascota-fuego" d="M50 118h20l-10 20z" fill="#FF9A4D"/>
    <path d="M60 22V10" stroke="#C78A00" stroke-width="4"/>
    <path d="M55 3h10l4 4v5l-4 4H55l-4-4V7z" fill="${animo === 'ups' ? '#FF7A6B' : '#8DEBFF'}"/>
    <path d="M12 46h10v20H12l-5-5V51zM98 46h10l5 5v10l-5 5H98z" fill="#C78A00"/>
    <path d="M34 22h52l16 16v32L86 86H34L18 70V38z" fill="#FFC53D"/>
    <path d="M34 22h52l16 16v6H18v-6z" fill="#FFDC85"/>
    <path d="M38 34h44l9 9v23l-9 9H38l-9-9V43z" fill="#06303C"/>
    <g fill="#8DEBFF" stroke="#8DEBFF" stroke-width="0">${OJOS[animo] || OJOS.normal}</g>
    <g fill="none" stroke="#8DEBFF" stroke-width="4" stroke-linecap="round">${BOCAS[animo] || BOCAS.normal}</g>
    <path d="M42 90h36l6 8-8 20H44l-8-20z" fill="#ECFBFF"/>
    <path d="M52 98h16l3 4-3 8H52l-3-8z" fill="#FFC53D"/>
    <path d="M36 96 24 ${animo === 'feliz' ? 84 : 106}M84 96l12 ${animo === 'feliz' ? -12 : 10}" stroke="#ECFBFF" stroke-width="7" stroke-linecap="round"/>
  </svg>`);
}
