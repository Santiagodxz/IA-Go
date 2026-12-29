// Progreso del estudiante. Vive en localStorage de este navegador, sin cuentas ni servidor.
import { dia } from './util.js';

const CLAVE = 'ia-go:v1';
const inicial = () => ({
  version: 1, nombre: '', meta: 30, sonido: true, movimiento: true, xp: 0,
  lecciones: {},          // id -> { veces, perfecta }
  jefes: {},              // id de sector -> fecha en que se superó
  labs: {},               // id de laboratorio -> true
  repaso: {},             // id de pregunta -> { caja, vence }
  dias: {},               // fecha -> { xp, lecciones, repasos, perfectas, labs, misiones }
  racha: { n: 0, max: 0, ultimo: null },
  logros: {},             // id -> fecha
});

export let estado = cargar();

function cargar() {
  try { return normalizar(JSON.parse(localStorage.getItem(CLAVE))); } catch { return inicial(); }
}

function normalizar(dato) {
  const base = inicial();
  if (!dato || typeof dato !== 'object' || dato.version !== 1) return base;
  for (const [clave, defecto] of Object.entries(base)) {
    const valor = dato[clave];
    const esObjeto = typeof defecto === 'object';
    if (typeof valor !== typeof defecto || (esObjeto && (valor === null || Array.isArray(valor)))) continue;
    base[clave] = esObjeto ? { ...defecto, ...valor } : valor;
  }
  return base;
}

export function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { /* modo privado o sin espacio */ }
}

export function reiniciar() { estado = inicial(); guardar(); }
export const exportar = () => JSON.stringify(estado, null, 2);
export function importar(texto) {
  const dato = JSON.parse(texto);
  if (dato?.version !== 1 || typeof dato.lecciones !== 'object') throw new Error('No es un progreso de IA-Go');
  estado = normalizar(dato); guardar();
}

// ---------- niveles ----------
const totalNivel = (n) => 20 * n * (n - 1);          // XP acumulada para alcanzar el nivel n
const RANGOS = [[1, 'Cadete'], [2, 'Tripulante'], [4, 'Piloto'], [6, 'Navegante'], [8, 'Comandante'], [10, 'Leyenda estelar']];
export function nivel(xp = estado.xp) {
  let n = 1;
  while (xp >= totalNivel(n + 1)) n++;
  const desde = totalNivel(n), hasta = totalNivel(n + 1);
  return { n, rango: RANGOS.findLast(([min]) => n >= min)[1], avance: (xp - desde) / (hasta - desde), faltan: hasta - xp };
}

// ---------- día, racha y misiones ----------
const diaVacio = () => ({ xp: 0, lecciones: 0, repasos: 0, perfectas: 0, labs: 0, misiones: {} });
export const hoy = () => ({ ...diaVacio(), ...estado.dias[dia()] });
export function racha() {
  const { ultimo, n } = estado.racha;
  return ultimo === dia() || ultimo === dia(-1) ? n : 0;
}

const MISIONES = [
  { id: 'xp', texto: () => `Gana ${estado.meta} XP`, campo: 'xp', total: () => estado.meta, icono: 'xp' },
  { id: 'dos', texto: () => 'Completa 2 lecciones', campo: 'lecciones', total: () => 2, icono: 'mapa' },
  { id: 'perfecta', texto: () => 'Termina una lección sin fallos', campo: 'perfectas', total: () => 1, icono: 'diana' },
  { id: 'repaso', texto: () => 'Haz una sesión de repaso', campo: 'repasos', total: () => 1, icono: 'repaso' },
  { id: 'lab', texto: () => 'Supera un reto del laboratorio', campo: 'labs', total: () => 1, icono: 'lab' },
];
export const PREMIO_MISION = 5;

/** La meta de XP siempre está; las otras dos rotan según la fecha. */
export function misiones() {
  const d = hoy();
  const semilla = Number(dia().replaceAll('-', ''));
  const otras = MISIONES.slice(1);
  const a = semilla % otras.length, b = (a + 1 + (semilla % (otras.length - 1))) % otras.length;
  return [MISIONES[0], otras[a], otras[b]].map((m) => {
    const total = m.total(), hecho = Math.min(d[m.campo], total);
    return { id: m.id, texto: m.texto(), icono: m.icono, hecho, total, lista: !!d.misiones[m.id] || hecho >= total };
  });
}

// ---------- logros ----------
export const LOGROS = [
  { id: 'primer', nombre: 'Ignición', texto: 'Termina tu primera lección', icono: 'play', ok: (e) => Object.keys(e.lecciones).length >= 1 },
  { id: 'perfecta', nombre: 'Pulso firme', texto: 'Termina una lección sin fallos', icono: 'diana', ok: (e) => Object.values(e.lecciones).some((l) => l.perfecta) },
  { id: 'perfectas10', nombre: 'Precisión láser', texto: 'Logra 10 lecciones sin fallos', icono: 'estrella', ok: (e) => Object.values(e.lecciones).filter((l) => l.perfecta).length >= 10 },
  { id: 'nucleo1', nombre: 'Primer núcleo', texto: 'Supera tu primer desafío de sector', icono: 'nucleo', ok: (e) => Object.keys(e.jefes).length >= 1 },
  { id: 'nucleo6', nombre: 'Media galaxia', texto: 'Reúne 6 núcleos', icono: 'mapa', ok: (e) => Object.keys(e.jefes).length >= 6 },
  { id: 'nucleo12', nombre: 'Ruta completa', texto: 'Reúne los 12 núcleos', icono: 'escudo', ok: (e) => Object.keys(e.jefes).length >= 12 },
  { id: 'racha3', nombre: 'Motor caliente', texto: 'Racha de 3 días', icono: 'racha', ok: (e) => e.racha.max >= 3 },
  { id: 'racha7', nombre: 'Órbita estable', texto: 'Racha de 7 días', icono: 'racha', ok: (e) => e.racha.max >= 7 },
  { id: 'racha30', nombre: 'Combustión eterna', texto: 'Racha de 30 días', icono: 'racha', ok: (e) => e.racha.max >= 30 },
  { id: 'rag', nombre: 'Con fuentes', texto: 'Supera el sector de RAG', icono: 'glosario', ok: (e) => !!e.jefes.u07 },
  { id: 'labs5', nombre: 'Bata puesta', texto: 'Supera 5 retos del laboratorio', icono: 'lab', ok: (e) => Object.keys(e.labs).length >= 5 },
  { id: 'xp500', nombre: 'Reactor de 500', texto: 'Acumula 500 XP', icono: 'xp', ok: (e) => e.xp >= 500 },
];

/**
 * Registra actividad terminada y devuelve lo que cambió para celebrarlo.
 * tipo: 'leccion' | 'jefe' | 'repaso' | 'lab'
 */
export function registrar({ tipo, id, perfecta = false }) {
  const nivelAntes = nivel().n, rachaAntes = racha();
  const fecha = dia(), d = hoy();
  let xp = 0;
  if (tipo === 'leccion') {
    const previa = estado.lecciones[id];
    xp = (previa ? 5 : 10) + (perfecta ? 5 : 0);
    estado.lecciones[id] = { veces: (previa?.veces || 0) + 1, perfecta: perfecta || !!previa?.perfecta };
    d.lecciones++; if (perfecta) d.perfectas++;
  } else if (tipo === 'jefe') {
    xp = estado.jefes[id] ? 10 : 40;
    estado.jefes[id] ||= fecha;
  } else if (tipo === 'repaso') {
    xp = 10; d.repasos++;
  } else if (tipo === 'lab') {
    if (estado.labs[id]) return { xp: 0, misiones: [], logros: [] };
    estado.labs[id] = true; xp = 5; d.labs++;
  }
  d.xp += xp; estado.xp += xp; estado.dias[fecha] = d;

  if (estado.racha.ultimo !== fecha) {
    const n = rachaAntes + 1;
    estado.racha = { n, max: Math.max(n, estado.racha.max), ultimo: fecha };
  }
  const nuevasMisiones = misiones().filter((m) => m.lista && !d.misiones[m.id]);
  for (const m of nuevasMisiones) { d.misiones[m.id] = true; estado.xp += PREMIO_MISION; }
  const nuevosLogros = LOGROS.filter((l) => !estado.logros[l.id] && l.ok(estado));
  for (const l of nuevosLogros) estado.logros[l.id] = fecha;
  guardar();
  return {
    xp: xp + nuevasMisiones.length * PREMIO_MISION, misiones: nuevasMisiones, logros: nuevosLogros,
    nivel: nivel().n > nivelAntes ? nivel() : null, rachaNueva: racha() > rachaAntes ? racha() : null,
  };
}

// ---------- repaso espaciado ----------
const ESPERA = [0, 1, 3, 7];                      // días hasta volver a preguntar, según la caja
export function anotarFallo(id) { estado.repaso[id] = { caja: 0, vence: dia() }; guardar(); }
export function anotarRepaso(id, acierto) {
  const item = estado.repaso[id];
  if (!acierto) return anotarFallo(id);
  if (!item) return;
  const caja = item.caja + 1;
  if (caja >= ESPERA.length) delete estado.repaso[id];
  else estado.repaso[id] = { caja, vence: dia(ESPERA[caja]) };
  guardar();
}
export const vencidas = () => Object.entries(estado.repaso).filter(([, r]) => r.vence <= dia()).map(([id]) => id);
