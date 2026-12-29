// Iconos de trazo propio en rejilla de 24, todos con el mismo grosor.
import { svg } from './util.js';

const TRAZOS = {
  mapa: '<path d="M5 19c4 0 3-6 7-6s3-7 7-7"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="6" r="2"/>',
  repaso: '<path d="M4 12a8 8 0 0 1 14-5l2 2"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M4 20v-5h5"/>',
  lab: '<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/>',
  glosario: '<path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h6M9 8h2"/>',
  perfil: '<path d="M8 4h8l3 3v5l-3 3H8l-3-3V7z"/><path d="M9.5 9.5h.01M14.5 9.5h.01"/><path d="M7 21c0-3 2-4 5-4s5 1 5 4"/>',
  racha: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z"/>',
  xp: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  nucleo: '<path d="M12 3l7 4.5v9L12 21l-7-4.5v-9z"/><circle cx="12" cy="12" r="3"/>',
  escudo: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  candado: '<path d="M6 11h12v9H6z"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  listo: '<path d="M5 12.5 10 17.5 19 7"/>',
  estrella: '<path d="M12 4l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  guia: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  sonido: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>',
  silencio: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 10l4 4M21 10l-4 4"/>',
  enlace: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v6H4V6h6"/>',
  calendario: '<path d="M5 6h14v14H5z"/><path d="M5 10h14M9 3v4M15 3v4"/>',
  diana: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.500"/>',
  buscar: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.500-4.500"/>',
  bombilla: '<path d="M9 17h6M10 20h4"/><path d="M12 4a6 6 0 0 0-3.500 10.800V17h7v-2.200A6 6 0 0 0 12 4z"/>',
  neurona: '<circle cx="5" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="17" cy="12" r="3.500"/><path d="M7 8l7 3M7 16l7-3"/>',
  descenso: '<path d="M4 5c2 12 5 14 8 14s6-2 8-14"/><circle cx="7.500" cy="12" r="1.500"/>',
  tokens: '<path d="M4 7h6v10H4zM12 7h3v10h-3zM17 7h3v10h-3z"/>',
  dado: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/>',
  vectores: '<path d="M5 19 18 6M12.500 6H18v5.500"/><path d="M5 19h14M5 19V5"/>',
  umbral: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  flujo: '<path d="M3 5h6v5H3zM15 5h6v5h-6zM9 15h6v5H9z"/><path d="M9 7.500h6M18 10v7.500h-3M6 10v7.500h3"/>',
  agente: '<path d="M12 4a8 8 0 1 1-7 4"/><path d="M4 4v4.500h4.500"/><circle cx="12" cy="12" r="2.500"/>',
  imagen: '<path d="M4 5h16v14H4z"/><path d="M4 16l5-5 4 4 2-2 5 5"/><circle cx="15.500" cy="9" r="1.500"/>',
  prompt: '<path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9l2 2-2 2M12.500 13H16"/>',
  descargar: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  subir: '<path d="M12 20V9M7 13l5-5 5 5M5 4h14"/>',
};

export function icono(nombre, clase = '') {
  return svg(`<svg class="icono ${clase}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre] || ''}</svg>`);
}
