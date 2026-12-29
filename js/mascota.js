// Go, el copiloto. Se dibuja en 3D (robot.js, gpu.js); las imágenes de img/ son capturas de ese mismo
// modelo y se ven mientras compila, sin WebGL o con las animaciones apagadas.
import { crearRobot } from './gpu.js';

/** Ánimos: normal, feliz, piensa, ups y celebra. La clase «busto» encuadra solo la cabeza. */
export function mascota(animo = 'normal', clase = '') {
  const el = document.createElement('span'), foto = new Image(384, 448);
  el.className = `mascota animo-${animo} ${clase}`; el.setAttribute('aria-hidden', 'true');
  foto.alt = ''; foto.draggable = false; foto.src = `img/robot-${animo}.webp`;
  el.append(foto);
  crearRobot(el, animo, clase.includes('busto'));
  return el;
}
