// Tipos de ejercicio. Cada fábrica devuelve:
//   el          nodo a mostrar
//   completo()  ¿ya se puede comprobar?
//   corregir()  marca aciertos y fallos, y devuelve { ok, solucion }
import { h, rico, barajar } from './util.js';
import { crearLab } from './laboratorios.js';
import { sonar } from './sonido.js';

/** Un clic de ratón suelta el foco para que Enter pase a «Comprobar». */
const suelta = (ev) => { if (ev.detail > 0) ev.currentTarget.blur(); };

function botonOpcion(contenido, indice, alPulsar) {
  return h('button', { class: 'opcion', type: 'button', 'aria-pressed': 'false', 'data-tecla': String(indice + 1), onclick: (ev) => { sonar('toque'); alPulsar(ev); suelta(ev); } },
    h('span', { class: 'opcion-tecla', 'aria-hidden': 'true' }, indice + 1), h('span', null, rico(contenido)));
}
const marcar = (b, si) => b.setAttribute('aria-pressed', String(si));
const cerrar = (botones) => botones.forEach((b) => { b.disabled = true; });

function unaDe(opciones, alCambiar, clase = 'opciones') {
  let elegida = -1;
  const botones = opciones.map((o, i) => botonOpcion(o.texto, i, () => {
    elegida = i; botones.forEach((b, j) => marcar(b, i === j)); alCambiar();
  }));
  return {
    el: h('div', { class: clase, role: 'group', 'aria-label': 'Opciones' }, botones),
    completo: () => elegida >= 0,
    corregir() {
      cerrar(botones);
      const ok = opciones[elegida].ok;
      botones[elegida].classList.add(ok ? 'bien' : 'mal');
      if (!ok) botones[opciones.findIndex((o) => o.ok)].classList.add('era');
      return { ok, solucion: opciones.find((o) => o.ok).texto };
    },
  };
}

const TIPOS = {
  // En el contenido la primera opción es siempre la correcta; aquí se barajan.
  opcion: (paso, cambio) => unaDe(barajar(paso.o.map((texto, i) => ({ texto, ok: i === 0 }))), cambio),

  vf: (paso, cambio) => unaDe([{ texto: 'Verdadero', ok: paso.r }, { texto: 'Falso', ok: !paso.r }], cambio, 'opciones opciones-vf'),

  varias(paso, cambio) {
    const opciones = barajar([...paso.si.map((texto) => ({ texto, ok: true })), ...paso.no.map((texto) => ({ texto, ok: false }))]);
    const elegidas = new Set();
    const botones = opciones.map((o, i) => botonOpcion(o.texto, i, () => {
      elegidas.has(i) ? elegidas.delete(i) : elegidas.add(i);
      marcar(botones[i], elegidas.has(i)); cambio();
    }));
    return {
      el: h('div', { class: 'opciones opciones-varias', role: 'group', 'aria-label': 'Elige todas las correctas' }, botones),
      completo: () => elegidas.size > 0,
      corregir() {
        cerrar(botones);
        let ok = true;
        opciones.forEach((o, i) => {
          if (elegidas.has(i)) botones[i].classList.add(o.ok ? 'bien' : 'mal');
          else if (o.ok) botones[i].classList.add('era');
          if (elegidas.has(i) !== o.ok) ok = false;
        });
        return { ok, solucion: paso.si.join(' · ') };
      },
    };
  },

  pares(paso, cambio) {
    let izquierda = null, derecha = null, unidos = 0, fallos = 0;
    const ficha = (texto, par, lado) => {
      const b = h('button', { class: 'ficha', type: 'button', 'aria-pressed': 'false', onclick: () => {
        sonar('toque');
        const anterior = lado === 'i' ? izquierda : derecha;
        if (anterior) marcar(anterior.b, false);
        const actual = anterior?.b === b ? null : { b, par };
        if (actual) marcar(b, true);
        if (lado === 'i') izquierda = actual; else derecha = actual;
        if (izquierda && derecha) unir();
      } }, rico(texto));
      return b;
    };
    function unir() {
      const a = izquierda.b, b = derecha.b, ok = izquierda.par === derecha.par;
      izquierda = derecha = null;
      for (const x of [a, b]) { marcar(x, false); x.classList.add(ok ? 'unida' : 'choca'); if (ok) x.disabled = true; }
      if (ok) { unidos++; sonar('bien'); aviso.textContent = 'Pareja correcta'; cambio(); }
      else { fallos++; sonar('mal'); aviso.textContent = 'No coinciden, prueba otra'; setTimeout(() => [a, b].forEach((x) => x.classList.remove('choca')), 450); }
    }
    const aviso = h('p', { class: 'solo-lector', role: 'status' });
    const lados = paso.p.map(([a, b], i) => [ficha(a, i, 'i'), ficha(b, i, 'd')]);
    return {
      el: h('div', { class: 'pares' },
        h('div', { class: 'pares-col', role: 'group', 'aria-label': 'Conceptos' }, barajar(lados.map((l) => l[0]))),
        h('div', { class: 'pares-col', role: 'group', 'aria-label': 'Descripciones' }, barajar(lados.map((l) => l[1]))), aviso),
      completo: () => unidos === paso.p.length,
      corregir: () => ({ ok: fallos < 2, solucion: 'Repasa las parejas: hubo más de un cruce equivocado.' }),
    };
  },

  orden(paso, cambio) {
    let mezcla = barajar(paso.o);
    if (mezcla.every((t, i) => t === paso.o[i])) mezcla.reverse();
    const puesto = [];
    const salida = h('ol', { class: 'orden-salida', 'aria-label': 'Tu orden' });
    const banco = h('div', { class: 'orden-banco', role: 'group', 'aria-label': 'Pasos por colocar' });
    let cerrado = false;
    function pintar() {
      salida.replaceChildren(...paso.o.map((_, i) => h('li', { class: puesto[i] ? 'llena' : '' },
        puesto[i] ? h('button', { class: 'ficha', type: 'button', disabled: cerrado, 'aria-label': `Quitar: ${puesto[i]}`, onclick: () => { puesto.splice(i, 1); pintar(); cambio(); } }, rico(puesto[i])) : null)));
      banco.replaceChildren(...mezcla.filter((t) => !puesto.includes(t)).map((t) => h('button', { class: 'ficha', type: 'button', onclick: () => {
        sonar('toque'); puesto.push(t); pintar(); cambio(); banco.querySelector('button')?.focus({ preventScroll: true });
      } }, rico(t))));
    }
    pintar();
    return {
      el: h('div', { class: 'orden' }, salida, banco),
      completo: () => puesto.length === paso.o.length,
      corregir() {
        cerrado = true; pintar();
        const ok = puesto.every((t, i) => t === paso.o[i]);
        [...salida.children].forEach((li, i) => li.classList.add(puesto[i] === paso.o[i] ? 'bien' : 'mal'));
        return { ok, solucion: paso.o.map((t, i) => `${i + 1}. ${t}`).join('  ') };
      },
    };
  },

  completa(paso, cambio) {
    const fichas = barajar([...paso.r, ...(paso.e || [])]).map((texto) => ({ texto }));
    const huecos = paso.r.map(() => null);
    const frase = h(paso.codigo ? 'pre' : 'p', { class: `completa-frase${paso.codigo ? ' codigo' : ''}` });
    const banco = h('div', { class: 'completa-banco', role: 'group', 'aria-label': 'Palabras disponibles' });
    let nota = null;
    function pintar() {
      const trozos = paso.f.split('___');
      frase.replaceChildren(...trozos.flatMap((t, i) => {
        const nodos = [paso.codigo ? document.createTextNode(t) : rico(t)];
        if (i < huecos.length) {
          const f = huecos[i];
          nodos.push(h('button', { class: `hueco${f ? ' lleno' : ''}${nota ? (nota[i] ? ' bien' : ' mal') : ''}`, type: 'button', disabled: !f || !!nota,
            'aria-label': f ? `Hueco ${i + 1}: ${f.texto}. Pulsa para quitar` : `Hueco ${i + 1} vacío`,
            onclick: () => { huecos[i] = null; pintar(); cambio(); } }, f ? f.texto : '\u00a0'));
        }
        return nodos;
      }));
      banco.replaceChildren(...fichas.map((f) => h('button', { class: 'ficha', type: 'button', disabled: huecos.includes(f) || !!nota, onclick: () => {
        const libre = huecos.indexOf(null);
        if (libre < 0) return;
        sonar('toque'); huecos[libre] = f; pintar(); cambio();
      } }, f.texto)));
    }
    pintar();
    return {
      el: h('div', { class: 'completa' }, frase, banco),
      completo: () => !huecos.includes(null),
      corregir() {
        nota = huecos.map((f, i) => f.texto === paso.r[i]); pintar();
        return { ok: nota.every(Boolean), solucion: paso.r.join(' · ') };
      },
    };
  },

  clasifica(paso, cambio) {
    const grupos = Object.keys(paso.g);
    const items = barajar(grupos.flatMap((g) => paso.g[g].map((texto) => ({ texto, g, puesto: null }))));
    const filas = items.map((it) => {
      const botones = grupos.map((g) => h('button', { type: 'button', class: 'clasifica-boton', 'aria-pressed': 'false', onclick: (ev) => {
        sonar('toque'); it.puesto = g; botones.forEach((b, i) => marcar(b, grupos[i] === g)); cambio(); suelta(ev);
      } }, g));
      it.botones = botones;
      it.fila = h('div', { class: 'clasifica-fila', role: 'group', 'aria-label': it.texto }, h('p', null, rico(it.texto)), h('div', null, botones));
      return it.fila;
    });
    return {
      el: h('div', { class: 'clasifica' }, filas),
      completo: () => items.every((it) => it.puesto),
      corregir() {
        for (const it of items) { cerrar(it.botones); it.fila.classList.add(it.puesto === it.g ? 'bien' : 'mal'); }
        const malos = items.filter((it) => it.puesto !== it.g);
        return { ok: malos.length === 0, solucion: malos.map((it) => `${it.texto} → ${it.g}`).join(' · ') };
      },
    };
  },

  lab(paso, cambio) {
    let logrado = false;
    const el = crearLab(paso.lab, { alLograr() { if (!logrado) { logrado = true; cambio(); } } });
    return { el, completo: () => logrado, corregir: () => ({ ok: true, solucion: '' }) };
  },
};

export const crearEjercicio = (paso, alCambiar) => TIPOS[paso.t](paso, alCambiar);

export const CONSIGNA = {
  opcion: 'Elige una', vf: 'Verdadero o falso', varias: 'Elige todas las correctas', pares: 'Une las parejas',
  orden: 'Ponlo en orden', completa: 'Completa', clasifica: 'Clasifica', lab: 'Reto de laboratorio',
};
