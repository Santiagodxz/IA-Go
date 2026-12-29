"""Servidor local de IA-Go.

Uso:  python servidor.py            abre el navegador en http://localhost:8123
      python servidor.py --sin-navegador
"""
import http.server
import pathlib
import sys
import webbrowser

PUERTO = 8123
RAIZ = pathlib.Path(__file__).resolve().parent


class Manejador(http.server.SimpleHTTPRequestHandler):
    # En Windows el registro puede asociar .js a text/plain y el navegador
    # rechaza los módulos; por eso los tipos se fijan aquí.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".svg": "image/svg+xml",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(RAIZ), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, formato, *args):
        if len(args) > 1 and str(args[1]).startswith(("4", "5")):
            super().log_message(formato, *args)


class Servidor(http.server.ThreadingHTTPServer):
    # La cola por defecto es de 5: con varias pestañas a la vez se rechazaban archivos.
    request_queue_size = 128


if __name__ == "__main__":
    url = f"http://localhost:{PUERTO}"
    with Servidor(("127.0.0.1", PUERTO), Manejador) as servidor:
        print(f"IA-Go en {url}  (Ctrl+C para salir)")
        if "--sin-navegador" not in sys.argv:
            webbrowser.open(url)
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            print("Hasta pronto.")
