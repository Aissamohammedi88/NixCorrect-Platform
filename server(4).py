#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""NixCorrect — serveur de la plateforme. Stdlib pur : aucune installation requise.

  python3 server.py   →  ouvre http://127.0.0.1:8770 dans le navigateur
API :
  GET  /api/health    → état + tailles des dictionnaires
  POST /api/correct   → {"text": "...", "lang": "auto|fr|en|darija"}
"""
import json
import os
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)
from corrector import LANGS, FREQ, correct_text            # noqa: E402

WEB = os.path.join(BASE, "web")
MIME = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8", ".png": "image/png",
        ".svg": "image/svg+xml", ".ico": "image/x-icon"}
VERSION = "1.0"


class Handler(BaseHTTPRequestHandler):
    server_version = "NixCorrect/" + VERSION

    def _send(self, code, body: bytes, ctype="application/json; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in ("/api/health", "/api/langs"):
            payload = {"ok": True, "app": "NixCorrect", "version": VERSION, "langs": LANGS,
                       "dict": {l: len(FREQ[l]) for l in LANGS}}
            return self._send(200, json.dumps(payload, ensure_ascii=False).encode("utf-8"))
        name = "index.html" if path in ("/", "/index.html") else path.lstrip("/")
        fp = os.path.normpath(os.path.join(WEB, name))
        if not fp.startswith(WEB) or not os.path.isfile(fp):
            return self._send(404, b'{"error":"introuvable"}')
        ext = os.path.splitext(fp)[1].lower()
        with open(fp, "rb") as fh:
            body = fh.read()
        self._send(200, body, MIME.get(ext, "application/octet-stream"))

    def do_POST(self):
        if self.path.split("?")[0] != "/api/correct":
            return self._send(404, b'{"error":"introuvable"}')
        try:
            n = int(self.headers.get("Content-Length", 0) or 0)
            data = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return self._send(400, b'{"error":"json invalide"}')
        text = str(data.get("text", ""))[:20000]
        lang = str(data.get("lang", "auto")).lower()
        if lang not in ("auto",) + tuple(LANGS):
            lang = "auto"
        res = correct_text(text, lang)
        return self._send(200, json.dumps(res, ensure_ascii=False).encode("utf-8"))

    def log_message(self, fmt, *args):
        sys.stdout.write("[NixCorrect] " + (fmt % args) + "\n")


def main():
    srv, port = None, None
    for p in range(8770, 8780):
        try:
            srv = ThreadingHTTPServer(("127.0.0.1", p), Handler)
            port = p
            break
        except OSError:
            continue
    if srv is None:
        print("✗ aucun port libre dans 8770-8779")
        sys.exit(1)
    url = "http://127.0.0.1:%d" % port
    print("=" * 62)
    print("  NixCorrect v%s — plateforme d'autocorrection avec dictée et voix" % VERSION)
    print("  → " + url + "  (le navigateur va s'ouvrir seul)")
    print("  dictionnaires : " + ", ".join("%s=%d" % (l, len(FREQ[l])) for l in LANGS))
    print("  Ctrl+C pour arrêter")
    print("=" * 62)
    threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n[NixCorrect] arrêt propre")


if __name__ == "__main__":
    main()
