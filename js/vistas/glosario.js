import { h, rico, sinTildes, plural } from '../util.js';
import { icono } from '../iconos.js';
import { glosario, buscarSector } from '../contenido.js';

export function vistaGlosario() {
  const orden = [...glosario].sort((a, b) => a.t.localeCompare(b.t, 'es'));
  const lista = h('dl', { class: 'terminos' }), cuenta = h('p', { class: 'nota', role: 'status' });
  function filtrar(texto = '') {
    const q = sinTildes(texto.trim());
    const vistos = orden.filter((g) => !q || sinTildes(`${g.t} ${g.en || ''} ${g.d}`).includes(q));
    cuenta.textContent = vistos.length ? plural(vistos.length, 'término', 'términos') : `No hay resultados para «${texto}». Prueba con otra palabra o con su nombre en inglés.`;
    lista.replaceChildren(...vistos.map((g) => {
      const s = buscarSector(g.s);
      return h('div', { style: `--c:${s.color}` }, h('dt', null, g.t, g.en && h('span', { lang: 'en' }, g.en)), h('dd', null, rico(g.d), h('a', { href: `#/sector/${s.id}` }, s.titulo)));
    }));
  }
  filtrar();
  return {
    titulo: 'Glosario', nav: 'glosario',
    el: h('div', { class: 'pagina' }, h('header', { class: 'pagina-cab' }, h('h1', null, 'Glosario'), h('p', null, 'El vocabulario de la IA, en una frase cada término.')),
      h('label', { class: 'buscador' }, icono('buscar'), h('span', { class: 'solo-lector' }, 'Buscar un término'), h('input', { type: 'search', placeholder: 'Buscar: token, vector, agente…', oninput: (ev) => filtrar(ev.target.value) })), cuenta, lista),
  };
}
