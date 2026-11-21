"""Serve the atlas on one private IPv4 address, no index listing or proxy use."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address, IPv4Network
import argparse
import os
import re
from pathlib import Path

PRIVATE = tuple(IPv4Network(x) for x in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16'))


class LANOnly(SimpleHTTPRequestHandler):
    def send_head(self):
        # The public URL is independent of the on-disk atlas directory.
        path, sep, query = self.path.partition('?')
        entry='/ls2-database/atlas-preview.html'
        if path in (entry, '/index.html', '/ls2-database', '/ls2-database/', '/ls2-database/index.html'):
            self.send_response(302)
            # Browsers carry the original fragment when Location has no fragment.
            self.send_header('Location', '/' + sep + query)
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None
        target = None
        if path == '/':
            target = entry
        elif (path.startswith(('/assets/', '/research/')) or
              re.fullmatch(r'/(?:[\w-]+\.(?:js|css)|LifeStorm2-[^/]+\.md)', path)):
            target = '/ls2-database' + path
        if target is None:
            return super().send_head()
        original=self.path
        try:
            self.path=target + sep + query
            return super().send_head()
        finally:
            self.path=original

    def do_POST(self):
        if not self._permitted():
            return
        if self.path != '/api/feedback' or not getattr(self.server, 'feedback_origin', None):
            return self.send_error(404)
        from feedback import Handler
        return Handler.do_POST(self)

    def allowed(self):
        return self.headers.get_all('Origin') == [self.server.feedback_origin]

    def reply(self, status, doc=None):
        from feedback import Handler
        return Handler.reply(self, status, doc)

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
        if self.command != 'POST':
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
        origin=os.environ.get('ATLAS_FEEDBACK_ORIGIN')
        store=os.environ.get('STATE_DIRECTORY')
        if origin:
            if not store or not origin.startswith('https://'):
                p.error('Feedback requires an HTTPS origin and a private state directory.')
            server.root=Path(store).resolve(strict=True)
            if root == server.root or root in server.root.parents:
                p.error('The inbox must be outside the site.')
            server.feedback_origin=origin
            server.defer_reports=True
        server.serve_forever()


if __name__ == '__main__':
    main()
