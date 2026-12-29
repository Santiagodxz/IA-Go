// Efectos sintetizados con Web Audio: no hay archivos que descargar.
import { estado } from './estado.js';

let audio;
function nota(frecuencia, inicio, duracion, tipo = 'triangle', volumen = 0.12) {
  const osc = audio.createOscillator(), gan = audio.createGain(), t = audio.currentTime + inicio;
  osc.type = tipo; osc.frequency.value = frecuencia;
  gan.gain.setValueAtTime(0, t);
  gan.gain.linearRampToValueAtTime(volumen, t + 0.012);
  gan.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
  osc.connect(gan).connect(audio.destination);
  osc.start(t); osc.stop(t + duracion + 0.02);
}

const EFECTOS = {
  toque: () => nota(520, 0, 0.06, 'triangle', 0.05),
  bien: () => { nota(660, 0, 0.12); nota(990, 0.09, 0.2); },
  mal: () => { nota(220, 0, 0.16, 'sawtooth', 0.05); nota(165, 0.12, 0.24, 'sawtooth', 0.05); },
  fin: () => [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, i * 0.1, 0.32)),
  derrota: () => [392, 330, 262].forEach((f, i) => nota(f, i * 0.16, 0.3, 'triangle', 0.09)),
};

export function sonar(efecto) {
  if (!estado.sonido) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    EFECTOS[efecto]?.();
  } catch { /* sin audio disponible: la app sigue igual */ }
}
