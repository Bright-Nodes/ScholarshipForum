"""Local-only BrightNodes development server; standard library only."""
import argparse
import json
import mimetypes
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, parse_qs, unquote
import sys
ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / 'public'
sys.path.insert(0, str(ROOT / 'database'))
from database import connect, initialize, search

class Server(ThreadingHTTPServer):
    daemon_threads = True
    def __init__(self, port=8000, db_path=ROOT/'database'/'brightnodes.db', demo=True):
        self.db_path, self.demo = db_path, demo
        with closing(connect(db_path)) as con:
            initialize(con, demo)
        super().__init__(('127.0.0.1', port), Handler)

class Handler(BaseHTTPRequestHandler):
    def send(self, status, data, mime='application/json; charset=utf-8'):
        if not isinstance(data, bytes):
            data = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Frame-Options', 'DENY')
        self.end_headers()
        if self.command != 'HEAD': self.wfile.write(data)
    def do_HEAD(self): self.do_GET()
    def do_GET(self):
        port = self.server.server_port
        if self.headers.get('Host','').lower() not in {f'localhost:{port}',f'127.0.0.1:{port}'}:
            return self.send(403, {'error':'Use localhost or 127.0.0.1'})
        u = urlsplit(self.path); path = unquote(u.path)
        if path.startswith('/api/'):
            try: return self.api(path, parse_qs(u.query, max_num_fields=12))
            except ValueError: return self.send(400, {'error':'Invalid query parameters'})
            except Exception:
                self.log_error('Database/API request failed')
                return self.send(500, {'error':'Database request failed; check server console'})
        if path == '/': path = '/index.html'
        target = (PUBLIC / path.lstrip('/')).resolve()
        if not target.is_relative_to(PUBLIC) or not target.is_file() or not (target == PUBLIC/'index.html' or target.is_relative_to(PUBLIC/'assets')):
            return self.send(404, {'error':'Not found'})
        mime = 'text/javascript' if target.suffix == '.js' else mimetypes.guess_type(target.name)[0] or 'application/octet-stream'
        return self.send(200, target.read_bytes(), mime)
    def api(self, path, params):
        if path == '/api/health':
            with closing(connect(self.server.db_path)) as con: con.execute('SELECT 1 FROM scholarships LIMIT 1').fetchall()
            return self.send(200, {'status':'ok','mode':'demo' if self.server.demo else 'verified','storage':'SQLite'})
        if path not in ('/api/scholarships','/api/countries','/api/study-levels','/api/funding-types') and not path.startswith('/api/scholarships/'):
            return self.send(404, {'error':'Not found'})
        allowed = {'q','country','level','funding','sort','open_only'}
        if set(params)-allowed or any(len(v)!=1 or len(v[0])>255 for v in params.values()): raise ValueError()
        p = {k:v[0] for k,v in params.items()}; sort=p.get('sort','deadline'); open_only=p.get('open_only','false')
        if sort not in ('deadline','country','title') or open_only not in ('true','false'): raise ValueError()
        with closing(connect(self.server.db_path)) as con:
            rows = search(con, q=p.get('q',''), country=p.get('country',''), level=p.get('level',''), funding=p.get('funding',''), sort=sort, open_only=open_only=='true', demo=self.server.demo)
            # Preserve the original frontend contract and add metadata for date handling.
            for row in rows:
                meta = con.execute('SELECT deadline_type,opening_date,eligibility FROM scholarships WHERE id=?',(row['db_id'],)).fetchone()
                row.update(dict(meta)); row['country'] = row['country'] or ''; row['level'] = row['level'] or ''
        if path == '/api/scholarships': return self.send(200, rows)
        if path.startswith('/api/scholarships/'):
            ident = path.rsplit('/',1)[-1]; row = next((r for r in rows if r['id']==ident),None)
            return self.send(200,row) if row else self.send(404,{'error':'Scholarship not found'})
        field = {'/api/countries':'country','/api/study-levels':'level','/api/funding-types':'funding'}[path]
        return self.send(200, sorted({v for r in rows for v in r[field].split(', ') if v}))

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('--port',type=int,default=8000); p.add_argument('--verified-only',action='store_true'); args=p.parse_args()
    with Server(args.port,demo=not args.verified_only) as server:
        print(f'BrightNodes | SQLite | {"VERIFIED ONLY" if args.verified_only else "DEMO DATA - NOT REAL OPPORTUNITIES"}',flush=True)
        print(f'Open http://localhost:{server.server_port}/ | Ctrl+C to stop',flush=True)
        try: server.serve_forever()
        except KeyboardInterrupt: pass
if __name__=='__main__': main()
