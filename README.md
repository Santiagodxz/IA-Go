# IA-Go

Plataforma para aprender inteligencia artificial paso a paso, con lecciones cortas, ejercicios, desafíos y laboratorios interactivos. Empieza en «¿qué es un modelo?» y llega hasta RAG, automatización y agentes.

## Qué incluye

- **12 sectores y 48 lecciones** con teoría breve, figuras y 322 preguntas, cada una con su explicación.
- **8 tipos de ejercicio**: opción única, varias correctas, verdadero o falso, parejas, ordenar, completar (también código), clasificar y retos de laboratorio.
- **11 laboratorios**: tokenizador, temperatura, neurona, descenso de gradiente, umbral, prompts, mapa de vectores, motor RAG, flujos, agente y difusión.
- **Un desafío por sector** con tres escudos. Superarlo abre el siguiente, así que quien ya sabe puede avanzar rápido.
- **Repaso espaciado**: lo que se falla vuelve a los 1, 3 y 7 días.
- XP, niveles, racha, misiones diarias y logros.
- **Go, un robot copiloto en 3D** que sigue el cursor y reacciona a tus respuestas.
- **Un planeta 3D por sector**, generado con WebGL, y **61 ilustraciones animadas** que explican los conceptos.
- **36 herramientas de IA para el trabajo** (n8n, Power Automate, ChatGPT, Power BI…), ordenadas por uso: para qué sirve cada una, un ejemplo, cuándo elegirla, cuánto cuesta y qué cuidar.
- Glosario con buscador y una guía por sector con fuentes para profundizar.

## La ruta

| # | Sector | Temas |
|---|---|---|
| 1 | Primer contacto | Qué es la IA, tipos de aprendizaje, entrenar e inferir |
| 2 | Datos y aprendizaje | Limpieza, división de datos, sobreajuste, métricas |
| 3 | Redes neuronales | Neuronas, capas, descenso de gradiente, retropropagación |
| 4 | Modelos de lenguaje | Tokens, temperatura, atención, contexto, alucinaciones |
| 5 | Hablar con la IA | Prompts, few-shot, razonamiento, salida estructurada, evals |
| 6 | Embeddings | Vectores, similitud coseno, búsqueda semántica, bases vectoriales |
| 7 | RAG | Fragmentos, búsqueda híbrida, reranking, evaluación |
| 8 | Automatización | Disparadores, API, webhooks, IA en flujos, fiabilidad |
| 9 | Agentes | Herramientas, MCP, patrones, seguridad |
| 10 | Adaptar modelos | Fine-tuning, LoRA, RLHF y DPO, cuantización, destilación |
| 11 | Imagen, voz y video | Difusión, prompts visuales, audio, multimodalidad |
| 12 | IA responsable | Sesgos, privacidad, deepfakes, leyes, proyectos propios |

## Cómo ejecutarla

No hay que instalar dependencias ni compilar. Solo hace falta Python 3 para el servidor local:

```
python servidor.py
```

Se abre en <http://localhost:8123>. En Windows también puedes hacer doble clic en `iniciar.bat`.

Abrir `index.html` directamente no funciona: los navegadores bloquean los módulos y los datos cuando no hay servidor.

## Publicarla en GitHub Pages

En el repositorio: **Settings → Pages → Deploy from a branch → `main` / `(root)`**. No necesita configuración adicional.

## Estructura

```
index.html
css/                    estilos: base, mapa, lección, páginas y gráficos
js/
  app.js                arranque y navegación
  estado.js             progreso, niveles, racha, misiones, logros y repaso
  contenido.js          carga de los cursos y reglas de desbloqueo
  ejercicios.js         tipos de ejercicio
  laboratorios.js       laboratorios interactivos
  figuras.js            figuras de la teoría
  escenas.js            ilustraciones animadas de los conceptos (SVG)
  planetas.js           planeta de cada sector, con versión plana de respaldo
  gpu.js                motor WebGL que dibuja los planetas y el robot
  superficies.js        sombreadores de cada planeta
  reliquias.js          núcleos y guardianes de los desafíos
  mascota.js            el robot en pantalla, con sus estados de ánimo
  robot.js              modelo 3D del robot (sombreador)
  cuadricula.js         fondo: suelo de luz, estelas y celebraciones
  vistas/               una por pantalla
img/                    imágenes del robot para cuando no hay WebGL
contenido/
  indice.json           orden de los sectores
  sectores/*.json       lecciones, desafíos y fuentes
  glosario.json
  herramientas.json     fichas de herramientas de IA, agrupadas por uso
herramientas/
  validar_contenido.py  revisa el formato del contenido
```

## Editar o añadir contenido

Cada sector es un archivo JSON con 4 lecciones y un desafío (`jefe`). Los pasos usan estos formatos:

| `t` | Campos | Nota |
|---|---|---|
| `teoria` | `h`, `p`, `clave`, `fig` | `fig`: `escena`, `flujo`, `capas`, `barras`, `tabla`, `codigo` o `chat` |
| `opcion` | `q`, `o`, `x` | La primera opción es la correcta; se barajan al mostrarse |
| `varias` | `q`, `si`, `no`, `x` | Hay que marcar todas las de `si` |
| `vf` | `q`, `r`, `x` | `r` es `true` o `false` |
| `pares` | `q`, `p`, `x` | Lista de parejas |
| `orden` | `q`, `o`, `x` | En el orden correcto |
| `completa` | `q`, `f`, `r`, `e`, `codigo`, `x` | `___` marca cada hueco; `e` son fichas de más |
| `clasifica` | `q`, `g`, `x` | Grupos con sus elementos |
| `lab` | `q`, `lab`, `x` | Identificador del laboratorio |

`{"escena": "nombre"}` muestra una de las ilustraciones de `js/escenas.js`; el validador comprueba que exista.

`x` es la explicación que aparece al responder. En los textos se admite `**negrita**` y `` `código` ``.

Las fichas de `contenido/herramientas.json` llevan `n` (nombre), `antes` (nombre anterior, opcional), `q` (qué es), `para` (3 usos), `ej` (ejemplo), `si` (completa «Elígela si…»), `ojo` (qué cuidar), `costo`, `precio`, `gratis`, `nivel` y `url`. Estos productos cambian a menudo: al revisarlos, actualiza también la fecha de `revisado`.

Después de editar:

```
python herramientas/validar_contenido.py
python herramientas/validar_contenido.py --enlaces
```

La segunda opción también comprueba que las fuentes y los sitios oficiales respondan.

## Gráficos y rendimiento

Un solo contexto WebGL dibuja los planetas y el robot a unos 30 cuadros por segundo, solo los que están en pantalla. Si el equipo no da abasto, baja la resolución. Sin WebGL se usan planetas planos e imágenes del robot, y la app funciona igual.

Las animaciones se apagan desde el perfil o con la opción «reducir movimiento» del sistema.

## Privacidad

No hay cuentas ni servidor de datos. El progreso se guarda en el navegador (`localStorage`) y se puede descargar o cargar desde el perfil. La única conexión externa son las tipografías de Google Fonts.

## Autor

Santiago Díaz Mayorquín ([@Santiagodxz](https://github.com/Santiagodxz))
