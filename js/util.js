// Utilidades compartidas: creación de DOM, texto enriquecido, fechas y azar.

export function h(etiqueta, props, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(props || {})) {
    if (valor == null || valor === false) continue;
    if (clave === 'class') el.className = valor;
    else if (clave === 'style') el.style.cssText = valor;
    else if (clave.startsWith('on')) el.addEventListener(clave.slice(2), valor);
    else if (clave in el && typeof valor !== 'string') el[clave] = valor;
    else el.setAttribute(clave, valor === true ? '' : valor);
  }
  agregar(el, hijos);
  return el;
}

function agregar(el, hijos) {
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo == null || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : String(hijo));
  }
}

/** Convierte una cadena SVG propia (nunca texto del usuario) en un nodo. */
export function svg(cadena) {
  const plantilla = document.createElement('template');
  plantilla.innerHTML = cadena.trim();
  return plantilla.content.firstElementChild;
}

/** Texto con **negrita** y `código`, sin interpretar HTML. */
export function rico(texto) {
  const partes = document.createDocumentFragment();
  for (const trozo of String(texto).split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (!trozo) continue;
    if (trozo.startsWith('**')) partes.append(h('strong', null, trozo.slice(2, -2)));
    else if (trozo.startsWith('`') && trozo.length > 2) partes.append(h('code', null, trozo.slice(1, -1)));
    else partes.append(trozo);
  }
  return partes;
}

export function barajar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export const limitar = (n, min, max) => Math.min(max, Math.max(min, n));
export const pct = (n) => `${Math.round(n * 100)}%`;
export const num = (n, d = 2) => n.toFixed(d).replace('.', ',').replace('-', '−');

/** Fecha local AAAA-MM-DD, con desplazamiento en días. */
export function dia(desplazamiento = 0, desde = new Date()) {
  const f = new Date(desde);
  f.setDate(f.getDate() + desplazamiento);
  const dos = (n) => String(n).padStart(2, '0');
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
}

export const sinTildes = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Animaciones apagadas, por el sistema o por el ajuste del perfil (clase `quieto`). */
export const menosMovimiento = () => document.documentElement.classList.contains('quieto') || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
