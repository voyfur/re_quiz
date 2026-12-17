"""Vercel Python Serverless entrypoint for Race Expert Quiz API."""

from __future__ import annotations

import importlib.util
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

_server_spec = importlib.util.spec_from_file_location("race_expert_root_server", str(ROOT / "server.py"))
_server_mod = importlib.util.module_from_spec(_server_spec)
_server_spec.loader.exec_module(_server_mod)
QuizHTTPHandler = _server_mod.QuizHTTPHandler


class handler(QuizHTTPHandler):
    """Vercel BaseHTTPRequestHandler wrapper preserving original /api/* routes."""

    def _normalize_vercel_path(self) -> None:
        parsed = urllib.parse.urlsplit(self.path)
        if parsed.path != "/api/index.py":
            return
        query_items = urllib.parse.parse_qsl(parsed.query, keep_blank_values=True)
        route_val = ""
        remaining: list[tuple[str, str]] = []
        for k, v in query_items:
            if k == "__route" and not route_val:
                route_val = v.lstrip("/")
            else:
                remaining.append((k, v))
        new_path = f"/api/{route_val}" if route_val else "/api/health"
        new_query = urllib.parse.urlencode(remaining)
        self.path = f"{new_path}?{new_query}" if new_query else new_path

    def do_GET(self) -> None:
        self._normalize_vercel_path()
        super().do_GET()

    def do_HEAD(self) -> None:
        self._normalize_vercel_path()
        super().do_HEAD()

    def do_POST(self) -> None:
        self._normalize_vercel_path()
        super().do_POST()

    def do_OPTIONS(self) -> None:
        self._normalize_vercel_path()
        super().do_OPTIONS()
