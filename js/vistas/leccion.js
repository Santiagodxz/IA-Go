// Reproductor de lecciones, desafíos y repasos.
import { h, rico, barajar, plural, menosMovimiento } from '../util.js';
import { icono } from '../iconos.js';
import { mascota } from '../mascota.js';
import { planeta } from '../planetas.js';
import { sonar } from '../sonido.js';
import { acelerar, estallido, iluminar } from '../cuadricula.js';
import { nucleo, crearGuardian } from '../reliquias.js';
import { figura } from '../figuras.js';
import { crearEjercicio, CONSIGNA } from '../ejercicios.js';
import { LABS } from '../laboratorios.js';
import { estado, registrar, anotarFallo, anotarRepaso, vencidas } from '../estado.js';
import { buscarLeccion, buscarSector, leccionAbierta, abierto, pregunta, preguntasVistas, sectores } from '../contenido.js';

const ELOGIOS = ['¡Correcto!', '¡Eso es!', '¡Bien visto!', '¡Exacto!', '¡Señal clara!'];
const VIDAS = 3;

/**
 * modo: 'leccion' (lo fallado vuelve al final), 'jefe' (3 escudos) o 'repaso'.
 * alTerminar({ aciertos, total, fallos, saltados }) devuelve el nodo con el resultado.
 */
function reproductor({ pasos, modo, color, motivo, nombre, salida = '#/mapa', gana = color, alTerminar }) {
  const total = pasos.length, preguntas = pasos.filter(({ paso }) => paso.t !== 'teoria' && paso.t !== 'lab').length;
  const cola = [...pasos], fallados = new Set(), saltados = new Set();
  let hechos = 0, escudos = VIDAS, racha = 0, ejercicio = null, fase = 'ver', terminado = false;

  const celdas = pasos.map(() => h('i'));
  const barra = h('div', { class: 'avance', role: 'progressbar', 'aria-label': 'Avance', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': '0' }, celdas);
  const vidas = modo === 'jefe' && h('div', { class: 'escudos', role: 'img' });
  const guardian = modo === 'jefe' && crearGuardian({ color, total, nombre });
  const zona = h('div', { class: 'paso' });
  const aviso = h('div', { class: 'respuesta', role: 'status' });
  const principal = h('button', { class: 'boton grande', type: 'button', onclick: avanzar }, 'Continuar');
  const saltar = h('button', { class: 'boton fantasma', type: 'button', onclick: () => { saltados.add(cola.shift().paso.lab); hechos++; siguiente(); } }, 'Saltar reto');
  const pie = h('footer', { class: 'leccion-pie' }, h('div', null, aviso, h('div', { class: 'leccion-botones' }, saltar, principal)));
  const dialogo = h('dialog', { class: 'dialogo' }, mascota('ups'), h('h2', null, '¿Salir ahora?'), h('p', null, 'Perderás el avance de esta sesión.'),
    h('div', null, h('button', { class: 'boton', type: 'button', onclick: () => dialogo.close() }, 'Seguir aquí'), h('button', { class: 'boton fantasma', type: 'button', onclick: () => { location.hash = salida; } }, 'Salir')));
  const el = h('div', { class: `leccion modo-${modo}`, style: `--c:${color}` }, planeta(motivo, color, 'leccion-planeta', { fijo: innerWidth < 1024 }),
    h('header', { class: 'leccion-cab' }, h('button', { class: 'boton-icono', type: 'button', 'aria-label': 'Salir', onclick: () => (hechos && !terminado ? dialogo.showModal() : (location.hash = salida)) }, icono('cerrar')), barra, vidas),
    h('main', null, guardian && guardian.el, zona), pie, dialogo);

  function pintarVidas() {
    if (!vidas) return;
    vidas.setAttribute('aria-label', plural(escudos, 'escudo', 'escudos'));
    vidas.replaceChildren(...Array.from({ length: VIDAS }, (_, i) => icono('escudo', i < escudos ? 'vivo' : 'roto')));
  }

  function siguiente() {
    celdas.forEach((c, i) => c.classList.toggle('lleno', i < hechos));
    barra.setAttribute('aria-valuenow', String(hechos));
    pie.className = 'leccion-pie'; aviso.replaceChildren();
    if (!cola.length) return terminar(true);
    const { paso, id } = cola[0];
    fase = paso.t === 'teoria' ? 'teoria' : 'responder';
    saltar.hidden = paso.t !== 'lab';
    const titulo = h('h1', { tabIndex: -1 }, rico(paso.t === 'teoria' ? paso.h : paso.q));
    if (paso.t === 'teoria') {
      ejercicio = null;
      zona.replaceChildren(h('article', { class: 'teoria' }, titulo, paso.p.map((p) => h('p', null, rico(p))), paso.fig && figura(paso.fig),
        paso.clave && h('p', { class: 'clave' }, icono('bombilla'), h('span', null, rico(paso.clave)))));
      principal.textContent = 'Continuar'; principal.disabled = false;
    } else {
      ejercicio = crearEjercicio(paso, () => { if (fase === 'responder') principal.disabled = !ejercicio.completo(); });
      const lab = paso.t === 'lab' && LABS.find((l) => l.id === paso.lab);
      zona.replaceChildren(h('section', { class: 'ejercicio' },
        h('p', { class: 'consigna' }, fallados.has(id) && modo !== 'jefe' ? 'Otra vez, sin prisa' : CONSIGNA[paso.t]), titulo, lab && h('p', { class: 'lab-reto' }, icono('diana'), h('span', null, lab.reto)), ejercicio.el));
      principal.textContent = paso.t === 'lab' ? 'Continuar' : 'Comprobar'; principal.disabled = !ejercicio.completo();
    }
    zona.firstChild.classList.add('entra');
    zona.scrollTop = 0; scrollTo(0, 0);
    titulo.focus({ preventScroll: true });
  }

  function avanzar() {
    if (fase === 'teoria') { cola.shift(); hechos++; return siguiente(); }
    if (fase === 'continuar') return modo === 'jefe' && escudos === 0 ? terminar(false) : siguiente();
    if (fase !== 'responder' || !ejercicio.completo()) return;

    const actual = cola.shift(), { paso, id } = actual;
    const { ok, solucion } = ejercicio.corregir();
    fase = 'continuar'; saltar.hidden = true;
    if (guardian) guardian.resolver(ok);
    if (ok) {
      racha++; hechos++; sonar('bien');
      if (modo === 'repaso' && !fallados.has(id)) anotarRepaso(id, true);
    } else {
      racha = 0; sonar('mal'); navigator.vibrate?.(60);
      if (!fallados.has(id)) { fallados.add(id); modo === 'repaso' ? anotarRepaso(id, false) : anotarFallo(id); }
      if (modo === 'jefe') { escudos--; hechos++; pintarVidas(); } else cola.push(actual);
    }
    celdas.forEach((c, i) => c.classList.toggle('lleno', i < hechos));
    pie.className = `leccion-pie ${ok ? 'bien' : 'mal'}`;
    const titulo = ok ? (racha >= 3 ? `¡${racha} seguidas!` : ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)]) : 'Casi. Mira esto:';
    aviso.replaceChildren(mascota(ok ? 'feliz' : 'ups'), h('div', null, h('b', null, titulo), !ok && solucion && h('p', { class: 'solucion' }, rico(solucion)), paso.x && h('p', null, rico(paso.x))));
    principal.textContent = 'Continuar'; principal.disabled = false;
    principal.focus({ preventScroll: true });
  }

  function terminar(exito) {
    terminado = true; ejercicio = null; fase = 'fin'; pie.remove(); vidas && vidas.remove(); guardian && guardian.el.remove();
    sonar(exito ? 'fin' : 'derrota');
    iluminar(exito ? gana : color, 'final'); if (exito) acelerar();
    const resultado = alTerminar({ exito, aciertos: preguntas - fallados.size, total: preguntas, fallos: fallados.size, saltados });
    zona.replaceChildren(resultado); scrollTo(0, 0);
    if (exito) estallido(resultado.querySelector('.nucleo, .mascota'), color);
    resultado.querySelector('h1')?.focus({ preventScroll: true });
  }

  function teclas(ev) {
    if (terminado || dialogo.open || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const enCampo = ev.target.closest?.('input, select, textarea');
    if (ev.key === 'Enter' && !enCampo && !ev.target.closest?.('button, a') && !principal.disabled) { ev.preventDefault(); avanzar(); }
    if (/^[1-9]$/.test(ev.key) && !enCampo && fase === 'responder') zona.querySelector(`[data-tecla="${ev.key}"]`)?.click();
  }
  document.addEventListener('keydown', teclas);
  pintarVidas(); siguiente();
  return { pantalla: true, titulo: nombre, color, el, alSalir: () => document.removeEventListener('keydown', teclas) };
}

/** Cuenta hacia arriba una cifra como «+15» o «92%» sin perder su prefijo ni su sufijo. */
function contar(texto) {
  const [, antes, numero, despues] = String(texto).match(/^(\D*)(\d+)(.*)$/) || [], el = h('b', null, texto);
  if (!numero || menosMovimiento()) return el;
  const inicio = performance.now() + 350;
  const paso = (t) => {
    const k = Math.min(1, Math.max(0, (t - inicio) / 800));
    el.textContent = `${antes}${Math.round(numero * (1 - (1 - k) ** 3))}${despues}`;
    if (k < 1) requestAnimationFrame(paso);
  };
  el.textContent = `${antes}0${despues}`; requestAnimationFrame(paso);
  setTimeout(() => { el.textContent = texto; }, 1400);   // valor final garantizado aunque la pestaña esté oculta
  return el;
}

function resultado({ animo = 'celebra', trofeo, titulo, texto, cifras = [], premio, acciones }) {
  const novedades = premio ? [
    premio.nivel && ['xp', `Nivel ${premio.nivel.n}: ${premio.nivel.rango}`, 'Subiste de nivel'],
    premio.rachaNueva && ['racha', plural(premio.rachaNueva, 'día de racha', 'días de racha'), premio.rachaNueva === 1 ? 'Vuelve mañana para mantenerla' : 'Sigue así'],
    ...premio.misiones.map((m) => ['diana', m.texto, 'Misión cumplida, +5 XP']),
    ...premio.logros.map((l) => [l.icono, l.nombre, l.texto]),
  ].filter(Boolean) : [];
  return h('section', { class: 'resultado entra' }, trofeo ? h('div', { class: 'trofeo' }, trofeo, mascota(animo, 'flota')) : mascota(animo, 'flota'), h('h1', { tabIndex: -1 }, titulo), h('p', null, texto),
    cifras.length > 0 && h('ul', { class: 'cifras' }, cifras.map(([valor, rotulo]) => h('li', null, contar(valor), h('span', null, rotulo)))),
    novedades.length > 0 && h('ul', { class: 'novedades' }, novedades.map(([ic, a, b], i) => h('li', { style: `--i:${i}` }, icono(ic), h('div', null, h('b', null, a), h('span', null, b))))),
    h('div', { class: 'resultado-acciones' }, acciones.map(([t, href, clase = '']) => h('a', { class: `boton grande ${clase}`, href }, t))));
}
const precision = ({ aciertos, total }) => (total ? `${Math.round(aciertos / total * 100)}%` : '100%');

export function vistaLeccion(id) {
  const dato = buscarLeccion(id);
  if (!dato || !leccionAbierta(dato.sector, dato.indice)) return null;
  const { leccion, sector, indice } = dato, proxima = sector.lecciones[indice + 1];
  return reproductor({
    pasos: leccion.pasos.map((paso, i) => ({ paso, id: `${id}:${i}` })), modo: 'leccion', color: sector.color, motivo: sector.motivo, nombre: leccion.titulo,
    alTerminar(r) {
      const premio = registrar({ tipo: 'leccion', id, perfecta: r.fallos === 0 });
      for (const p of leccion.pasos) if (p.t === 'lab' && !r.saltados.has(p.lab)) sumar(premio, registrar({ tipo: 'lab', id: p.lab }));
      return resultado({
        titulo: r.fallos === 0 ? 'Lección perfecta' : 'Lección completada', texto: leccion.resumen, premio,
        cifras: [[`+${premio.xp}`, 'XP'], [precision(r), 'a la primera']],
        acciones: [proxima ? ['Siguiente lección', `#/leccion/${proxima.id}`] : ['Ir al desafío', `#/jefe/${sector.id}`], ['Volver al mapa', '#/mapa', 'fantasma']],
      });
    },
  });
}
function sumar(a, b) { a.xp += b.xp; a.misiones.push(...b.misiones); a.logros.push(...b.logros); a.nivel ||= b.nivel; }

export function vistaJefe(id) {
  const sector = buscarSector(id);
  if (!sector || !abierto(sector)) return null;
  const proximo = sectores[sector.n];
  return reproductor({
    pasos: barajar(sector.jefe.preguntas.map((paso, i) => ({ paso, id: `${id}-jefe:${i}` }))), modo: 'jefe', color: '#FFA23F', gana: sector.color, motivo: sector.motivo, nombre: sector.jefe.titulo,
    alTerminar(r) {
      if (!r.exito) {
        return resultado({ animo: 'ups', titulo: 'Escudos agotados', texto: 'Lo que fallaste ya está en tu repaso. Refuérzalo y vuelve a intentarlo.',
          acciones: [['Repasar lo fallado', '#/repasar'], ['Volver al mapa', '#/mapa', 'fantasma']] });
      }
      const premio = registrar({ tipo: 'jefe', id });
      return resultado({
        titulo: 'Núcleo conseguido', trofeo: nucleo(sector.color), premio, texto: proximo ? `Superaste «${sector.jefe.titulo}». Se abrió el sector ${proximo.n}: ${proximo.titulo}.` : 'Reuniste los 12 núcleos. Ya tienes el mapa completo de la IA: ahora toca construir.',
        cifras: [[`+${premio.xp}`, 'XP'], [precision(r), 'de acierto'], [`${Object.keys(estado.jefes).length}/12`, 'núcleos']],
        acciones: [['Volver al mapa', '#/mapa']],
      });
    },
  });
}

export function vistaRepasar() {
  const pendientes = barajar(vencidas().map(pregunta).filter(Boolean));
  const pasos = (pendientes.length ? pendientes : barajar(preguntasVistas()).map(pregunta).filter(Boolean)).slice(0, 10);
  if (!pasos.length) { location.replace('#/repaso'); return { el: h('div') }; }
  return reproductor({
    pasos, modo: 'repaso', color: '#6EEEFF', motivo: 'embeddings', nombre: 'Repaso', salida: '#/repaso',
    alTerminar(r) {
      const premio = registrar({ tipo: 'repaso' }), quedan = vencidas().length;
      return resultado({
        titulo: 'Memoria reforzada', premio, texto: 'Las preguntas que acertaste volverán en unos días, cuando estés a punto de olvidarlas.',
        cifras: [[`+${premio.xp}`, 'XP'], [precision(r), 'a la primera']],
        acciones: [quedan ? ['Seguir repasando', '#/repaso'] : ['Volver al mapa', '#/mapa'], ...(quedan ? [['Volver al mapa', '#/mapa', 'fantasma']] : [])],
      });
    },
  });
}
