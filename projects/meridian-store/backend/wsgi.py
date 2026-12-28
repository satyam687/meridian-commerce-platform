"""WSGI entrypoint for PythonAnywhere (and Gunicorn / uWSGI / mod_wsgi).

Wraps the existing MeridianHandler so every API endpoint and static frontend
file works identically on PythonAnywhere's free Beginner plan (zero dependencies).
"""

from __future__ import annotations

import io
import sys
from pathlib import Path
from typing import Any, Callable, Iterable

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.server import MeridianHandler


class _DummyHeaders:
    """Minimal email.message-like header reader matching BaseHTTPRequestHandler."""

    def __init__(self, environ: dict[str, Any]) -> None:
        self._headers: dict[str, str] = {}
        for k, v in environ.items():
            if k.startswith("HTTP_"):
                name = k[5:].replace("_", "-").title()
                self._headers[name.lower()] = str(v)
        if environ.get("CONTENT_TYPE"):
            self._headers["content-type"] = str(environ["CONTENT_TYPE"])
        if environ.get("CONTENT_LENGTH"):
            self._headers["content-length"] = str(environ["CONTENT_LENGTH"])

    def get(self, name: str, default: Any = None) -> Any:
        return self._headers.get(name.lower(), default)


class _WSGIHandler(MeridianHandler):
    """Adapts MeridianHandler to execute a single WSGI request in memory."""

    def __init__(self, environ: dict[str, Any]) -> None:
        self.command = environ.get("REQUEST_METHOD", "GET").upper()
        path = environ.get("PATH_INFO", "/") or "/"
        qs = environ.get("QUERY_STRING", "")
        self.path = f"{path}?{qs}" if qs else path
        self.headers = _DummyHeaders(environ)  # type: ignore[assignment]
        self.request_version = environ.get("SERVER_PROTOCOL", "HTTP/1.1")

        content_len = int(environ.get("CONTENT_LENGTH") or 0)
        body = environ["wsgi.input"].read(content_len) if content_len > 0 else b""
        self.rfile = io.BytesIO(body)
        self.wfile = io.BytesIO()

        self._status_code = 200
        self._status_msg = "OK"
        self._resp_headers: list[tuple[str, str]] = []

    def send_response(self, code: int, message: str | None = None) -> None:
        self._status_code = int(code)
        self._status_msg = message or {
            200: "OK",
            201: "Created",
            204: "No Content",
            400: "Bad Request",
            401: "Unauthorized",
            404: "Not Found",
            409: "Conflict",
            500: "Internal Server Error",
        }.get(int(code), "OK")

    def send_header(self, keyword: str, value: str) -> None:
        # Avoid hop-by-hop / duplicate content-length issues under WSGI
        if keyword.lower() == "content-length":
            self._resp_headers = [(k, v) for k, v in self._resp_headers if k.lower() != "content-length"]
        self._resp_headers.append((keyword, str(value)))

    def end_headers(self) -> None:
        return None

    def log_message(self, format: str, *args: Any) -> None:
        return None

    def dispatch(self) -> tuple[str, list[tuple[str, str]], list[bytes]]:
        method_map = {
            "GET": self.do_GET,
            "POST": self.do_POST,
            "PATCH": self.do_PATCH,
            "DELETE": self.do_DELETE,
            "OPTIONS": self.do_OPTIONS,
        }
        fn = method_map.get(self.command)
        if fn is None:
            self._send_json({"error": f"Method {self.command} not allowed"}, 405)
        else:
            fn()
        raw = self.wfile.getvalue()
        if not any(k.lower() == "content-length" for k, _ in self._resp_headers):
            self._resp_headers.append(("Content-Length", str(len(raw))))
        return f"{self._status_code} {self._status_msg}", self._resp_headers, [raw]


def application(environ: dict[str, Any], start_response: Callable[..., Any]) -> Iterable[bytes]:
    """Standard WSGI callable consumed by PythonAnywhere."""
    handler = _WSGIHandler(environ)
    status, headers, body_chunks = handler.dispatch()
    start_response(status, headers)
    return body_chunks
