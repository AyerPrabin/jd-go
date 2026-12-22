"""Local JD Go demo. Only static frontend files and the trip API are served."""
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import re
import mimetypes
import os
from pathlib import Path
import sqlite3
from urllib.parse import urlsplit
from uuid import UUID

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ['LOCALAPPDATA']) / 'JDGo' / 'trips.sqlite3'
PORT = 8765
FILES = {'index.html', 'account.html', 'partner.html', 'go.css', 'demo.js',
         'vehicles.js', 'images/jd-go.svg', 'images/rides.png', 'history.css', 'history.js'}
FILES.update(f'{name}.{ext}' for name in ('login','user','rider','user-history','rider-history')
             for ext in ('html','css','js'))
FILES.update({'home.js', 'home.css', 'pricing.js'})
PRICING = json.loads((ROOT / 'pricing.js').read_text(encoding='utf-8-sig').split('=',1)[1].strip().rstrip(';'))
POINTS = {key.casefold(): value for key,value in PRICING['points'].items()}

def point(text):
    pair = [v.strip() for v in text.split(',')]
    if len(pair) == 2 and all(re.fullmatch(r'-?[0-9]+(?:\.[0-9]+)?',v) for v in pair):
        lat, lon = map(float,pair)
        if abs(lat) <= 90 and abs(lon) <= 180:
            return lat,lon
    return POINTS.get(text.casefold())

def fare(kind, option, pickup, dest, trip):
    if kind not in ('Ride','Parcel'):
        raise ValueError
    base,rate = PRICING[kind][option]
    units = trip['units']
    if type(units) is not int or units < 1:
        raise ValueError
    start,end = point(pickup),point(dest)
    if start and end:
        a,b = map(math.radians,start)
        c,d = map(math.radians,end)
        h = math.sin((c-a)/2)**2 + math.cos(a)*math.cos(c)*math.sin((d-b)/2)**2
        expected = max(1,math.floor(127420 * math.asin(math.sqrt(min(1,h))) + 0.5))
        if h == 0 or expected != units:
            raise ValueError
    elif units > 5000:
        raise ValueError
    price = base + (units*rate + 5)//10
    if trip['price'] != price:
        raise ValueError
    return price

STEPS = {'Cancelled':('user','Requested'), 'Accepted':('rider','Requested'),
         'In progress':('rider','Accepted'), 'Completed':('rider','In progress')}

def init():
    DB.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS trips (
            id TEXT PRIMARY KEY, user TEXT NOT NULL, rider TEXT,
            kind TEXT NOT NULL, option TEXT NOT NULL, price INTEGER NOT NULL,
            pickup TEXT NOT NULL, destination TEXT NOT NULL, contents TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Requested',
            created TEXT DEFAULT CURRENT_TIMESTAMP, updated TEXT DEFAULT CURRENT_TIMESTAMP)""")
        for col in ('user','rider','status'):
            db.execute(f'CREATE INDEX IF NOT EXISTS trips_{col} ON trips({col},status)')

def field(data, key, limit=100):
    value = data[key]
    if not isinstance(value,str) or not 0 < len(value.strip()) <= limit:
        raise ValueError
    return value.strip()

def trips(data):
    action = data['action']
    role = field(data,'role')
    name = field(data,'name',30).casefold()
    if role not in ('user','rider'):
        raise ValueError
    with closing(sqlite3.connect(DB)) as db, db:
        db.row_factory = sqlite3.Row
        if action == 'create' and role == 'user':
            trip = data['trip']
            kind, option = trip['kind'], trip['option']
            pickup, dest = field(trip,'from'), field(trip,'to')
            if pickup.casefold() == dest.casefold():
                raise ValueError
            contents = field(trip,'contents',60) if kind == 'Parcel' else ''
            db.execute("""INSERT INTO trips(id,user,kind,option,price,pickup,destination,contents)
                        VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING""",
                       (str(UUID(trip['id'])),name,kind,option,fare(kind,option,pickup,dest,trip),pickup,dest,contents))
            return {'ok':True}
        if action == 'change':
            status = data['status']
            allowed, previous = STEPS[status]
            if allowed != role:
                raise ValueError
            db.execute('BEGIN IMMEDIATE')
            if status == 'Accepted' and db.execute(
                "SELECT 1 FROM trips WHERE rider=? AND status IN ('Accepted','In progress')",(name,)
            ).fetchone():
                raise RuntimeError
            row = db.execute('SELECT * FROM trips WHERE id=?',(data['id'],)).fetchone()
            if not row or row['status'] != previous or (status != 'Accepted' and row[role] != name):
                raise RuntimeError
            db.execute('UPDATE trips SET status=?, rider=?, updated=CURRENT_TIMESTAMP WHERE id=?',
                       (status, name if role == 'rider' else None, row['id']))
            return {'ok':True}
        if action not in ('history','active'):
            raise ValueError
        where = role + ' = ?'
        if action == 'history':
            where += " AND status IN ('Cancelled','Completed')"
        else:
            where += " AND status IN ('Requested','Accepted','In progress')"
            if role == 'rider' and data.get('online') is True:
                where += " OR status='Requested'"
        rows = db.execute("""SELECT id,kind,option,price,pickup AS 'from',destination AS 'to',
                contents,status,updated AS stamp FROM trips WHERE """ + where +
                ' ORDER BY updated DESC,rowid DESC',(name,))
        return [dict(row) for row in rows]

class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body, mime='application/json'):
        self.send_response(code)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('X-Content-Type-Options','nosniff')
        self.end_headers()
        self.wfile.write(body)

    def valid_host(self):
        return self.headers.get('Host') in (f'127.0.0.1:{PORT}', f'localhost:{PORT}')

    def do_GET(self):
        path = urlsplit(self.path).path[1:] or 'index.html'
        if not self.valid_host() or path not in FILES or not (ROOT/path).is_file():
            return self.reply(404,b'{}')
        body = (ROOT/path).read_bytes()
        if path.endswith('.html'):
            body = body.replace(b'<head>', b'<head><meta name="jdgo-store" content="sqlite">')
        mime = 'text/javascript' if path.endswith('.js') else mimetypes.guess_type(path)[0]
        self.reply(200,body,mime)

    def do_POST(self):
        if (not self.valid_host() or self.path != '/api/trips'
                or self.headers.get('Origin') != 'http://' + self.headers['Host']
                or self.headers.get('Content-Type') != 'application/json'):
            return self.reply(403,b'{}')
        try:
            length = int(self.headers.get('Content-Length','0'))
            if not 0 < length <= 8192:
                raise ValueError
            result = trips(json.loads(self.rfile.read(length)))
        except (ValueError,KeyError,TypeError,AttributeError):
            return self.reply(400,b'{}')
        except RuntimeError:
            return self.reply(409,b'{}')
        except sqlite3.Error:
            return self.reply(503,b'{}')
        self.reply(200,json.dumps(result).encode())

if __name__ == '__main__':
    init()
    print(f'JD Go at http://127.0.0.1:{PORT}/')
    ThreadingHTTPServer(('127.0.0.1',PORT),Handler).serve_forever()
