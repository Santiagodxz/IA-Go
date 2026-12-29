import { h, dia, plural } from '../util.js';
import { icono } from '../iconos.js';
import { mascota } from '../mascota.js';
import { nucleo } from '../reliquias.js';
import { revisarMovimiento } from '../gpu.js';
import { revisarFondo } from '../cuadricula.js';
import { estado, nivel, racha, guardar, reiniciar, exportar, importar, LOGROS } from '../estado.js';
import { totalLecciones, sectores, superado } from '../contenido.js';
import { panelDia } from './mapa.js';
import { refrescar } from '../app.js';
import { sonar } from '../sonido.js';

const METAS = [[15, 'Tranquila'], [30, 'Normal'], [50, 'Intensa']];

function semana() {
  const dias = Array.from({ length: 7 }, (_, i) => { const f = dia(i - 6); return { f, xp: estado.dias[f]?.xp || 0 }; });
  const max = Math.max(estado.meta, ...dias.map((d) => d.xp));
  const mayor = Math.max(...dias.map((d) => d.xp)), fecha = (f, opciones) => new Date(`${f}T12:00`).toLocaleDateString('es', opciones);
  const total = dias.reduce((s, d) => s + d.xp, 0);
  // Solo se rotulan el mejor día y hoy; el resto se consulta al pasar por la barra o en la tabla.
  const barras = dias.map((d, i) => {
    const cumple = d.xp >= estado.meta, largo = fecha(d.f, { weekday: 'long', day: 'numeric', month: 'long' }), hoyMismo = i === 6;
    return h('li', { class: cumple ? 'meta' : '' },
      h('span', { class: 'semana-zona', tabIndex: 0, role: 'img', 'aria-label': `${largo}: ${d.xp} XP${cumple ? ', meta cumplida' : ''}` },
        h('span', { class: 'semana-barra', style: `height:${d.xp / max * 100}%;--i:${i}` }, d.xp > 0 && (d.xp === mayor || hoyMismo) && h('b', null, d.xp)),
        h('span', { class: 'semana-aviso', 'aria-hidden': 'true' }, h('b', null, `${d.xp} XP`), largo, cumple && h('em', null, 'Meta cumplida'))),
      h('span', { class: 'semana-dia' }, hoyMismo ? 'hoy' : fecha(d.f, { weekday: 'short' }).replace('.', '')));
  });
  return h('div', null, h('p', { class: 'nota semana-clave' }, h('span', null, `${total} XP en total`), h('span', null, h('i'), `Meta: ${estado.meta} XP`)),
    h('div', { class: 'semana' }, h('div', { class: 'semana-meta', style: `--alto:${estado.meta / max}` }), h('ol', { 'aria-label': 'XP por día' }, barras)),
    h('details', { class: 'semana-tabla' }, h('summary', null, 'Ver como tabla'), h('table', null, h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Día'), h('th', { scope: 'col' }, 'XP'))),
      h('tbody', null, dias.map((d) => h('tr', null, h('td', null, fecha(d.f, { weekday: 'long', day: 'numeric', month: 'long' })), h('td', null, d.xp)))))));
}

export function vistaPerfil() {
  const n = nivel(), hechas = Object.keys(estado.lecciones).length;
  const mensaje = h('p', { class: 'nota', role: 'status' });
  const archivo = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async () => {
    try { importar(await archivo.files[0].text()); refrescar(); } catch { mensaje.textContent = 'Ese archivo no es un progreso de IA-Go.'; }
  } });
  function descargar() {
    const url = URL.createObjectURL(new Blob([exportar()], { type: 'application/json' }));
    h('a', { href: url, download: `ia-go-progreso-${dia()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const dialogo = h('dialog', { class: 'dialogo' }, mascota('ups'), h('h2', null, '¿Borrar todo tu progreso?'), h('p', null, 'Se eliminarán XP, racha, lecciones y logros de este navegador. No se puede deshacer.'),
    h('div', null, h('button', { class: 'boton', type: 'button', onclick: () => dialogo.close() }, 'Conservar'), h('button', { class: 'boton peligro', type: 'button', onclick: () => { reiniciar(); location.hash = '#/'; } }, 'Borrar progreso')));
  const metas = h('div', { class: 'selector', role: 'group', 'aria-label': 'Meta diaria' }, METAS.map(([xp, nombre]) => h('button', { type: 'button', 'aria-pressed': String(estado.meta === xp), onclick: (ev) => {
    estado.meta = xp; guardar(); [...metas.children].forEach((b) => b.setAttribute('aria-pressed', String(b === ev.currentTarget)));
  } }, h('b', null, nombre), h('span', null, `${xp} XP al día`))));
  const sonido = h('button', { type: 'button', class: 'interruptor', role: 'switch', 'aria-checked': String(estado.sonido), onclick: () => {
    estado.sonido = !estado.sonido; guardar(); sonido.setAttribute('aria-checked', String(estado.sonido)); sonar('bien');
  } }, h('span', null, 'Efectos de sonido'), h('i'));

  const animaciones = h('button', { type: 'button', class: 'interruptor', role: 'switch', 'aria-checked': String(estado.movimiento), onclick: () => {
    estado.movimiento = !estado.movimiento; guardar(); animaciones.setAttribute('aria-checked', String(estado.movimiento));
    document.documentElement.classList.toggle('quieto', !estado.movimiento); revisarMovimiento(); revisarFondo();
  } }, h('span', null, 'Animaciones'), h('i'));
  const ganados = sectores.filter(superado).length;

  return {
    titulo: 'Perfil', nav: 'perfil',
    el: h('div', { class: 'pagina' },
      h('header', { class: 'perfil-cab' }, mascota('feliz'), h('div', null, h('h1', null, estado.nombre || 'Tu perfil'), h('p', null, `${n.rango}, nivel ${n.n}`),
        h('span', { class: 'riel' }, h('i', { style: `width:${n.avance * 100}%` })), h('small', null, `Faltan ${n.faltan} XP para el nivel ${n.n + 1}`))),
      h('ul', { class: 'cifras' }, [[estado.xp, 'XP total'], [racha(), racha() === 1 ? 'día de racha' : 'días de racha'], [estado.racha.max, 'mejor racha'], [`${hechas}/${totalLecciones()}`, 'lecciones']].map(([v, t]) => h('li', null, h('b', null, v), h('span', null, t)))),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Últimos 7 días'), semana()),
      h('section', { class: 'tarjeta abierta' }, h('h2', null, `Núcleos: ${ganados} de ${sectores.length}`),
        h('ul', { class: 'nucleos' }, sectores.map((s) => h('li', { class: superado(s) ? 'ganado' : '', style: `--c:${s.color}` }, nucleo(s.color, { ganado: superado(s) }), h('span', null, s.titulo), !superado(s) && h('span', { class: 'solo-lector' }, 'Pendiente'))))),
      h('div', { class: 'solo-movil' }, panelDia()),
      h('section', { class: 'tarjeta abierta' }, h('h2', null, `Logros: ${Object.keys(estado.logros).length} de ${LOGROS.length}`),
        h('ul', { class: 'logros' }, LOGROS.map((l) => h('li', { class: estado.logros[l.id] ? 'ganado' : '' }, h('span', { class: 'logro-icono' }, icono(l.icono)), h('b', null, l.nombre), h('span', null, l.texto), !estado.logros[l.id] && h('span', { class: 'solo-lector' }, 'Pendiente'))))),
      h('section', { class: 'tarjeta ajustes' }, h('h2', null, 'Ajustes'),
        h('label', { class: 'rotulo', for: 'nombre' }, 'Tu nombre'), h('input', { class: 'campo', id: 'nombre', type: 'text', maxlength: '24', value: estado.nombre, autocomplete: 'off', oninput: (ev) => { estado.nombre = ev.target.value.trim(); guardar(); } }),
        h('p', { class: 'rotulo' }, 'Meta diaria'), metas, sonido, animaciones),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Tus datos'), h('p', null, `Tu progreso vive solo en este navegador. Descárgalo para guardarlo o llevarlo a otro dispositivo.`),
        h('div', { class: 'lab-fila' }, h('button', { class: 'boton secundario', type: 'button', onclick: descargar }, icono('descargar'), 'Descargar progreso'), h('button', { class: 'boton secundario', type: 'button', onclick: () => archivo.click() }, icono('subir'), 'Cargar progreso'),
          h('button', { class: 'boton fantasma', type: 'button', onclick: () => dialogo.showModal() }, 'Borrar progreso')), archivo, mensaje), dialogo),
  };
}
