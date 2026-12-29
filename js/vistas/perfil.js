import { h, dia, plural } from '../util.js';
import { icono } from '../iconos.js';
import { mascota } from '../mascota.js';
import { estado, nivel, racha, guardar, reiniciar, exportar, importar, LOGROS } from '../estado.js';
import { totalLecciones } from '../contenido.js';
import { panelDia } from './mapa.js';
import { refrescar } from '../app.js';
import { sonar } from '../sonido.js';

const METAS = [[15, 'Tranquila'], [30, 'Normal'], [50, 'Intensa']];

function semana() {
  const dias = Array.from({ length: 7 }, (_, i) => { const f = dia(i - 6); return { f, xp: estado.dias[f]?.xp || 0 }; });
  const max = Math.max(estado.meta, ...dias.map((d) => d.xp));
  return h('ol', { class: 'semana', 'aria-label': 'XP de los últimos 7 días' }, dias.map((d) => {
    const nombre = new Date(`${d.f}T12:00`).toLocaleDateString('es', { weekday: 'short' }).replace('.', '');
    return h('li', { class: d.xp >= estado.meta ? 'meta' : '' }, h('b', null, d.xp || ''), h('span', { class: 'semana-riel' }, h('i', { style: `height:${d.xp / max * 100}%` })), h('span', null, nombre));
  }));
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

  return {
    titulo: 'Perfil', nav: 'perfil',
    el: h('div', { class: 'pagina' },
      h('header', { class: 'perfil-cab' }, mascota('feliz'), h('div', null, h('h1', null, estado.nombre || 'Tu perfil'), h('p', null, `${n.rango}, nivel ${n.n}`),
        h('span', { class: 'riel' }, h('i', { style: `width:${n.avance * 100}%` })), h('small', null, `Faltan ${n.faltan} XP para el nivel ${n.n + 1}`))),
      h('ul', { class: 'cifras' }, [[estado.xp, 'XP total'], [racha(), racha() === 1 ? 'día de racha' : 'días de racha'], [estado.racha.max, 'mejor racha'], [`${hechas}/${totalLecciones()}`, 'lecciones']].map(([v, t]) => h('li', null, h('b', null, v), h('span', null, t)))),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Últimos 7 días'), semana()),
      h('div', { class: 'solo-movil' }, panelDia()),
      h('section', { class: 'tarjeta' }, h('h2', null, `Logros: ${Object.keys(estado.logros).length} de ${LOGROS.length}`),
        h('ul', { class: 'logros' }, LOGROS.map((l) => h('li', { class: estado.logros[l.id] ? 'ganado' : '' }, h('span', { class: 'logro-icono' }, icono(l.icono)), h('b', null, l.nombre), h('span', null, l.texto), !estado.logros[l.id] && h('span', { class: 'solo-lector' }, 'Pendiente'))))),
      h('section', { class: 'tarjeta ajustes' }, h('h2', null, 'Ajustes'),
        h('label', { class: 'rotulo', for: 'nombre' }, 'Tu nombre'), h('input', { class: 'campo', id: 'nombre', type: 'text', maxlength: '24', value: estado.nombre, autocomplete: 'off', oninput: (ev) => { estado.nombre = ev.target.value.trim(); guardar(); } }),
        h('p', { class: 'rotulo' }, 'Meta diaria'), metas, sonido),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Tus datos'), h('p', null, `Tu progreso vive solo en este navegador. Descárgalo para guardarlo o llevarlo a otro dispositivo.`),
        h('div', { class: 'lab-fila' }, h('button', { class: 'boton secundario', type: 'button', onclick: descargar }, icono('descargar'), 'Descargar progreso'), h('button', { class: 'boton secundario', type: 'button', onclick: () => archivo.click() }, icono('subir'), 'Cargar progreso'),
          h('button', { class: 'boton fantasma', type: 'button', onclick: () => dialogo.showModal() }, 'Borrar progreso')), archivo, mensaje), dialogo),
  };
}
