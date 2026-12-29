import { h, rico, sinTildes, plural } from '../util.js';
import { icono } from '../iconos.js';
import { herramientas, usos, revisado, buscarSector } from '../contenido.js';

// Al volver de una ficha se conserva la búsqueda; al entrar desde el menú se empieza de cero.
let filtro = { texto: '', gratis: false }, enFicha = false, lista = '#/herramientas';

/** «Power Automate» → «PA», «n8n» → «n8». Se usa en lugar de los logotipos de cada marca. */
function sigla(nombre) {
  const palabras = nombre.split(' ').filter((p) => /^[A-Z]/.test(p));
  return palabras.length > 1 ? palabras[0][0] + palabras[1][0] : nombre.slice(0, 2);
}

const disco = (t) => h('span', { class: 'util-disco', 'aria-hidden': 'true' }, sigla(t.n));
const antes = (t) => t.antes && h('small', { class: 'util-antes' }, `Antes ${t.antes}`);
const color = (t) => `--c:${buscarSector(t.s).color}`;

function tarjeta(t) {
  return h('li', { style: color(t) }, h('a', { href: `#/herramientas/${t.id}` }, disco(t),
    h('div', null, h('h3', null, t.n), antes(t), h('p', null, t.q), h('small', { class: 'util-datos' }, h('span', null, t.costo), h('span', null, t.nivel)))));
}

function cualElijo(uso) {
  return h('div', { class: 'tarjeta util-elige' }, h('h3', null, '¿Cuál elijo?'),
    h('ul', null, uso.herramientas.map((t) => h('li', null, h('span', null, `Si ${t.si}`), h('a', { href: `#/herramientas/${t.id}` }, t.n)))));
}

export function vistaHerramientas(id = '') {
  const elegida = herramientas.find((t) => t.id === id);
  if (elegida) return vistaFicha(elegida);
  if (id && !usos.some((u) => u.id === id)) return null;

  if (!enFicha) filtro = { texto: '', gratis: false };
  enFicha = false;
  let uso = id;
  const grupos = h('div', { class: 'util-grupos' }), cuenta = h('p', { class: 'nota', role: 'status' });

  function filtrar() {
    const q = sinTildes(filtro.texto.trim());
    const pasa = (t) => (!filtro.gratis || t.gratis) && (!q || sinTildes([t.n, t.antes, t.q, t.si, t.ej, ...t.para, t.uso.t].join(' ')).includes(q));
    let total = 0;
    grupos.replaceChildren(...usos.filter((u) => !uso || u.id === uso).map((u) => {
      const vistas = u.herramientas.filter(pasa);
      total += vistas.length;
      return vistas.length > 0 && h('section', null, h('h2', null, u.t), h('p', null, u.d), uso && !q && !filtro.gratis && cualElijo(u), h('ul', { class: 'utiles' }, vistas.map(tarjeta)));
    }).filter(Boolean));
    cuenta.textContent = total ? plural(total, 'herramienta', 'herramientas')
      : `No hay resultados${q ? ` para «${filtro.texto.trim()}»` : ''}. Prueba con otra palabra o quita los filtros.`;
  }

  function elegir(nuevo) {
    uso = nuevo; lista = `#/herramientas${uso && `/${uso}`}`;
    history.replaceState(null, '', lista);
    for (const b of botones) b.setAttribute('aria-pressed', b.dataset.uso === uso);
    filtrar();
  }

  const botones = [{ id: '', t: 'Todas' }, ...usos].map((u) => h('button', { type: 'button', class: 'filtro', 'data-uso': u.id, 'aria-pressed': String(u.id === uso), onclick: () => elegir(u.id) }, u.t));
  const gratis = h('button', { type: 'button', class: 'interruptor util-gratis', role: 'switch', 'aria-checked': String(filtro.gratis), onclick: () => {
    filtro.gratis = !filtro.gratis; gratis.setAttribute('aria-checked', filtro.gratis); filtrar();
  } }, h('span', null, 'Con opción gratis'), h('i'));

  lista = `#/herramientas${uso && `/${uso}`}`;
  filtrar();
  return {
    titulo: 'Herramientas', nav: 'herramientas',
    alEntrar: () => botones.find((b) => b.dataset.uso === uso).scrollIntoView({ block: 'nearest', inline: 'center' }),
    el: h('div', { class: 'pagina pagina-utiles' },
      h('header', { class: 'pagina-cab' }, h('h1', null, 'Herramientas de IA'), h('p', null, 'Qué hace cada una, para qué sirve en el trabajo y cuándo conviene elegirla.')),
      h('label', { class: 'buscador' }, icono('buscar'), h('span', { class: 'solo-lector' }, 'Buscar una herramienta o una tarea'),
        h('input', { type: 'search', value: filtro.texto, placeholder: 'Buscar: n8n, factura, reunión…', oninput: (ev) => { filtro.texto = ev.target.value; filtrar(); } })),
      h('div', { class: 'filtros', role: 'group', 'aria-label': 'Filtrar por uso' }, botones),
      h('div', { class: 'util-barra' }, cuenta, gratis),
      grupos,
      h('p', { class: 'nota util-pie' }, `Información revisada en ${revisado}. Los nombres, precios y funciones cambian: confírmalos en el sitio oficial. IA-Go no tiene relación con estas marcas.`)),
  };
}

function vistaFicha(t) {
  enFicha = true;
  const s = buscarSector(t.s), otras = t.uso.herramientas.filter((o) => o !== t);
  const parte = (titulo, ...hijos) => h('section', { class: 'tarjeta' }, h('h2', null, titulo), hijos);
  return {
    titulo: t.n, nav: 'herramientas', color: s.color,
    el: h('div', { class: 'pagina util-ficha', style: color(t) },
      h('a', { class: 'volver', href: lista }, icono('atras'), 'Herramientas'),
      h('header', { class: 'util-cab' }, disco(t), h('div', null, h('h1', null, t.n), antes(t))),
      h('p', { class: 'util-que' }, t.q),
      h('ul', { class: 'util-rasgos', 'aria-label': 'En resumen' }, [t.uso.t, t.costo, t.nivel].map((x) => h('li', null, x))),
      parte('Para qué sirve', h('ul', { class: 'claves' }, t.para.map((x) => h('li', null, x)))),
      parte('Un ejemplo en el trabajo', h('p', null, t.ej)),
      h('div', { class: 'util-par' }, parte('Elígela si…', h('p', null, rico(`${t.si}.`))), parte('Cuánto cuesta', h('p', null, t.precio))),
      h('section', { class: 'tarjeta util-ojo' }, h('h2', null, 'Ten en cuenta'), h('p', null, rico(t.ojo))),
      h('div', { class: 'util-ir' }, h('a', { class: 'boton', href: t.url, target: '_blank', rel: 'noopener' }, 'Ir al sitio oficial', icono('enlace')),
        h('a', { class: 'boton fantasma', href: `#/sector/${s.id}` }, `Aprende la base: ${s.titulo}`)),
      h('p', { class: 'nota' }, 'Antes de subir datos del trabajo, pregunta si tu empresa permite usarla. No escribas contraseñas ni datos de clientes en una cuenta personal.'),
      h('section', { class: 'util-otras' }, h('h2', null, `También en ${t.uso.t}`), h('ul', { class: 'utiles' }, otras.map(tarjeta))),
      h('p', { class: 'nota util-pie' }, `Información revisada en ${revisado}.`)),
  };
}
