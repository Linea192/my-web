#!/usr/bin/env python3
"""Optional development server for EXPLOITER8. Run: python3 server.py [port]
Serves only the public site files, the games folder (ROM files only), assets and images.
The deployed site is fully static; Python is not needed in production."""
import http.server, importlib.util, os, socket, sys, urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
PUBLIC_FILES = {"index.html", "play.html", "config.js", "games.json", "favicon.ico"}
PUBLIC_DIRS = {"assets", "images", "games", "research"}
ROM_EXT = (".z64", ".n64", ".v64")
MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css",
        ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml",
        ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8"}

def refresh_manifest():
    try:
        spec = importlib.util.spec_from_file_location("genman", os.path.join(ROOT, "scripts", "generate-game-manifest.py"))
        mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
        return len(mod.run(quiet=True))
    except Exception as e:
        print("  (could not refresh games.json: %s)" % e); return None

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)
    def guess_type(self, path):
        return MIME.get(os.path.splitext(path)[1].lower(), "application/octet-stream")
    def _allowed(self):
        p = urllib.parse.unquote(self.path.split("?")[0].split("#")[0])
        if p in ("", "/"): p = "/index.html"
        parts = [x for x in p.split("/") if x]
        if not parts or any(x.startswith(".") or "\\" in x or "\x00" in x for x in parts): return None
        if len(parts) == 1: return p if parts[0] in PUBLIC_FILES else None
        if parts[0] not in PUBLIC_DIRS: return None
        if parts[0] == "games" and not (len(parts) == 2 and parts[1].lower().endswith(ROM_EXT)): return None
        return p
    def do_GET(self):
        p = self._allowed()
        if p is None: return self.send_error(404, "File not found")
        self.path = urllib.parse.quote(p)
        super().do_GET()
    def do_HEAD(self):
        p = self._allowed()
        if p is None: return self.send_error(404, "File not found")
        self.path = urllib.parse.quote(p)
        super().do_HEAD()
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()
    def log_message(self, *a): pass

def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.connect(("10.255.255.255", 1)); return s.getsockname()[0]
    except Exception: return "127.0.0.1"
    finally: s.close()

if __name__ == "__main__":
    n = refresh_manifest()
    srv = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print("\n  EXPLOITER8 is running\n  This computer : http://localhost:%d\n  Same WiFi     : http://%s:%d\n  Games found   : %s\n  (Ctrl+C to stop)\n" % (PORT, lan_ip(), PORT, n))
    try: srv.serve_forever()
    except KeyboardInterrupt: print("\nStopped.")
