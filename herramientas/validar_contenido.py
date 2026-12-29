"""Revisa que el contenido de los cursos esté bien formado.

Uso: python herramientas/validar_contenido.py [--enlaces]
     --enlaces  además comprueba que las fuentes respondan (necesita internet)
"""
import concurrent.futures
import json
import pathlib
import re
import sys
import urllib.error
import urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CONTENIDO = RAIZ / "contenido"
FIGURAS = {"flujo", "capas", "barras", "tabla", "codigo", "chat", "escena"}
CAMPOS = {
    "teoria": {"h", "p"}, "opcion": {"q", "o", "x"}, "vf": {"q", "r", "x"}, "varias": {"q", "si", "no", "x"},
    "pares": {"q", "p", "x"}, "orden": {"q", "o", "x"}, "completa": {"q", "f", "r", "x"},
    "clasifica": {"q", "g", "x"}, "lab": {"q", "lab", "x"},
}
OPCIONALES = {"teoria": {"clave", "fig"}, "completa": {"e", "codigo"}}
LABS = set(re.findall(r"\{ id: '(\w+)', nombre:", (RAIZ / "js" / "laboratorios.js").read_text(encoding="utf-8")))
ESCENAS = set(re.findall(r"^  (\w+): \(\) =>", (RAIZ / "js" / "escenas.js").read_text(encoding="utf-8"), re.M))
CAMPOS_HERRAMIENTA = {"id", "n", "url", "nivel", "gratis", "costo", "q", "para", "ej", "si", "ojo", "precio"}
NIVELES = {"Sin código", "Algo técnico", "Requiere programar"}
errores, avisos = [], []


def leer(ruta):
    return json.loads((CONTENIDO / ruta).read_text(encoding="utf-8"))


def revisar_paso(donde, paso):
    tipo = paso.get("t")
    if tipo not in CAMPOS:
        return errores.append(f"{donde}: tipo desconocido «{tipo}»")
    campos = set(paso) - {"t"}
    if falta := CAMPOS[tipo] - campos:
        errores.append(f"{donde}: faltan {sorted(falta)}")
        return None
    if sobra := campos - CAMPOS[tipo] - OPCIONALES.get(tipo, set()):
        errores.append(f"{donde}: sobran {sorted(sobra)}")
    textos = {"opcion": lambda: paso["o"], "orden": lambda: paso["o"], "varias": lambda: paso["si"] + paso["no"],
              "completa": lambda: paso["r"] + paso.get("e", []), "clasifica": lambda: sum(paso["g"].values(), []),
              "pares": lambda: [a for a, _ in paso["p"]]}.get(tipo, lambda: [])()
    if len(textos) != len(set(textos)):
        errores.append(f"{donde}: hay opciones repetidas")
    if tipo == "pares" and len({b for _, b in paso["p"]}) != len(paso["p"]):
        errores.append(f"{donde}: descripciones repetidas")
    if tipo == "completa" and paso["f"].count("___") != len(paso["r"]):
        errores.append(f"{donde}: los huecos no coinciden con las respuestas")
    if tipo == "opcion" and len(paso["o"]) < 3:
        errores.append(f"{donde}: necesita al menos 3 opciones")
    if tipo == "lab" and paso["lab"] not in LABS:
        errores.append(f"{donde}: laboratorio desconocido «{paso['lab']}»")
    if "fig" in paso and (len(paso["fig"]) != 1 or not set(paso["fig"]) <= FIGURAS):
        errores.append(f"{donde}: figura no válida")
    if (escena := paso.get("fig", {}).get("escena")) and escena not in ESCENAS:
        errores.append(f"{donde}: escena desconocida «{escena}»")
    return None


def revisar_herramientas(usos, sectores):
    ids = [u["id"] for u in usos] + [t["id"] for u in usos for t in u["herramientas"]]
    for repetido in {i for i in ids if ids.count(i) > 1}:
        errores.append(f"herramientas: id repetido «{repetido}»")
    for uso in usos:
        for t in uso["herramientas"]:
            donde = f"herramienta «{t.get('n', '?')}»"
            if falta := CAMPOS_HERRAMIENTA - set(t):
                errores.append(f"{donde}: faltan {sorted(falta)}")
            if sobra := set(t) - CAMPOS_HERRAMIENTA - {"antes", "s"}:
                errores.append(f"{donde}: sobran {sorted(sobra)}")
            if t.get("s", uso["s"]) not in sectores:
                errores.append(f"{donde}: sector inexistente")
            if t.get("nivel") not in NIVELES:
                errores.append(f"{donde}: nivel desconocido «{t.get('nivel')}»")
            if len(t.get("para", [])) != 3:
                errores.append(f"{donde}: lleva 3 usos en «para»")


def revisar_enlace(fuente):
    origen, url = fuente
    try:
        pedido = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        urllib.request.urlopen(pedido, timeout=15).close()
    except urllib.error.HTTPError as e:
        if e.code == 403:   # muchos sitios rechazan programas, pero abren bien en el navegador
            return avisos.append(f"{origen}: {url} no admite comprobación automática, ábrelo a mano")
        return f"{origen}: {url} respondió {e.code}"
    except OSError as e:
        return f"{origen}: {url} no responde ({e})"
    return None


def main():
    sectores = [leer(f"sectores/{archivo}") for archivo in leer("indice.json")["sectores"]]
    ids = {s["id"] for s in sectores}
    pasos = preguntas = 0
    for n, s in enumerate(sectores, 1):
        if s["id"] != f"u{n:02}":
            errores.append(f"{s['id']}: se esperaba u{n:02}")
        if len(s["lecciones"]) != 4:
            errores.append(f"{s['id']}: cada sector lleva 4 lecciones")
        for i, leccion in enumerate(s["lecciones"], 1):
            if leccion["id"] != f"{s['id']}-l{i}":
                errores.append(f"{leccion['id']}: id fuera de orden")
            for k, paso in enumerate(leccion["pasos"]):
                revisar_paso(f"{leccion['id']}:{k}", paso)
                pasos += 1
                preguntas += paso["t"] not in ("teoria", "lab")
        if len(s["jefe"]["preguntas"]) < 6:
            errores.append(f"{s['id']}: el desafío necesita 6 preguntas o más")
        for k, paso in enumerate(s["jefe"]["preguntas"]):
            revisar_paso(f"{s['id']}-jefe:{k}", paso)
            pasos += 1
            preguntas += 1
    terminos = leer("glosario.json")
    for g in terminos:
        if g["s"] not in ids:
            errores.append(f"glosario «{g['t']}»: sector inexistente")
    usos = leer("herramientas.json")["usos"]
    revisar_herramientas(usos, ids)
    if "--enlaces" in sys.argv:
        fuentes = [(s["id"], f["url"]) for s in sectores for f in s["fuentes"]]
        fuentes += [(t["n"], t["url"]) for u in usos for t in u["herramientas"]]
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as grupo:
            errores.extend(e for e in grupo.map(revisar_enlace, fuentes) if e)
    print(f"{len(sectores)} sectores, {sum(len(s['lecciones']) for s in sectores)} lecciones, {pasos} pasos, {preguntas} preguntas, {len(terminos)} términos, {sum(len(u['herramientas']) for u in usos)} herramientas")
    for a in avisos:
        print("  AVISO", a)
    for e in errores:
        print("  ERROR", e)
    return 1 if errores else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
