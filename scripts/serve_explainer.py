#!/usr/bin/env python3
"""Serve Three.js + D3.js explainer and /api/audit JSON backed by SQLite.

Verified references:
- Three.js Visual & Interactive Encyclopedia:
  https://neuralpixelgames.github.io/threejs-visual-guide/
- D3.js Data Visualization Guide:
  https://dev.to/webjoe/creating-interactive-data-visualizations-with-d3js-2i08
- Kou, S. (2003). Welding Metallurgy (2nd ed.). ISBN: 0-471-43491-4.
  https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf
"""

from __future__ import annotations

import argparse
import json
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from init_audit_db import DB_PATH, init_db

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT_DIR / "web"


def query_audit_payload(db_path: Path) -> dict:
    with sqlite3.connect(db_path) as conn:
        conn.row_factory = sqlite3.Row
        sources = [dict(r) for r in conn.execute("SELECT * FROM sources ORDER BY source_id")]
        methods = [
            dict(r)
            for r in conn.execute(
                """
                SELECT m.*, s.title AS source_title, s.citation_type, s.locator, s.url AS source_url
                FROM method_evaluations m
                JOIN sources s ON m.source_id = s.source_id
                ORDER BY m.joint_efficacy_score DESC
                """
            )
        ]
        claims = [
            dict(r)
            for r in conn.execute(
                """
                SELECT c.*, s.title AS source_title, s.citation_type, s.locator, s.url AS source_url
                FROM video_audit_claims c
                JOIN sources s ON c.source_id = s.source_id
                ORDER BY c.claim_id ASC
                """
            )
        ]
    return {"sources": sources, "methods": methods, "claims": claims}


class ExplainerHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, db_path: Path = DB_PATH, **kwargs):
        self.db_path = db_path
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/audit":
            payload = query_audit_payload(self.db_path)
            body = json.dumps(payload, indent=2).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


def main() -> None:
    parser = argparse.ArgumentParser(description="Serve Three.js + D3.js audit explainer.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()

    init_db(DB_PATH)
    handler = lambda *a, **kw: ExplainerHandler(*a, db_path=DB_PATH, **kw)
    server = ThreadingHTTPServer((args.host, args.port), handler)
    print(f"Serving explainer at http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
