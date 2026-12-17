#!/usr/bin/env python3
"""Race Expert Quiz Production Server.

Serves the standalone bilingual Race Expert Quiz, live stock checks from OpenCart MySQL,
recommendation API, AI Consultant via GPT Luna, and Telegram submissions.
"""

from __future__ import annotations

import gzip
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request
import urllib.parse
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
INDEX_PATH = ROOT / "public" / "runner_box.html"

MAX_BODY = 200_000

try:
    from stock_checker import check_stock
except ImportError:
    def check_stock(skus):
        return {}

try:
    from runner_box_engine import generate_runner_box
except ImportError:
    generate_runner_box = None

try:
    from multi_sport_engine import generate_custom_sport_box
except ImportError:
    generate_custom_sport_box = None

try:
    from luna_box_consultant import consult_luna_for_box
except ImportError:
    consult_luna_for_box = None



def read_dotenv(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    try:
        if not path.is_file():
            return values
    except Exception:
        return values
    try:
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            values[k.strip()] = v.strip().strip('"').strip("'")
    except Exception:
        pass
    return values


def load_config() -> dict[str, str]:
    config = {}
    for env_file in [
        ROOT / ".env",
        Path("/etc/race-expert-quiz/telegram.env"),
        Path("/etc/race-expert-quiz/mysql.env"),
        Path("/etc/race-expert-quiz/openai.env"),
    ]:
        config.update(read_dotenv(env_file))
    for k, v in os.environ.items():
        config[k] = v
    return config


CONFIG = load_config()

def _load_json_or_gz(path: Path):
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    gz_path = path.with_name(path.name + ".gz")
    if gz_path.exists():
        with gzip.open(gz_path, "rt", encoding="utf-8") as f:
            return json.load(f)
    return None


RUNNING_CATALOG_PATH = ROOT / "running_catalog.json"
RUNNING_CATALOG = []
if RUNNING_CATALOG_PATH.exists() or RUNNING_CATALOG_PATH.with_name(RUNNING_CATALOG_PATH.name + ".gz").exists():
    try:
        RUNNING_CATALOG = _load_json_or_gz(RUNNING_CATALOG_PATH) or []
        print(f"Loaded {len(RUNNING_CATALOG)} running catalog items.")
    except Exception as e:
        print(f"Warning: Failed to load running_catalog.json: {e}")


class QuizHTTPHandler(BaseHTTPRequestHandler):
    server_version = "RaceExpertQuiz/2.0"

    def send_json(self, status: int, payload: dict, is_head: bool = False) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS, HEAD")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        if not is_head:
            self.wfile.write(body)

    def _send_html(self, file_path: Path, is_head: bool = False) -> None:
        if not file_path.is_file():
            self.send_error(404, f"{file_path.name} not found")
            return
        body = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://fonts.googleapis.com https://fonts.gstatic.com; "
            "connect-src 'self' https:; "
            "img-src 'self' data: https:;"
        )
        self.end_headers()
        if not is_head:
            self.wfile.write(body)

    def _send_static_file(self, local_file: Path, is_head: bool = False) -> None:
        content_type = mimetypes.guess_type(str(local_file))[0] or "application/octet-stream"
        body = local_file.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if not is_head:
            self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS, HEAD")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def _handle_get_or_head(self, is_head: bool = False) -> None:
        path = self.path.split("?")[0]
        if path in {"", "/", "/index.html", "/quiz.html"}:
            self._send_html(INDEX_PATH, is_head=is_head)
            return

        if path in {"/runner-box", "/box", "/runner_box.html", "/sport-box", "/sport-box.html"}:
            box_path = ROOT / "public" / "runner_box.html"
            self._send_html(box_path, is_head=is_head)
            return

        if path == "/api/health":
            self.send_json(200, {
                "status": "ok",
                "app": "Race Expert Quiz",
                "running_catalog_count": len(RUNNING_CATALOG),
                "ai_enabled": bool(consult_luna_for_box),
                "timestamp": datetime.now(ZoneInfo("Europe/Kyiv")).isoformat(),
            }, is_head=is_head)
            return

        # Fallback to local static files in public directory
        # Strictly prevent path traversal and disallow access outside public directory
        public_dirs = [ROOT / "public"]

        clean_path = path.lstrip("/")
        # Disallow hidden files or sensitive file patterns
        if ".." in clean_path or clean_path.startswith("."):
            self.send_error(403)
            return

        disallowed_exts = (".env", ".py", ".sh", ".yml", ".yaml", ".ini", ".jsonl", ".md", ".txt", ".php", ".git", ".bak")
        if clean_path.lower().endswith(disallowed_exts):
            self.send_error(403)
            return

        for search_dir in public_dirs:
            try:
                local_file = (search_dir / clean_path).resolve()
                if local_file.is_file() and local_file.is_relative_to(search_dir.resolve()):
                    self._send_static_file(local_file, is_head=is_head)
                    return
            except Exception:
                pass

        self.send_error(404)

    def do_HEAD(self) -> None:
        self._handle_get_or_head(is_head=True)

    def do_GET(self) -> None:
        self._handle_get_or_head(is_head=False)

    def do_POST(self) -> None:
        path = self.path.split("?")[0]
        if path not in {"/api/check-stock", "/api/submit", "/api/generate-runner-box", "/api/generate-sport-box", "/api/luna-consult-box"}:
            self.send_error(404)
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json(400, {"error": "Invalid Content-Length"})
            return
        if length < 0:
            self.send_json(400, {"error": "Content-Length cannot be negative"})
            return
        if length == 0:
            self.send_json(400, {"error": "Body cannot be empty"})
            return
        if length > MAX_BODY:
            self.send_json(413, {"error": "Body too large"})
            return

        try:
            body_bytes = self.rfile.read(length)
            payload = json.loads(body_bytes.decode("utf-8"))
        except Exception:
            self.send_json(400, {"error": "Invalid UTF-8 JSON"})
            return

        if not isinstance(payload, dict):
            self.send_json(400, {"error": "JSON payload must be an object"})
            return

        if path == "/api/check-stock":
            skus = payload.get("skus", [])
            if not isinstance(skus, list):
                self.send_json(400, {"error": "skus must be a list"})
                return
            clean_skus = [str(s).strip() for s in skus if s is not None and str(s).strip()]
            stock_data = check_stock(clean_skus)
            self.send_json(200, {"ok": True, "stocks": stock_data})
            return

        if path == "/api/submit":
            token = CONFIG.get("TELEGRAM_BOT_TOKEN") or CONFIG.get("TELEGRA_BOT_TOKEN")
            user_id = CONFIG.get("TELEGRAM_USER_ID")
            if not token or not user_id:
                self.send_json(500, {"ok": False, "message": "Telegram notifications not configured."})
                return
            try:
                msg = f"🛒 Заявка з Race Expert Quiz\nЧас: {datetime.now(ZoneInfo('Europe/Kyiv')).strftime('%Y-%m-%d %H:%M')}\n\nДані:\n{json.dumps(payload, ensure_ascii=False, indent=2)}"
                send_data = urllib.parse.urlencode({
                    "chat_id": user_id,
                    "text": msg[:4000]
                }).encode("utf-8")
                req = urllib.request.Request(
                    f"https://api.telegram.org/bot{token}/sendMessage",
                    data=send_data,
                    headers={"Content-Type": "application/x-www-form-urlencoded"},
                    method="POST"
                )
                with urllib.request.urlopen(req, timeout=10) as r:
                    res = json.loads(r.read().decode("utf-8"))
                    self.send_json(200, {"ok": res.get("ok", False)})
            except Exception as e:
                sys.stderr.write(f"[Submit] Telegram notification failed: {type(e).__name__}\n")
                self.send_json(500, {"ok": False, "message": "Failed to send Telegram notification."})
            return

        if path in {"/api/generate-runner-box", "/api/generate-sport-box"}:
            sport = payload.get("sport", "running")
            try:
                if generate_custom_sport_box:
                    box = generate_custom_sport_box(sport, payload)
                    self.send_json(200, box)
                    return
                elif generate_runner_box and RUNNING_CATALOG:
                    box = generate_runner_box(payload, RUNNING_CATALOG)
                    self.send_json(200, box)
                    return
                else:
                    self.send_json(500, {"error": "Box engine not available"})
                    return
            except Exception as e:
                self.send_json(500, {"error": f"Failed to generate box: {e}"})
            return

        if path == "/api/luna-consult-box":
            if not consult_luna_for_box:
                self.send_json(500, {"error": "Luna consultant module not available"})
                return
            try:
                user_inputs = payload.get("user_inputs", {})
                generated_box = payload.get("generated_box", {})
                locale = payload.get("locale", "uk")
                result = consult_luna_for_box(user_inputs, generated_box, locale)
                self.send_json(200, result)
            except Exception as e:
                self.send_json(500, {"error": f"Luna consultation error: {e}"})
            return




class QuizHTTPServer(ThreadingHTTPServer):
    request_queue_size = 64


def main():
    host = os.environ.get("BIND_HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    server = QuizHTTPServer((host, port), QuizHTTPHandler)
    print(f"Race Expert Quiz Server running on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
