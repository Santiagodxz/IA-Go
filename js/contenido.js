// Carga los sectores (contenido/sectores/*.json) y responde preguntas sobre la ruta.
import { estado } from './estado.js';

export let sectores = [];
export let glosario = [];
export let usos = [];            // grupos de herramientas: automatizar, investigar…
export let herramientas = [];
export let revisado = '';
const lecciones = new Map();   // id -> { leccion, sector, indice }

export async function cargarContenido() {
  const pedir = async (ruta) => {
    const r = await fetch(`contenido/${ruta}`);
    if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
    return r.json();
  };
  const [indice, terminos, utiles] = await Promise.all([pedir('indice.json'), pedir('glosario.json'), pedir('herramientas.json')]);
  sectores = await Promise.all(indice.sectores.map((archivo) => pedir(`sectores/${archivo}`)));
  glosario = terminos;
  ({ usos, revisado } = utiles);
  herramientas = usos.flatMap((uso) => uso.herramientas.map((t) => Object.assign(t, { uso, s: t.s || uso.s })));
  sectores.forEach((sector, n) => {
    sector.n = n + 1;
    sector.lecciones.forEach((leccion, indice) => lecciones.set(leccion.id, { leccion, sector, indice }));
  });
}

export const buscarLeccion = (id) => lecciones.get(id);
export const buscarSector = (id) => sectores.find((s) => s.id === id);
export const totalLecciones = () => lecciones.size;

export const hecha = (id) => !!estado.lecciones[id];
export const superado = (sector) => !!estado.jefes[sector.id];
/** Un sector se abre al superar el desafío del anterior. */
export const abierto = (sector) => sector.n === 1 || superado(sectores[sector.n - 2]) || superado(sector);
/** Dentro del sector las lecciones van en orden; superar su desafío las abre todas. */
export const leccionAbierta = (sector, i) => abierto(sector) && (i === 0 || superado(sector) || hecha(sector.lecciones[i - 1].id) || hecha(sector.lecciones[i].id));

/** Lo siguiente que toca: { tipo, sector, id } o null si se completó todo. */
export function siguiente() {
  for (const sector of sectores) {
    if (superado(sector)) continue;
    if (!abierto(sector)) return null;
    const l = sector.lecciones.find((x) => !hecha(x.id));
    return l ? { tipo: 'leccion', sector, id: l.id, titulo: l.titulo } : { tipo: 'jefe', sector, id: sector.id, titulo: sector.jefe.titulo };
  }
  return null;
}

const esPregunta = (paso) => paso.t !== 'teoria' && paso.t !== 'lab';

/** Preguntas identificadas como «u01-l1:4» o «u01-jefe:2». */
export function pregunta(id) {
  const [origen, i] = id.split(':');
  const paso = origen.endsWith('-jefe')
    ? buscarSector(origen.slice(0, -5))?.jefe.preguntas[i]
    : buscarLeccion(origen)?.leccion.pasos[i];
  return paso && esPregunta(paso) ? { id, paso } : null;
}

export function preguntasVistas() {
  const ids = [];
  for (const { leccion } of lecciones.values()) {
    if (hecha(leccion.id)) leccion.pasos.forEach((p, i) => esPregunta(p) && ids.push(`${leccion.id}:${i}`));
  }
  return ids;
}
