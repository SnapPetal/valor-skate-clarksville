#!/usr/bin/env python3
"""Lightweight local dev server for Valor Skate & Serve (Clarksville, TN).
Serves static files + HTMX partials and handles POST /api/connect.
"""

import html
import json
import os
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs

PORT = int(os.environ.get("PORT", "8080"))
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(ROOT_DIR, "public")
SUBMISSIONS_FILE = os.path.join(ROOT_DIR, "submissions.jsonl")


class ValorHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PUBLIC_DIR, **kwargs)

    def do_POST(self):
        if self.path == "/api/connect":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8", errors="replace")
            fields = parse_qs(raw)

            name = (fields.get("name", [""])[0]).strip() or "Friend"
            email = (fields.get("email", [""])[0]).strip()
            interest = (fields.get("interest", ["General"])[0]).strip()
            message = (fields.get("message", [""])[0]).strip()

            entry = {
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "name": name,
                "email": email,
                "interest": interest,
                "message": message,
            }
            with open(SUBMISSIONS_FILE, "a", encoding="utf-8") as f:
                f.write(json.dumps(entry) + "\n")

            safe_name = html.escape(name)
            safe_interest = html.escape(interest)
            response_html = f"""
<div class="form-success">
  <h4>Stoked to meet you, {safe_name}!</h4>
  <p>
    Thanks for connecting with <strong>Valor Skate &amp; Serve — Clarksville</strong>
    ({safe_interest}). We'll reach out as soon as our next skatepark meetup and launch dates are set.
  </p>
  <button
    type="button"
    class="btn btn--outline"
    hx-get="/partials/connect-form.html"
    hx-target="#connect-form-wrap"
    hx-swap="innerHTML swap:120ms"
  >
    Send Another Note
  </button>
</div>
"""
            encoded = response_html.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)
            return

        self.send_error(404, "Not Found")


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), ValorHandler)
    print(f"Valor Skate & Serve dev server running at http://127.0.0.1:{PORT}")
    server.serve_forever()
