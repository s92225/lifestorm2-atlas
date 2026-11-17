"""Serve the atlas on one private IPv4 address, no index listing or proxy use."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address, IPv4Network
import argparse
from pathlib import Path

PRIVATE = tuple(IPv4Network(x) for x in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16'))


class LANOnly(SimpleHTTPRequestHandler):
    def _permitted(self):
        if self.headers.get_all('Host') != [f'{self.server.bound_host}:{self.server.server_port}']:
            self.send_error(403)
            return False
        if IPv4Address(self.client_address[0]) not in self.server.lan:
            self.send_error(403)
            return False
        return True

    def do_GET(self):
        if self._permitted():
            super().do_GET()

    def do_HEAD(self):
        if self._permitted():
            super().do_HEAD()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def end_headers(self):
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('X-Robots-Tag','noindex, nofollow')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Cache-Control','no-cache')
        super().end_headers()


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--bind', required=True, type=IPv4Address)
    p.add_argument('--network', required=True, type=IPv4Network)
    p.add_argument('--port', required=True, type=int)
    p.add_argument('--directory', required=True, type=Path)
    args = p.parse_args()
    if not (args.bind in args.network and any(args.network.subnet_of(x) for x in PRIVATE)):
        p.error('Bind address and client network must be private and share the same subnet.')
    root = args.directory.resolve(strict=True)
    if not root.is_dir() or not (root/'index.html').is_file():
        p.error('Expected the assembled atlas web root.')
    handler = partial(LANOnly,directory=str(root))
    with ThreadingHTTPServer((str(args.bind),args.port),handler) as server:
        server.bound_host = args.bind
        server.lan = args.network
        server.serve_forever()


if __name__ == '__main__':
    main()
