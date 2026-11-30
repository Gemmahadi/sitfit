#!/usr/bin/env python3
"""Local no-auth forward proxy for Chromium/Playwright in this VM.

Listens on 127.0.0.1:18080 without auth. Forwards CONNECT tunnels (and plain
HTTP requests) to the Hatch egress proxy, adding its rotating credentials.
Chromium cannot reliably do proxy auth here, so this hop exists only so the
browser can reach the internet. It binds localhost only.

Usage: python3 local-proxy.py [port]   (reads https_proxy env for upstream)
"""
import base64
import os
import select
import socket
import sys
import threading
from urllib.parse import urlparse

LISTEN_HOST = "127.0.0.1"
LISTEN_PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 18080

_up = urlparse(os.environ.get("https_proxy") or os.environ.get("http_proxy") or "")
UP_HOST, UP_PORT = _up.hostname, _up.port
UP_AUTH = ""
if _up.username:
    UP_AUTH = base64.b64encode(f"{_up.username}:{_up.password or ''}".encode()).decode()
if not UP_HOST:
    print("no https_proxy in env, exiting", file=sys.stderr)
    sys.exit(1)

BUF = 65536


def relay(a, b):
    try:
        while True:
            r, _, _ = select.select([a, b], [], [], 60)
            if not r:
                break
            for s in r:
                data = s.recv(BUF)
                if not data:
                    return
                (b if s is a else a).sendall(data)
    except OSError:
        pass
    finally:
        for s in (a, b):
            try:
                s.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            s.close()


def handle(client):
    try:
        req = b""
        while b"\r\n\r\n" not in req:
            chunk = client.recv(BUF)
            if not chunk:
                return
            req += chunk
            if len(req) > 65536:
                return
        head, _, _ = req.partition(b"\r\n\r\n")
        line = head.split(b"\r\n", 1)[0].decode("latin1")
        parts = line.split(" ")
        if len(parts) < 2:
            return
        method, target = parts[0], parts[1]
        upstream = socket.create_connection((UP_HOST, UP_PORT), timeout=30)
        if method.upper() == "CONNECT":
            upstream.sendall(
                f"CONNECT {target} HTTP/1.1\r\nHost: {target}\r\n".encode()
                + (f"Proxy-Authorization: Basic {UP_AUTH}\r\n".encode() if UP_AUTH else b"")
                + b"Proxy-Connection: keep-alive\r\n\r\n"
            )
            resp = b""
            while b"\r\n\r\n" not in resp:
                chunk = upstream.recv(BUF)
                if not chunk:
                    upstream.close()
                    return
                resp += chunk
            if b" 200 " not in resp.split(b"\r\n", 1)[0]:
                client.sendall(b"HTTP/1.1 502 Bad Gateway\r\n\r\n")
                upstream.close()
                return
            client.sendall(b"HTTP/1.1 200 Connection Established\r\n\r\n")
            relay(client, upstream)
        else:
            # Plain HTTP: forward the absolute-form request as-is, adding auth.
            lines = head.split(b"\r\n")
            out = [lines[0]]
            seen_auth = False
            for ln in lines[1:]:
                if ln.lower().startswith(b"proxy-authorization:"):
                    seen_auth = True
                    continue
                out.append(ln)
            if UP_AUTH and not seen_auth:
                out.append(f"Proxy-Authorization: Basic {UP_AUTH}".encode())
            upstream.sendall(b"\r\n".join(out) + b"\r\n\r\n" + req[len(head) + 4:])
            relay(client, upstream)
    except OSError:
        pass
    finally:
        try:
            client.close()
        except OSError:
            pass


def main():
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind((LISTEN_HOST, LISTEN_PORT))
    srv.listen(50)
    print(f"local proxy on {LISTEN_HOST}:{LISTEN_PORT} -> {UP_HOST}:{UP_PORT}", flush=True)
    while True:
        client, _ = srv.accept()
        threading.Thread(target=handle, args=(client,), daemon=True).start()


if __name__ == "__main__":
    main()
