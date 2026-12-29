// Iconos de trazo propio en rejilla de 24, todos con el mismo grosor.
import { svg } from './util.js';

const TRAZOS = {
  mapa: '<path d="M5 19c4 0 3-6 7-6s3-7 7-7"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="6" r="2"/>',
  repaso: '<path d="M4 12a8 8 0 0 1 14-5l2 2"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M4 20v-5h5"/>',
  lab: '<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/>',
  herramientas: '<path d="M9 8V6.500A2.500 2.500 0 0 1 11.500 4h1A2.500 2.500 0 0 1 15 6.500V8"/><rect x="3.500" y="8" width="17" height="12" rx="3.500"/><path d="M3.500 13.500h6M14.500 13.500h6"/><circle cx="12" cy="13.500" r="2.500"/>',
  glosario: '<path d="M8 4h6.500L19 8.500V17a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/><path d="M9 12h6M9 16h4"/>',
  perfil: '<rect x="5" y="4" width="14" height="10.500" rx="5"/><path d="M9.500 9.200h.01M14.500 9.200h.01"/><path d="M7 21c0-2.500 2-4 5-4s5 1.500 5 4"/>',
  racha: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z"/>',
  xp: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  nucleo: '<path d="M10.700 3.800a2.600 2.600 0 0 1 2.600 0l4.400 2.500A2.600 2.600 0 0 1 19 8.600v6.800a2.600 2.600 0 0 1-1.300 2.300l-4.400 2.500a2.600 2.600 0 0 1-2.600 0l-4.400-2.500A2.600 2.600 0 0 1 5 15.400V8.600a2.600 2.600 0 0 1 1.300-2.300z"/><circle cx="12" cy="12" r="2.800"/>',
  escudo: '<path d="M12 3.500c2 1.500 4.500 2.300 7 2.500v5c0 5-3 8-7 10-4-2-7-5-7-10V6c2.500-.2 5-1 7-2.500z"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  candado: '<rect x="5.500" y="10.500" width="13" height="10" rx="3.500"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',
  listo: '<path d="M5 12.5 10 17.5 19 7"/>',
  estrella: '<path d="M12 4l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z"/>',
  play: '<path d="M8.500 6.700v10.600a1 1 0 0 0 1.500.900l8.700-5.300a1 1 0 0 0 0-1.800L10 5.800a1 1 0 0 0-1.500.900z"/>',
  guia: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  sonido: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>',
  silencio: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 10l4 4M21 10l-4 4"/>',
  enlace: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v3a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h3"/>',
  calendario: '<rect x="4.500" y="5.500" width="15" height="15" rx="4"/><path d="M4.500 10.500h15M9 3v4M15 3v4"/>',
  diana: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.500"/>',
  buscar: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.500-4.500"/>',
  bombilla: '<path d="M9 17h6M10 20h4"/><path d="M12 4a6 6 0 0 0-3.500 10.800V17h7v-2.200A6 6 0 0 0 12 4z"/>',
  neurona: '<circle cx="5" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="17" cy="12" r="3.500"/><path d="M7 8l7 3M7 16l7-3"/>',
  descenso: '<path d="M4 5c2 12 5 14 8 14s6-2 8-14"/><circle cx="7.500" cy="12" r="1.500"/>',
  tokens: '<rect x="3.500" y="7" width="7" height="10" rx="2.500"/><rect x="13" y="7" width="3" height="10" rx="1.500"/><rect x="18.500" y="7" width="3" height="10" rx="1.500"/>',
  dado: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/>',
  vectores: '<path d="M5 19 18 6M12.500 6H18v5.500"/><path d="M5 19h14M5 19V5"/>',
  umbral: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  flujo: '<rect x="3" y="4.500" width="6" height="6" rx="2.200"/><rect x="15" y="4.500" width="6" height="6" rx="2.200"/><rect x="9" y="14.500" width="6" height="6" rx="2.200"/><path d="M9 7.500h6M18 10.500V15a2.500 2.500 0 0 1-2.500 2.500H15M6 10.500V15a2.500 2.500 0 0 0 2.500 2.500H9"/>',
  agente: '<path d="M12 4a8 8 0 1 1-7 4"/><path d="M4 4v4.500h4.500"/><circle cx="12" cy="12" r="2.500"/>',
  imagen: '<rect x="3.500" y="4.500" width="17" height="15" rx="4"/><path d="M4 16l4.500-4.500 4 4 2-2 5.500 5"/><circle cx="15.500" cy="9" r="1.500"/>',
  prompt: '<path d="M7 4.500h10a3.500 3.500 0 0 1 3.500 3.500v5a3.500 3.500 0 0 1-3.500 3.500h-6.500l-4.500 4v-4.200A3.500 3.500 0 0 1 3.500 13V8A3.500 3.500 0 0 1 7 4.500z"/><path d="M8.500 8.500l2 2-2 2M13 12.500h3"/>',
  descargar: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  subir: '<path d="M12 20V9M7 13l5-5 5 5M5 4h14"/>',
};

export function icono(nombre, clase = '') {
  return svg(`<svg class="icono ${clase}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre] || ''}</svg>`);
}
