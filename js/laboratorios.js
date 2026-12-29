// Laboratorios interactivos. Los cálculos (softmax, coseno, descenso, TF-IDF…) son reales;
// los textos y datos son pequeños y ficticios para que todo corra en el navegador.
import { h, svg, num, pct, limitar, sinTildes, barajar } from './util.js';
import { icono } from './iconos.js';

export const LABS = [
  { id: 'tokens', nombre: 'Tokenizador', sector: 'u04', icono: 'tokens', texto: 'Mira cómo se parte un texto antes de llegar al modelo.', reto: 'Escribe una frase que ocupe exactamente 8 tokens.' },
  { id: 'temperatura', nombre: 'Temperatura', sector: 'u04', icono: 'dado', texto: 'Cambia el riesgo que toma un modelo al elegir palabra.', reto: 'Haz que «jardín» tenga más del 90% de probabilidad.' },
  { id: 'neurona', nombre: 'Neurona', sector: 'u03', icono: 'neurona', texto: 'Ajusta pesos y sesgo hasta que decida bien.', reto: 'Consigue que la neurona se active solo cuando las dos entradas valen 1.' },
  { id: 'descenso', nombre: 'Descenso de gradiente', sector: 'u03', icono: 'descenso', texto: 'Baja al valle del error eligiendo el tamaño del paso.', reto: 'Llega al fondo (error menor que 0,01) en 10 pasos o menos.' },
  { id: 'umbral', nombre: 'Umbral de decisión', sector: 'u02', icono: 'umbral', texto: 'Equilibra precisión y exhaustividad en un filtro de spam.', reto: 'Logra una exhaustividad de 90% o más sin que la precisión baje de 75%.' },
  { id: 'prompt', nombre: 'Taller de prompts', sector: 'u05', icono: 'prompt', texto: 'Suma piezas a un prompt y mira qué cambia en la respuesta.', reto: 'Cumple los cuatro criterios de calidad.' },
  { id: 'vectores', nombre: 'Mapa de significados', sector: 'u06', icono: 'vectores', texto: 'Mueve un vector y descubre qué palabras quedan cerca.', reto: 'Lleva tu vector a la música: similitud con «canción» mayor que 0,95.' },
  { id: 'rag', nombre: 'Motor RAG', sector: 'u07', icono: 'glosario', texto: 'Recupera fragmentos y arma el contexto de la respuesta.', reto: 'Con RAG encendido, responde bien las tres preguntas usando 3 fragmentos o menos en cada una.' },
  { id: 'flujo', nombre: 'Constructor de flujos', sector: 'u08', icono: 'flujo', texto: 'Arma una automatización y pásale mensajes de prueba.', reto: 'Atiende bien los 5 mensajes de la tienda.' },
  { id: 'agente', nombre: 'Bucle del agente', sector: 'u09', icono: 'agente', texto: 'Ponte en el lugar del agente: elige herramientas y observa.', reto: 'Cumple el objetivo sin pasar de 5 acciones y con permiso para enviar.' },
  { id: 'difusion', nombre: 'Del ruido a la imagen', sector: 'u11', icono: 'imagen', texto: 'Quita ruido paso a paso hasta ver qué se esconde.', reto: 'Adivina la imagen.' },
];

function deslizador({ etiqueta, min, max, paso, valor, formato = (v) => num(v), alMover }) {
  const salida = h('output', null, formato(valor));
  const entrada = h('input', { type: 'range', min: String(min), max: String(max), step: String(paso), value: String(valor), oninput: () => { salida.textContent = formato(+entrada.value); alMover(+entrada.value); } });
  return h('label', { class: 'desliza' }, h('span', null, etiqueta), entrada, salida);
}
const boton = (texto, alPulsar, clase = '') => h('button', { class: `mini-boton ${clase}`, type: 'button', onclick: alPulsar }, texto);
const lectura = () => h('p', { class: 'lab-lectura', role: 'status' });

// ---------- tokens ----------
const VOCABULARIO = ('la el los las un una sobre aprendo quiero gusta estoy está son ser soy eres todo todos cada día noche vamos bien mejor nuevo nueva amigo amiga escuela música juego jugar libro ciudad tiempo mucho mucha de del que y a en con por para es no se lo al su mi tu me te le más muy como pero si ya hoy '
  + 'hola robot nave luna sol ia red dato datos modelo mundo vida casa gato perro come corre salta quiere puede hace tiene estudia aprende aprender '
  + 'texto palabra palabras token tokens máquina inteligencia artificial neuronal pregunta respuesta futuro espacio planeta '
  + 'ción ciones mente ando iendo ado ada idos ido ar er ir es os as an en on in re des im pre inter super hiper auto tele bio geo '
  + 'ment able ible ista ismo dad tad ura eza ito ita illo illa tion ing the and is of to hello world '
  + 'pro com con tra gra pla cla cre pri tri bla ble bri bro bra car cor per por ver vor ter tor tar dar der dor mar mer mor lar ler lor '
  + 'ca co cu ce ci da de di do du fa fe fi fo fu ga ge gi go gu ha he hi ho hu ja je ji jo ju ka ki ko la le li lo lu ma me mi mo mu na ne ni no nu ña ñe ñi ño '
  + 'pa pe pi po pu ra re ri ro ru sa se si so su ta te ti to tu va ve vi vo vu ya ye yo yu za ze zo zu que qui').split(/\s+/);
const IDS = new Map([...new Set(VOCABULARIO)].map((t, i) => [t, 300 + i * 7]));
const LARGO_MAX = Math.max(...VOCABULARIO.map((t) => t.length));

export function tokenizar(texto) {
  const salida = [];
  for (const parte of texto.match(/\s*[\p{L}\p{M}]+|\s*\p{N}{1,3}|\s*[^\s\p{L}\p{N}]|\s+/gu) || []) {
    const palabra = parte.trimStart();
    let espacio = palabra.length < parte.length, i = 0;
    if (!palabra) continue;
    while (i < palabra.length) {
      let trozo = palabra[i];
      if (/\p{N}/u.test(trozo)) trozo = palabra;
      else for (let n = Math.min(LARGO_MAX, palabra.length - i); n > 1; n--) {
        const c = palabra.slice(i, i + n);
        if (IDS.has(c.toLowerCase())) { trozo = c; break; }
      }
      salida.push({ texto: (espacio ? '·' : '') + trozo, id: IDS.get(trozo.toLowerCase()) ?? 10 + trozo.codePointAt(0) % 250 });
      espacio = false; i += trozo.length;
    }
  }
  return salida;
}

function tokens({ alLograr }) {
  const fichas = h('div', { class: 'tok-fichas' }), cuenta = lectura();
  const entrada = h('input', { type: 'text', class: 'campo', id: 'lab-tok', maxlength: '140', value: 'Hola robot', autocomplete: 'off', oninput: pintar });
  function pintar() {
    const lista = tokenizar(entrada.value);
    fichas.replaceChildren(...lista.map((t, i) => h('span', { class: 'tok', style: `--h:${i % 5}` }, t.texto, h('small', null, t.id))));
    cuenta.textContent = `${[...entrada.value].length} caracteres, ${(entrada.value.trim().match(/\S+/g) || []).length} palabras, ${lista.length} tokens`;
    if (lista.length === 8) alLograr();
  }
  pintar();
  return [h('label', { class: 'rotulo', for: 'lab-tok' }, 'Tu frase'), entrada, fichas, cuenta,
    h('p', { class: 'lab-nota' }, 'El punto · marca un espacio. Este vocabulario es una miniatura didáctica; los reales tienen decenas de miles de tokens. Prueba palabras raras y mira cómo se parten.')];
}

// ---------- temperatura ----------
const CANDIDATAS = [['jardín', 3.2], ['pasillo', 2.4], ['dragón', 1.7], ['planeta', 1.0], ['sándwich', -0.4]];
export function softmax(logits, t) {
  const max = Math.max(...logits);
  const exp = logits.map((l) => Math.exp((l - max) / t)), suma = exp.reduce((a, b) => a + b, 0);
  return exp.map((e) => e / suma);
}
function temperatura({ alLograr }) {
  let t = 1;
  const barras = h('div', { class: 'fig-barras' }), historia = h('p', { class: 'temp-historia', role: 'status' }, 'Pulsa «Generar» para ver qué palabra sale.');
  const probs = () => softmax(CANDIDATAS.map((c) => c[1]), t);
  function pintar() {
    const p = probs();
    barras.replaceChildren(...CANDIDATAS.map(([n], i) => h('div', { class: 'fig-barra' }, h('span', null, n), h('span', { class: 'fig-riel' }, h('i', { style: `width:${p[i] * 100}%` })), h('b', null, pct(p[i])))));
    if (p[0] > 0.9) alLograr();
  }
  function generar() {
    const sacar = () => { let r = Math.random(); const p = probs(); return CANDIDATAS[Math.max(0, p.findIndex((x) => (r -= x) <= 0))][0]; };
    historia.textContent = `Diez intentos: ${Array.from({ length: 10 }, sacar).join(', ')}.`;
  }
  pintar();
  return [h('p', { class: 'lab-frase' }, 'El robot abrió la puerta y vio un ', h('b', null, '…')), barras,
    deslizador({ etiqueta: 'Temperatura', min: 0.1, max: 2, paso: 0.05, valor: 1, alMover: (v) => { t = v; pintar(); } }),
    boton('Generar 10 veces', generar), historia];
}

// ---------- neurona ----------
const CASOS = [[0, 0], [0, 1], [1, 0], [1, 1]];
const COMPUERTAS = { Y: [0, 0, 0, 1], O: [0, 1, 1, 1], 'O exclusivo': [0, 1, 1, 0] };
function neurona({ alLograr, libre }) {
  let w1 = -0.5, w2 = 0.5, b = 0.5, meta = 'Y';
  const dibujo = h('div', { class: 'neu-dibujo' }), tabla = h('div', { class: 'fig-tabla' }), estado = lectura();
  const activa = ([x1, x2]) => (w1 * x1 + w2 * x2 + b > 0 ? 1 : 0);
  function pintar() {
    const trazo = (w, y) => `<path d="M58 ${y}L170 90" stroke="${w >= 0 ? '#5BE49B' : '#FF7A6B'}" stroke-width="${2 + Math.abs(w) * 5}" stroke-linecap="round"/>`;
    dibujo.replaceChildren(svg(`<svg viewBox="0 0 320 180" role="img" aria-label="Neurona con dos entradas y una salida">
      ${trazo(w1, 45)}${trazo(w2, 135)}<path d="M200 90h70" stroke="#8DEBFF" stroke-width="4"/>
      <g fill="#0F4352" stroke="#8DEBFF" stroke-width="3"><circle cx="45" cy="45" r="24"/><circle cx="45" cy="135" r="24"/><circle cx="185" cy="90" r="36"/></g>
      <g fill="#ECFBFF" font-family="Tektur" font-size="17" text-anchor="middle"><text x="45" y="51">x₁</text><text x="45" y="141">x₂</text><text x="185" y="86">Σ + b</text><text x="185" y="106" font-size="14">${num(b, 1)}</text>
      <text x="112" y="50" font-size="14">${num(w1, 1)}</text><text x="112" y="144" font-size="14">${num(w2, 1)}</text><text x="290" y="96">ŷ</text></g></svg>`));
    const objetivo = COMPUERTAS[meta], aciertos = CASOS.filter((c, i) => activa(c) === objetivo[i]).length;
    tabla.replaceChildren(h('table', null, h('thead', null, h('tr', null, ['x₁', 'x₂', 'Suma', 'Sale', 'Debe salir'].map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', null, CASOS.map((c, i) => h('tr', { class: activa(c) === objetivo[i] ? 'bien' : 'mal' }, [c[0], c[1], num(w1 * c[0] + w2 * c[1] + b, 1), activa(c), objetivo[i]].map((v) => h('td', null, v)))))));
    estado.textContent = `${aciertos} de 4 casos correctos.${meta === 'O exclusivo' ? ' Una sola neurona traza una única frontera recta, así que nunca pasará de 3. Para esto hacen falta más capas.' : ''}`;
    if (meta === 'Y' && aciertos === 4) alLograr();
  }
  const control = (etiqueta, valor, fija) => deslizador({ etiqueta, min: -2, max: 2, paso: 0.1, valor, formato: (v) => num(v, 1), alMover: (v) => { fija(v); pintar(); } });
  const selector = libre && h('div', { class: 'lab-fila', role: 'group', 'aria-label': 'Regla objetivo' }, Object.keys(COMPUERTAS).map((k) => {
    const x = boton(k, () => { meta = k; [...selector.children].forEach((c) => c.setAttribute('aria-pressed', String(c === x))); pintar(); });
    x.setAttribute('aria-pressed', String(k === meta)); return x;
  }));
  pintar();
  return [selector, dibujo, control('Peso 1', w1, (v) => { w1 = v; }), control('Peso 2', w2, (v) => { w2 = v; }), control('Sesgo', b, (v) => { b = v; }), tabla, estado];
}

// ---------- descenso de gradiente ----------
function descenso({ alLograr }) {
  const INICIO = -4.6, error = (x) => x * x / 2;
  let tasa = 0.1, camino = [INICIO];
  const dibujo = h('div', { class: 'neu-dibujo' }), estado = lectura();
  const X = (x) => 160 + x * 30, Y = (x) => 168 - error(x) * 11.5;
  function pintar() {
    const curva = Array.from({ length: 61 }, (_, i) => -5 + i / 6).map((x, i) => `${i ? 'L' : 'M'}${X(x)} ${Y(x)}`).join('');
    const vistos = camino.slice(-12).map((x) => limitar(x, -5.2, 5.2));
    dibujo.replaceChildren(svg(`<svg viewBox="0 0 320 190" role="img" aria-label="Curva de error con la posición actual"><path d="${curva}" fill="none" stroke="#1D5E70" stroke-width="5"/>
      <path d="${vistos.map((x, i) => `${i ? 'L' : 'M'}${X(x)} ${Y(x)}`).join('')}" fill="none" stroke="#FFC53D" stroke-width="2" stroke-dasharray="4 5"/>
      ${vistos.map((x, i) => `<circle cx="${X(x)}" cy="${Y(x)}" r="${i === vistos.length - 1 ? 9 : 4}" fill="${i === vistos.length - 1 ? '#FFC53D' : '#8DEBFF'}"/>`).join('')}</svg>`));
    const x = camino.at(-1), pasos = camino.length - 1;
    const e = error(x);
    estado.textContent = Math.abs(x) > 5.2 ? `Paso ${pasos}: ¡divergió! Los pasos son tan grandes que el error crece. Reinicia con una tasa menor.`
      : `Paso ${pasos}: error ${num(e, 3)}.${e < 0.01 ? ' Llegaste al valle.' : pasos >= 10 ? ' Demasiados pasos: reinicia y prueba otra tasa.' : ''}`;
    if (e < 0.01 && pasos <= 10) alLograr();
  }
  const paso = () => { const x = camino.at(-1); if (Math.abs(x) < 1e4) camino.push(x - tasa * x); pintar(); };
  pintar();
  return [dibujo, deslizador({ etiqueta: 'Tasa de aprendizaje', min: 0.05, max: 2.4, paso: 0.05, valor: tasa, alMover: (v) => { tasa = v; } }),
    h('div', { class: 'lab-fila' }, boton('Dar un paso', paso, 'fuerte'), boton('Reiniciar', () => { camino = [INICIO]; pintar(); })), estado];
}

// ---------- umbral ----------
const SPAM = [0.97, 0.93, 0.9, 0.86, 0.81, 0.74, 0.66, 0.58, 0.47, 0.3];
const NORMAL = [0.62, 0.5, 0.41, 0.36, 0.28, 0.22, 0.17, 0.12, 0.08, 0.04];
export function matriz(umbral) {
  const vp = SPAM.filter((p) => p >= umbral).length, fp = NORMAL.filter((p) => p >= umbral).length;
  return { vp, fp, fn: SPAM.length - vp, vn: NORMAL.length - fp, precision: vp + fp ? vp / (vp + fp) : 0, recall: vp / SPAM.length };
}
function umbral({ alLograr }) {
  let u = 0.8;
  const nube = h('div', { class: 'umb-nube' }), celdas = h('div', { class: 'umb-matriz' }), estado = lectura();
  function pintar() {
    const m = matriz(u);
    nube.replaceChildren(h('i', { class: 'umb-linea', style: `left:${u * 100}%` }),
      ...SPAM.map((p) => h('span', { class: 'umb-punto spam', style: `left:${p * 100}%` })), ...NORMAL.map((p) => h('span', { class: 'umb-punto', style: `left:${p * 100}%` })));
    celdas.replaceChildren(...[['Spam detectado', m.vp, 'bien'], ['Spam que se coló', m.fn, 'mal'], ['Normal bloqueado', m.fp, 'mal'], ['Normal entregado', m.vn, 'bien']].map(([t, v, c]) => h('div', { class: c }, h('b', null, v), h('span', null, t))));
    estado.textContent = `Precisión ${pct(m.precision)}. Exhaustividad (recall) ${pct(m.recall)}.`;
    if (m.recall >= 0.9 && m.precision >= 0.75) alLograr();
  }
  pintar();
  return [h('p', { class: 'umb-leyenda' }, h('span', { class: 'umb-punto spam' }), 'spam (arriba) ', h('span', { class: 'umb-punto' }), 'normal (abajo). A la derecha del umbral, todo se bloquea.'),
    nube, deslizador({ etiqueta: 'Umbral', min: 0.02, max: 0.99, paso: 0.01, valor: u, alMover: (v) => { u = v; pintar(); } }), celdas, estado];
}

// ---------- prompt ----------
const PIEZAS = [
  { id: 'contexto', nombre: 'Contexto', texto: 'Es para estudiantes de 14 años que nunca han programado.', criterio: 'Nivel adecuado para quien lee' },
  { id: 'tarea', nombre: 'Tarea concreta', texto: 'Explica qué es un algoritmo usando una sola analogía de cocina.', criterio: 'Hace justo lo que se pidió' },
  { id: 'formato', nombre: 'Formato', texto: 'Responde en 3 viñetas de máximo 15 palabras.', criterio: 'Fácil de usar tal cual' },
  { id: 'limite', nombre: 'Límites', texto: 'Si usas un término técnico, defínelo.', criterio: 'Sin jerga sin explicar' },
];
function respuestaPrompt(s) {
  if (!s.size) return 'Los algoritmos son un tema amplio dentro de las ciencias de la computación, con complejidad O(n log n) y otras propiedades… (sigue 6 párrafos más)';
  const facil = s.has('contexto');
  const ideas = s.has('tarea')
    ? [facil ? 'Un algoritmo es como una receta: pasos en orden.' : 'Un algoritmo equivale a una receta: secuencia finita y determinista.', facil ? 'Los ingredientes son los datos que entran.' : 'Los ingredientes son el input.', facil ? 'El plato listo es el resultado.' : 'El plato es el output.']
    : [facil ? 'Un algoritmo es una lista de pasos para resolver algo.' : 'Un algoritmo es un procedimiento finito para computar una función.', facil ? 'Lo usan los videojuegos, los mapas y tu teléfono.' : 'Se analiza por su complejidad asintótica.', facil ? 'Cada paso debe ser claro.' : 'Cada instrucción debe ser no ambigua.'];
  if (s.has('limite')) ideas[1] += facil ? ' (Dato: información que usa el programa.)' : ' (Término técnico, definido entre paréntesis.)';
  return s.has('formato') ? ideas.map((i) => `• ${i}`).join('\n') : `${ideas.join(' ')} Además, conviene recordar que existen muchos otros aspectos relacionados que se podrían comentar…`;
}
function prompt({ alLograr }) {
  const puestas = new Set(), texto = h('pre', { class: 'fig-codigo' }), salida = h('div', { class: 'fig-chat' }), lista = h('ul', { class: 'criterios' });
  function pintar() {
    texto.textContent = ['Háblame de los algoritmos.', ...PIEZAS.filter((p) => puestas.has(p.id)).map((p) => p.texto)].join('\n');
    salida.replaceChildren(h('p', { class: 'de-ia' }, h('b', null, 'IA'), respuestaPrompt(puestas)));
    lista.replaceChildren(...PIEZAS.map((p) => h('li', { class: puestas.has(p.id) ? 'bien' : '' }, icono(puestas.has(p.id) ? 'listo' : 'diana'), p.criterio)));
    if (puestas.size === PIEZAS.length) alLograr();
  }
  const botones = h('div', { class: 'lab-fila', role: 'group', 'aria-label': 'Piezas del prompt' }, PIEZAS.map((p) => {
    const b = boton(p.nombre, () => { puestas.has(p.id) ? puestas.delete(p.id) : puestas.add(p.id); b.setAttribute('aria-pressed', String(puestas.has(p.id))); pintar(); });
    b.setAttribute('aria-pressed', 'false'); return b;
  }));
  pintar();
  return [botones, texto, salida, lista, h('p', { class: 'lab-nota' }, 'Respuestas de ejemplo escritas a mano para mostrar el efecto típico de cada pieza.')];
}

// ---------- vectores ----------
const PALABRAS = [['gato', 0.86, 0.3], ['perro', 0.78, 0.46], ['tigre', 0.92, 0.12], ['avión', -0.62, 0.7], ['cohete', -0.78, 0.5], ['dron', -0.48, 0.8], ['canción', -0.2, -0.9], ['guitarra', -0.42, -0.8], ['ritmo', 0.02, -0.88]];
export const coseno = ([ax, ay], [bx, by]) => (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by));
function vectores({ alLograr }) {
  let grados = 60;
  const dibujo = h('div', { class: 'vec-dibujo' }), lista = h('ol', { class: 'vec-lista' });
  const P = (x, y) => [160 + x * 140, 160 - y * 140];
  function pintar() {
    const a = grados * Math.PI / 180, yo = [Math.cos(a), Math.sin(a)];
    const cercanas = PALABRAS.map(([n, x, y]) => ({ n, x, y, s: coseno(yo, [x, y]) })).sort((p, q) => q.s - p.s);
    const [fx, fy] = P(yo[0] * 0.9, yo[1] * 0.9);
    dibujo.replaceChildren(svg(`<svg viewBox="0 0 320 320" role="img" aria-label="Mapa de palabras y tu vector"><circle cx="160" cy="160" r="150" fill="#052833" stroke="#1D5E70" stroke-width="2"/><path d="M10 160h300M160 10v300" stroke="#1D5E70" stroke-width="1.500"/>
      ${cercanas.map(({ n, x, y, s }) => { const [px, py] = P(x, y); return `<path d="M160 160L${px} ${py}" stroke="#8DEBFF" stroke-width="1.500" opacity="${limitar(s, 0.08, 1)}"/><circle cx="${px}" cy="${py}" r="6" fill="#8DEBFF" opacity="${limitar(s, 0.35, 1)}"/><text x="${px}" y="${py + (y > 0 ? -12 : 21)}" fill="#ECFBFF" font-family="Lexend" font-size="13" text-anchor="middle">${n}</text>`; }).join('')}
      <path d="M160 160L${fx} ${fy}" stroke="#FFC53D" stroke-width="6" stroke-linecap="round"/><circle cx="${fx}" cy="${fy}" r="12" fill="#FFC53D"/></svg>`));
    lista.replaceChildren(...cercanas.slice(0, 5).map((c) => h('li', null, h('span', null, c.n), h('span', { class: 'fig-riel' }, h('i', { style: `width:${Math.max(0, c.s) * 100}%` })), h('b', null, num(c.s)))));
    if (cercanas.find((c) => c.n === 'canción').s > 0.95) alLograr();
  }
  const mando = deslizador({ etiqueta: 'Dirección', min: 0, max: 359, paso: 1, valor: grados, formato: (v) => `${Math.round(v)}°`, alMover: (v) => { grados = v; pintar(); } });
  const apuntar = (ev) => {
    const r = dibujo.getBoundingClientRect();
    grados = (Math.atan2(r.top + r.height / 2 - ev.clientY, ev.clientX - r.left - r.width / 2) * 180 / Math.PI + 360) % 360;
    const rango = mando.querySelector('input'); rango.value = grados; rango.dispatchEvent(new Event('input'));
  };
  dibujo.addEventListener('pointerdown', (ev) => { dibujo.setPointerCapture(ev.pointerId); apuntar(ev); });
  dibujo.addEventListener('pointermove', (ev) => { if (ev.buttons) apuntar(ev); });
  pintar();
  return [h('p', { class: 'lab-frase' }, 'Arrastra la flecha amarilla. La lista ordena las palabras por similitud coseno.'), dibujo, mando, lista,
    h('p', { class: 'lab-nota' }, 'Aquí hay 2 dimensiones para poder dibujarlo. Un embedding real suele tener cientos o miles.')];
}

// ---------- RAG ----------
const FRAGMENTOS = [
  'La biblioteca abre a las 7:15 y cierra a las 18:00 de lunes a viernes.',
  'El club de robótica se reúne los martes. La inscripción cuesta 20 créditos y cubre los materiales.',
  'El taller de cerámica cuesta 12 créditos. Para entrar hay que traer delantal.',
  'La astronauta invitada de este año es Lía Montero, que dará una charla el 14 de mayo.',
  'El comedor sirve almuerzo entre las 12:00 y las 13:30. Hay menú vegetariano.',
  'Para pedir un telescopio prestado, la solicitud se hace en la biblioteca con el carné.',
  'El examen de admisión del club de ajedrez es el 3 de abril.',
  'La charla de bienvenida es en el auditorio y dura una hora.',
];
const PREGUNTAS_RAG = [
  { q: '¿A qué hora abre la biblioteca?', oro: 0, buena: 'Abre a las 7:15, de lunes a viernes.', inventada: 'Abre a las 8:00, como la mayoría de bibliotecas escolares.' },
  { q: '¿Cuánto cuesta entrar al taller de robots?', oro: 1, buena: 'La inscripción en robótica cuesta 20 créditos, con materiales incluidos.', inventada: 'Suele ser gratis para estudiantes.' },
  { q: '¿Quién es la astronauta que dará la charla?', oro: 3, buena: 'Lía Montero, el 14 de mayo.', inventada: 'Probablemente alguien de la NASA.' },
];
const VACIAS = new Set('a al la el los las un una de del que y en con por para es se su lo hay este ese quien cual cuanto como hora horas'.split(' '));
const raices = (t) => (sinTildes(t).match(/[a-z0-9]+/g) || []).filter((p) => !VACIAS.has(p)).map((p) => p.slice(0, 5));
export function recuperar(consulta) {
  const docs = FRAGMENTOS.map(raices);
  const idf = (r) => Math.log((docs.length + 1) / (docs.filter((d) => d.includes(r)).length + 0.5));
  const vector = (rs) => { const v = new Map(); rs.forEach((r) => v.set(r, (v.get(r) || 0) + idf(r))); return v; };
  const norma = (v) => Math.hypot(...v.values()) || 1;
  const q = vector(raices(consulta));
  return docs.map((d, i) => { const v = vector(d); let s = 0; q.forEach((x, r) => { s += x * (v.get(r) || 0); }); return { i, s: s / (norma(q) * norma(v)) }; }).sort((a, b) => b.s - a.s);
}
function rag({ alLograr }) {
  let activo = false, k = 1, cual = 0;
  const logradas = new Set(), docs = h('ol', { class: 'rag-docs' }), salida = h('div', { class: 'fig-chat' }), estado = lectura();
  function pintar() {
    const { q, oro, buena, inventada } = PREGUNTAS_RAG[cual], orden = recuperar(q);
    const dentro = orden.slice(0, k), encontrado = dentro.some((d) => d.i === oro);
    docs.classList.toggle('apagado', !activo);
    docs.replaceChildren(...orden.slice(0, 5).map((d, i) => h('li', { class: activo && i < k ? 'usado' : '' }, h('b', null, num(d.s)), h('span', null, FRAGMENTOS[d.i]))));
    const respuesta = !activo ? inventada : encontrado ? `${buena} [fuente: fragmento ${dentro.findIndex((d) => d.i === oro) + 1}]` : 'No encuentro ese dato en los fragmentos que recibí.';
    salida.replaceChildren(h('p', { class: 'de-ti' }, h('b', null, 'Tú'), q), h('p', { class: 'de-ia' }, h('b', null, 'IA'), respuesta));
    if (activo && encontrado && k <= 3) logradas.add(cual);
    estado.textContent = !activo ? 'Sin RAG el modelo responde con lo que suena probable. Aquí se lo inventó.'
      : `${encontrado ? 'El dato correcto está en el contexto.' : 'Falta el fragmento correcto: sube el número de fragmentos.'} Resueltas: ${logradas.size} de 3.`;
    if (logradas.size === 3) alLograr();
  }
  const preguntas = h('div', { class: 'lab-fila', role: 'group', 'aria-label': 'Pregunta' }, PREGUNTAS_RAG.map((p, i) => {
    const b = boton(p.q, () => { cual = i; [...preguntas.children].forEach((c, j) => c.setAttribute('aria-pressed', String(i === j))); pintar(); });
    b.setAttribute('aria-pressed', String(i === 0)); return b;
  }));
  const llave = boton('RAG apagado', () => { activo = !activo; llave.textContent = activo ? 'RAG encendido' : 'RAG apagado'; llave.setAttribute('aria-pressed', String(activo)); pintar(); }, 'fuerte');
  llave.setAttribute('aria-pressed', 'false');
  pintar();
  return [preguntas, h('div', { class: 'lab-fila' }, llave), deslizador({ etiqueta: 'Fragmentos (k)', min: 1, max: 5, paso: 1, valor: 1, formato: String, alMover: (v) => { k = v; pintar(); } }), docs, salida, estado,
    h('p', { class: 'lab-nota' }, 'La búsqueda compara palabras con TF-IDF y coseno. Las respuestas del chat están preparadas. El colegio es ficticio.')];
}

// ---------- flujo ----------
const MENSAJES = [
  { texto: '¿A qué hora abren el sábado?', tipo: 'frecuente' },
  { texto: 'Mi pedido llegó roto y nadie responde.', tipo: 'queja' },
  { texto: '¿Hacen envíos a otras ciudades?', tipo: 'frecuente' },
  { texto: 'Me cobraron dos veces, quiero mi dinero.', tipo: 'queja' },
  { texto: '¿Tienen el tomo 4 de Órbita Cero?', tipo: 'frecuente' },
];
const RANURAS = {
  disparador: { nombre: 'Disparador', opciones: { lunes: 'Cada lunes a las 9:00', mensaje: 'Cuando llega un mensaje', manual: 'Cuando alguien pulsa un botón' } },
  ia: { nombre: 'Paso con IA', opciones: { traducir: 'Traducir al inglés', clasificar: 'Clasificar: queja o pregunta', resumir: 'Resumir en una línea' } },
  regla: { nombre: 'Regla', opciones: { todo: 'Responder todo automáticamente', ruta: 'Quejas a una persona, preguntas con respuesta automática', persona: 'Enviar todo a una persona' } },
};
function flujo({ alLograr }) {
  const puesto = { disparador: 'lunes', ia: 'traducir', regla: 'todo' };
  const resultados = h('ul', { class: 'flujo-res' }), estado = lectura();
  estado.textContent = 'Elige cada pieza y ejecuta la prueba.';
  function evaluar(m) {
    if (puesto.disparador !== 'mensaje') return [false, puesto.disparador === 'lunes' ? 'Esperó hasta el lunes' : 'Nadie pulsó el botón'];
    if (puesto.regla === 'persona') return [m.tipo === 'queja', m.tipo === 'queja' ? 'Atendido por una persona' : 'Una persona perdió tiempo en algo repetido'];
    if (puesto.regla === 'todo') return [m.tipo === 'frecuente', m.tipo === 'frecuente' ? 'Respuesta automática enviada' : 'Un bot contestó una queja seria'];
    if (puesto.ia !== 'clasificar') return [false, 'La regla no supo si era queja o pregunta'];
    return [true, m.tipo === 'queja' ? 'Derivado a una persona' : 'Respuesta automática enviada'];
  }
  function ejecutar() {
    const r = MENSAJES.map((m) => [m, ...evaluar(m)]), bien = r.filter((x) => x[1]).length;
    resultados.replaceChildren(...r.map(([m, ok, nota], i) => h('li', { class: ok ? 'bien' : 'mal', style: `--i:${i}` }, icono(ok ? 'listo' : 'cerrar'), h('span', null, h('b', null, m.texto), nota))));
    estado.textContent = `${bien} de 5 mensajes bien atendidos.`;
    if (bien === 5) alLograr();
  }
  const ranuras = Object.entries(RANURAS).map(([clave, r]) => h('label', { class: 'flujo-nodo' }, h('span', null, r.nombre),
    h('select', { class: 'campo', onchange: (ev) => { puesto[clave] = ev.target.value; } }, Object.entries(r.opciones).map(([v, t]) => h('option', { value: v }, t)))));
  return [h('div', { class: 'flujo-nodos' }, ranuras), boton('Ejecutar con 5 mensajes', ejecutar, 'fuerte'), estado, resultados];
}

// ---------- agente ----------
const HERRAMIENTAS = [['calendario', 'leer_calendario()'], ['clima', 'consultar_clima(ciudad)'], ['calcular', 'calcular(expresión)'], ['permiso', 'pedir_permiso()'], ['enviar', 'enviar_mensaje(Ana)']];
function agente({ alLograr }) {
  let sabe, acciones, fin;
  const diario = h('ol', { class: 'agente-diario', 'aria-live': 'polite' }), botones = h('div', { class: 'lab-fila', role: 'group', 'aria-label': 'Herramientas' }), estado = lectura();
  const anotar = (clase, rotulo, texto) => diario.append(h('li', { class: clase }, h('b', null, rotulo), h('span', null, texto)));
  function usar(id, firma) {
    if (fin) return;
    acciones++; anotar('accion', 'Acción', firma);
    const obs = {
      calendario: () => { sabe.add('ciudad'); return 'Mañana, 10:00: excursión con Ana en Lima.'; },
      clima: () => { if (!sabe.has('ciudad')) return 'Error: falta la ciudad. ¿Dónde es la excursión?'; sabe.add('clima'); return 'Lima, mañana: lluvia, 80% de probabilidad.'; },
      calcular: () => 'Resultado correcto, pero no acerca al objetivo.',
      permiso: () => { if (!sabe.has('clima')) return 'La persona pregunta: ¿permiso para enviar qué?'; sabe.add('permiso'); return 'Permiso concedido para avisar a Ana.'; },
      enviar: () => { if (!sabe.has('permiso')) return 'Bloqueado: enviar mensajes requiere aprobación.'; fin = 'ok'; return 'Mensaje enviado: «Mañana llueve en Lima, lleva impermeable».'; },
    }[id]();
    anotar('observa', 'Observación', obs);
    if (!fin && acciones >= 5) fin = 'limite';
    estado.textContent = fin === 'ok' ? `Objetivo cumplido en ${acciones} acciones.` : fin ? 'Límite de 5 acciones alcanzado. Reinicia y prueba otro plan.' : `Acciones usadas: ${acciones} de 5.`;
    if (fin === 'ok') alLograr();
  }
  function reiniciar() { sabe = new Set(); acciones = 0; fin = null; diario.replaceChildren(); anotar('meta', 'Objetivo', 'Si mañana llueve en la excursión, avisa a Ana.'); estado.textContent = 'Elige la primera herramienta.'; }
  botones.append(...HERRAMIENTAS.map(([id, firma]) => boton(firma, () => usar(id, firma), 'codigo')));
  reiniciar();
  return [diario, botones, estado, boton('Reiniciar', reiniciar)];
}

// ---------- difusión ----------
const DIBUJOS = {
  cohete: ['.....11.....', '....1111....', '....1331....', '...113311...', '...111111...', '...111111...', '..21111112..', '..22111122..', '..2.1111.2..', '.....44.....', '....4444....', '.....44.....'],
  gato: ['.1........1.', '.11......11.', '.1111111111.', '.1111111111.', '.1131111311.', '.1111111111.', '.1111441111.', '..11111111..', '...111111...', '..11111111..', '..11111111..', '..11.11.11..'],
  planta: ['......2.....', '.22..222....', '2222.222....', '.2222.2.222.', '..222.22222.', '....222222..', '.....22.....', '.....22.....', '...444444...', '...444444...', '....4444....', '....4444....'],
};
const TINTAS = { '.': [5, 40, 51], 1: [255, 197, 61], 2: [91, 228, 155], 3: [141, 235, 255], 4: [255, 122, 107] };
function difusion({ alLograr }) {
  const nombres = Object.keys(DIBUJOS);
  let cual, ruido, t;
  const lienzo = h('canvas', { width: 12, height: 12, class: 'dif-lienzo', role: 'img', 'aria-label': 'Imagen con ruido' }), estado = lectura();
  const ctx = lienzo.getContext('2d');
  const mando = deslizador({ etiqueta: 'Pasos sin ruido', min: 0, max: 50, paso: 1, valor: 0, formato: String, alMover: (v) => { t = v; pintar(); } });
  function pintar() {
    const mezcla = (t / 50) ** 1.7, img = ctx.createImageData(12, 12);
    DIBUJOS[cual].join('').split('').forEach((c, i) => { for (let n = 0; n < 3; n++) img.data[i * 4 + n] = TINTAS[c][n] * mezcla + ruido[i * 3 + n] * (1 - mezcla); img.data[i * 4 + 3] = 255; });
    ctx.putImageData(img, 0, 0);
  }
  const respuestas = h('div', { class: 'lab-fila', role: 'group', 'aria-label': 'Qué se esconde' }, nombres.map((n) => boton(n[0].toUpperCase() + n.slice(1), () => {
    if (n === cual) { estado.textContent = `¡Sí! La reconociste en el paso ${t} de 50.`; alLograr(); } else estado.textContent = 'Todavía no. Quita un poco más de ruido.';
  })));
  function nueva() {
    cual = barajar(nombres)[0]; ruido = Array.from({ length: 432 }, () => Math.random() * 255); t = 0;
    const rango = mando.querySelector('input'); rango.value = 0; mando.querySelector('output').textContent = '0';
    estado.textContent = '¿Qué ves? Intenta acertar con los menos pasos posibles.'; pintar();
  }
  nueva();
  return [lienzo, mando, respuestas, estado, boton('Otra imagen', nueva), h('p', { class: 'lab-nota' }, 'Un modelo real no conoce la imagen final: predice el ruido en cada paso y lo resta. Aquí la mezcla se calcula al revés para que veas el recorrido.')];
}

const CREAR = { tokens, temperatura, neurona, descenso, umbral, prompt, vectores, rag, flujo, agente, difusion };
export function crearLab(id, opciones) { return h('div', { class: `lab lab-${id}` }, CREAR[id](opciones)); }
