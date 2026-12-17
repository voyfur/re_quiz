import importlib.util
import json
import threading
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent


def _load_vercel_handler():
    handler_path = ROOT / "api" / "index.py"
    spec = importlib.util.spec_from_file_location("vercel_api_index", str(handler_path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.handler


@pytest.fixture(scope="module")
def vercel_server():
    handler_cls = _load_vercel_handler()
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler_cls)
    host, port = srv.server_address
    thread = threading.Thread(target=srv.serve_forever, daemon=True)
    thread.start()
    yield f"http://{host}:{port}"
    srv.shutdown()
    srv.server_close()


def test_vercel_rewrite_health(vercel_server):
    with urllib.request.urlopen(f"{vercel_server}/api/index.py?__route=health", timeout=5) as resp:
        assert resp.status == 200
        data = json.loads(resp.read().decode("utf-8"))
        assert data["status"] == "ok"
        assert data["running_catalog_count"] >= 400


def test_vercel_rewrite_generate_sport_box(vercel_server):
    payload = json.dumps({"sport": "cycling", "distance_format": "medium", "price_tier": "standard"}).encode("utf-8")
    req = urllib.request.Request(
        f"{vercel_server}/api/index.py?__route=generate-sport-box",
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=5) as resp:
        assert resp.status == 200
        box = json.loads(resp.read().decode("utf-8"))
        assert box["total_base_price"] > 0
        assert "energy" in box["slots"]
