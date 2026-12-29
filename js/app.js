// Arranque, navegación por hash y marco común de la aplicación.
import { h, plural } from './util.js';
import { icono } from './iconos.js';
import { mascota } from './mascota.js';
import { iniciarFondo, iluminar, calmar } from './cuadricula.js';
import { estado, nivel, racha, vencidas } from './estado.js';
import { cargarContenido } from './contenido.js';
import { vistaInicio } from './vistas/inicio.js';
import { vistaMapa } from './vistas/mapa.js';
import { vistaSector } from './vistas/sector.js';
import { vistaLeccion, vistaJefe, vistaRepasar } from './vistas/leccion.js';
import { vistaRepaso } from './vistas/repaso.js';
import { vistaLaboratorio } from './vistas/laboratorio.js';
import { vistaHerramientas } from './vistas/herramientas.js';
import { vistaGlosario } from './vistas/glosario.js';
import { vistaPerfil } from './vistas/perfil.js';

const RUTAS = {
  '': () => (Object.keys(estado.lecciones).length || Object.keys(estado.jefes).length ? vistaMapa() : vistaInicio()),
  mapa: vistaMapa, sector: vistaSector, leccion: vistaLeccion, jefe: vistaJefe, repasar: vistaRepasar,
  repaso: vistaRepaso, laboratorio: vistaLaboratorio, herramientas: vistaHerramientas, glosario: vistaGlosario, perfil: vistaPerfil,
};
const NAV = [['mapa', 'Mapa', 'mapa'], ['repaso', 'Repaso', 'repaso'], ['laboratorio', 'Laboratorio', 'lab'], ['herramientas', 'Herramientas', 'herramientas'], ['glosario', 'Glosario', 'glosario'], ['perfil', 'Perfil', 'perfil']];

const app = document.getElementById('app');
let limpiar = null;

function navegacion(activa) {
  const pendientes = vencidas().length;
  return h('nav', { class: 'nav', 'aria-label': 'Principal' },
    h('a', { class: 'marca', href: '#/mapa', 'aria-label': 'IA-Go, ir al mapa' }, mascota('normal', 'busto'), h('span', null, 'IA-Go')),
    h('ul', null, NAV.map(([ruta, nombre, ic]) => h('li', { class: ruta === 'perfil' && 'nav-ancho' }, h('a', { href: `#/${ruta}`, 'aria-current': ruta === activa ? 'page' : null }, icono(ic), h('span', null, nombre),
      ruta === 'repaso' && pendientes > 0 && h('b', { class: 'nav-aviso', 'aria-label': plural(pendientes, 'pregunta pendiente', 'preguntas pendientes') }, pendientes))))));
}

function tablero() {
  const n = nivel(), r = racha(), nucleos = Object.keys(estado.jefes).length;
  const dato = (clase, ic, valor, texto) => h('li', { class: clase, title: texto }, icono(ic), h('b', null, valor), h('span', { class: 'solo-lector' }, texto));
  return h('header', { class: 'tablero' },
    h('a', { class: 'tablero-nivel', href: '#/perfil', 'aria-label': `Tu perfil. Nivel ${n.n}, ${n.rango}. Faltan ${n.faltan} XP para el siguiente` }, icono('perfil'),
      h('b', null, `Nivel ${n.n}`), h('span', { class: 'riel' }, h('i', { style: `width:${n.avance * 100}%` }))),
    h('ul', null,
      dato(r ? 'es-racha' : 'es-racha apagada', 'racha', r, r === 1 ? 'día de racha' : 'días de racha'),
      dato('es-xp', 'xp', estado.xp, 'puntos de experiencia'),
      dato('es-nucleo', 'nucleo', `${nucleos}/12`, 'núcleos reunidos')));
}

function mostrar() {
  const [ruta, ...params] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const crear = RUTAS[ruta];
  const vista = crear && crear(...params);
  if (!vista) { location.replace('#/mapa'); return; }
  limpiar?.(); limpiar = vista.alSalir || null;
  calmar(true); iluminar(vista.color, vista.plano || (vista.pantalla ? 'leccion' : 'pagina'));
  document.title = vista.titulo ? `${vista.titulo} · IA-Go` : 'IA-Go: aprende inteligencia artificial';
  document.body.className = vista.pantalla ? 'pantalla' : '';
  app.replaceChildren(...(vista.pantalla ? [vista.el]
    : [navegacion(vista.nav || ruta || 'mapa'), h('div', { class: 'cuerpo' }, tablero(), h('main', { id: 'contenido', tabIndex: -1 }, vista.el))]));
  scrollTo(0, 0);
  vista.alEntrar?.();
}

export const refrescar = mostrar;

async function arrancar() {
  document.documentElement.classList.toggle('quieto', !estado.movimiento);
  iniciarFondo(document.getElementById('suelo'), document.getElementById('luces'));
  try {
    await cargarContenido();
  } catch (error) {
    console.error(error);
    const local = location.protocol === 'file:';
    app.replaceChildren(h('div', { class: 'cargando' }, mascota('ups'), h('h1', null, 'No pude cargar los cursos'),
      h('p', null, local ? 'IA-Go necesita un servidor local. Ejecuta «python servidor.py» en la carpeta del proyecto.' : 'Revisa tu conexión y vuelve a intentarlo.'),
      h('button', { class: 'boton', onclick: () => location.reload() }, 'Reintentar')));
    return;
  }
  addEventListener('hashchange', mostrar);
  mostrar();
}
arrancar();
