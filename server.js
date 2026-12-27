'use strict';
// Pamasko Pines server. Node 18+, no packages needed.
//   node server.js      then open http://localhost:8000
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8000;
const PP = require('./local.js');
const ADMIN_PASS = process.env.ADMIN_PASS || '0987';
// only these files are ever served, so data/ and server.js stay private
const FILES = ['extras.css', 'test.js', 'story.js', 'timemachine.js', 'index.html', 'admin.html', 'style.css', 'app.js', 'local.js', 'config.js', 'vendor/three.min.js', 'vendor/THREE-LICENSE.txt'];
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PH_OFFSET = 8 * 3600 * 1000;               // Philippine time is UTC+8 all year
const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz'; // no 0/o/1/l/i mix-ups
const MAX_GIFTS = 200;
const STYLE = {
  color: ['forest', 'sage', 'navy', 'wine', 'cream', 'plum', 'rose', 'teal', 'lilac', 'emerald', 'frost', 'champagne', 'sky', 'charcoal', 'silver'],
  topper: ['parol', 'star', 'diamond', 'heart', 'moon', 'flower'],
  lights: ['warm', 'colorful', 'off'],
  ornaments: ['glass', 'vintage', 'ceramic', 'candy', 'gingerbread', 'none'],
  floor: ['plaster', 'wood', 'grass', 'snow', 'skirt'],
  letter: ['classic', 'kraft', 'rose', 'midnight', 'holly', 'candy'],
};
const DEFAULT_STYLE = { color: 'forest', topper: 'parol', lights: 'colorful', ornaments: 'glass', floor: 'snow' };

/* ---------- storage: one JSON file ---------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
// a damaged file stops the server here instead of being overwritten with an empty one
const db = fs.existsSync(DB_FILE) ? JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) : { nextId: 1, trees: {} };

function save() {
  fs.writeFileSync(DB_FILE + '.tmp', JSON.stringify(db));
  fs.renameSync(DB_FILE + '.tmp', DB_FILE);      // never leaves a half-written file
}

/* ---------- helpers ---------- */
class Fail extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
const digest = access => crypto.createHash('sha256').update(access.toLowerCase().replace(/[^a-z0-9]/g, '')).digest();
const random = n => Array.from({ length: n }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');

const hits = new Map(); // simple in-memory rate limit
function recent(key, seconds) {
  const list = (hits.get(key) || []).filter(t => Date.now() - t < seconds * 1000);
  hits.set(key, list);
  return list;
}
function limit(key, most, seconds) {
  const list = recent(key, seconds);
  if (list.length >= most) throw new Fail(429, 'slow');
  list.push(Date.now());
}

function text(body, key, most, required = true) {
  let value = body[key] === undefined ? '' : body[key];
  if (typeof value !== 'string') throw new Fail(400, 'bad');
  value = Array.from(value.trim()).slice(0, most).join('');
  if (required && !value) throw new Fail(400, 'empty');
  return value;
}

function view(tree, owner) {
  const unlockAt = PP.opensAt(tree);
  const unlocked = Date.now() >= unlockAt;
  const gifts = tree.gifts.map(g =>
    // messages only ever leave the server for the owner, from the opening date
    owner && unlocked
      ? { id: g.id, opened: g.opened, sender: g.sender, message: g.message, created: g.created }
      : { id: g.id, opened: owner && g.opened, ...(owner && { sender: g.sender }) });
  return { code: tree.code, name: tree.name, style: tree.style, created: tree.created, unlockAt, unlocked, owner, gifts };
}

/* ---------- API ---------- */
function api(method, parts, body, access, ip) {
  if (method === 'GET' && parts.length === 1 && parts[0] === 'time') return { now: Date.now() };

  if (parts.length === 1 && parts[0] === 'visits') {
    if (method === 'POST') { db.visits = (db.visits || 0) + 1; save(); }
    return { visits: db.visits || 0 };
  }

  if (method === 'POST' && parts.length === 1 && parts[0] === 'trees') {
    limit('new ' + ip, 10, 3600);
    const name = text(body, 'name', 24);
    const key = random(8);
    let code = random(6);
    while (Object.hasOwn(db.trees, code)) code = random(6);
    db.trees[code] = { code, name, access: digest(key).toString('hex'), style: { ...DEFAULT_STYLE }, created: Date.now(), gifts: [] };
    save();
    return { code, access: (key.slice(0, 4) + '-' + key.slice(4)).toUpperCase() };
  }

  if (parts.length < 2 || parts[0] !== 'trees') throw new Fail(404, 'notfound');
  const wanted = parts[1].toLowerCase();
  if (!Object.hasOwn(db.trees, wanted)) {
    limit('miss ' + ip, 30, 600);
    throw new Fail(404, 'notfound');
  }
  const tree = db.trees[wanted];
  let owner = false;
  if (access) {
    limit('key ' + ip, 300, 600);
    // checked BEFORE comparing, so a blocked visitor cannot keep guessing
    if (recent('wrong ' + ip, 600).length >= 8) throw new Fail(429, 'slow');
    owner = crypto.timingSafeEqual(digest(access), Buffer.from(tree.access, 'hex'));
    if (!owner) {
      limit('wrong ' + ip, 8, 600);
      throw new Fail(403, 'wrongkey');
    }
  }
  const rest = parts.slice(2);

  if (!rest.length && method === 'GET') return view(tree, owner);

  if (rest.length === 1 && rest[0] === 'gifts' && method === 'POST') {
    limit('gift ' + ip, 20, 3600);
    const sender = text(body, 'sender', 30, false);
    const message = text(body, 'message', 1000);
    if (tree.gifts.length >= MAX_GIFTS) throw new Fail(409, 'full');
    tree.gifts.push({ id: db.nextId++, sender, message, created: Date.now(), opened: false });
    save();
    return view(tree, owner);
  }

  // everything below needs the access code
  if (!owner) throw new Fail(403, 'wrongkey');

  if (rest.length === 1 && rest[0] === 'style' && method === 'POST') {
    const style = body.style && { letter: 'classic', ...body.style };
    if (!style || typeof style !== 'object' || !Object.entries(STYLE).every(([k, v]) => v.includes(style[k]))) throw new Fail(400, 'bad');
    tree.style = Object.fromEntries(Object.keys(STYLE).map(k => [k, style[k]]));
    save();
    return { ok: true };
  }

  if (rest.length >= 2 && rest[0] === 'gifts' && /^\d{1,11}$/.test(rest[1])) {
    const id = Number(rest[1]);
    if (rest.length === 3 && rest[2] === 'open' && method === 'POST') {
      if (Date.now() < PP.opensAt(tree)) throw new Fail(403, 'locked');
      const gift = tree.gifts.find(g => g.id === id);
      if (gift) { gift.opened = true; save(); }
      return { ok: true };
    }
    if (rest.length === 2 && method === 'DELETE') {
      tree.gifts = tree.gifts.filter(g => g.id !== id);
      save();
      return { ok: true };
    }
  }
  throw new Fail(404, 'notfound');
}

/* ---------- developer mode ---------- */
function admin(body, pass, ip) {
  if (recent('admin ' + ip, 600).length >= 8) throw new Fail(429, 'slow');
  if (pass !== ADMIN_PASS) { limit('admin ' + ip, 8, 600); throw new Fail(403, 'wrongkey'); }
  let code = random(6);
  while (Object.hasOwn(db.trees, code)) code = random(6);
  if (body.type !== 'list' && body.type !== 'addTree' && !Object.hasOwn(db.trees, body.code)) throw new Fail(404, 'notfound');
  let made;
  try {
    made = PP.admin(db, body, tree => {
      const key = random(8);
      tree.access = digest(key).toString('hex');
      return (key.slice(0, 4) + '-' + key.slice(4)).toUpperCase();
    }, code);
  } catch (e) { throw new Fail(400, e.message); }
  if (body.type !== 'list') save();
  return { made, db };
}

/* ---------- HTTP ---------- */
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.txt': 'text/plain' };

function send(res, status, data, type) {
  res.writeHead(status, {
    'Content-Type': type + '; charset=utf-8',
    'Content-Length': Buffer.byteLength(data),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    // requiring JSON stops other websites from posting with a plain form
    if (!(req.headers['content-type'] || '').startsWith('application/json')) return reject(new Fail(415, 'bad'));
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 20000) return reject(new Fail(413, 'bad'));
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
        resolve(body);
      } catch (e) { reject(new Fail(400, 'bad')); }
    });
    req.on('error', reject);
  });
}

// set TRUST_PROXY=1 only when a hosting proxy sits in front and sets X-Forwarded-For
function clientIp(req) {
  const forwarded = process.env.TRUST_PROXY && req.headers['x-forwarded-for'];
  return forwarded ? forwarded.split(',').pop().trim() : req.socket.remoteAddress || '';
}

const server = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];

  if (url.startsWith('/api/')) {
    try {
      const body = req.method === 'POST' ? await readBody(req) : {};
      const parts = url.slice(5).split('/').filter(Boolean);
      if (url === '/api/admin' && req.method === 'POST') {
        return send(res, 200, JSON.stringify(admin(body, req.headers['x-admin'], clientIp(req))), 'application/json');
      }
      const result = api(req.method, parts, body, req.headers['x-access'] || '', clientIp(req));
      send(res, 200, JSON.stringify(result), 'application/json');
    } catch (e) {
      if (!(e instanceof Fail)) console.error(e);
      send(res, e.status || 500, JSON.stringify({ error: e.code && e.status ? e.code : 'bad' }), 'application/json');
    }
    return;
  }

  const old = url.match(/^\/a\/([A-Za-z0-9]{6})\/?$/);    // old share links
  if (old) {                                   // share links: same page, absolute file paths
    const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').replace(/(href|src)="(?!https?:)/g, '$1="/');
    return send(res, 200, page, 'text/html');
  }
  const name = url === '/' ? 'index.html' : url.slice(1);
  if (!FILES.includes(name)) return send(res, 404, 'Not found', 'text/plain');
  fs.readFile(path.join(__dirname, name), (err, data) => {
    if (err) return send(res, 404, 'Not found', 'text/plain');
    send(res, 200, data, TYPES[path.extname(name)] || 'application/octet-stream');
  });
});

server.listen(PORT, '0.0.0.0', () => console.log(`Pamasko Pines is running: http://localhost:${PORT}  (Ctrl+C to stop)`));
