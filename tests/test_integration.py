import json, tempfile, threading, unittest, sys
from pathlib import Path
from urllib.request import urlopen
from urllib.error import HTTPError
from contextlib import closing
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from server import Server, connect
class Integration(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(); self.server=Server(0,Path(self.temp.name)/'test.db'); self.thread=threading.Thread(target=self.server.serve_forever,daemon=True); self.thread.start(); self.base=f'http://127.0.0.1:{self.server.server_port}'
    def tearDown(self):
        self.server.shutdown(); self.server.server_close(); self.thread.join(); self.temp.cleanup()
    def get(self,path):
        with urlopen(self.base+path) as r: return json.load(r)
    def test_http(self):
        self.assertEqual(self.get('/api/health')['storage'],'SQLite'); self.assertEqual(len(self.get('/api/scholarships')),12)
        self.assertEqual(self.get('/api/scholarships/s01')['title'],'Global Excellence Scholarship')
        self.assertEqual([r['id'] for r in self.get('/api/scholarships?country=Canada&level=Masters&funding=Fully+Funded')],['s01'])
        self.assertEqual(len(self.get('/api/countries')),11)
        with urlopen(self.base+'/') as r: self.assertIn(b'databaseStatus',r.read())
        with urlopen(self.base+'/assets/js/data/api.js') as r: self.assertIn(b'/api/scholarships',r.read())
    def test_live_database(self):
        with closing(connect(self.server.db_path)) as con, con: con.execute("UPDATE scholarships SET title='Changed by SQL' WHERE legacy_id='s01'")
        self.assertEqual(self.get('/api/scholarships/s01')['title'],'Changed by SQL')
    def test_private_paths_and_invalid_query(self):
        for path,status in [('/database/brightnodes.db',404),('/server.py',404),('/assets/../../database/brightnodes.db',404),('/api/scholarships?sort=invalid',400)]:
            with self.assertRaises(HTTPError) as e: self.get(path)
            self.assertEqual(e.exception.code,status)
    def test_verified_mode(self):
        self.server.demo=False; self.assertEqual(self.get('/api/scholarships'),[])
if __name__=='__main__': unittest.main(verbosity=2)
