/* Shared by server.js, app.js (when index.html is opened directly) and admin.html. */
(function (g) {
  const ABC = '23456789abcdefghjkmnpqrstuvwxyz', PH = 8 * 36e5;
  const random = n => Array.from({ length: n }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
  const STYLE = { color: 'forest', topper: 'parol', lights: 'colorful', ornaments: 'glass', floor: 'snow' };
  const opensAt = t => {
    if (t.forceOpen) return t.created;
    const d = new Date(t.created + PH), jan1 = !d.getUTCMonth() && d.getUTCDate() === 1;
    return Date.UTC(d.getUTCFullYear() + (jan1 ? 0 : 1), 0, 1) - PH;
  };
  const clean = (v, most) => String(v || '').trim().slice(0, most);
  const fail = code => { throw new Error(code); };
  const addLetter = (db, t, b) => {
    const message = clean(b.message, 1000);
    if (!message) fail('empty');
    if (t.gifts.length >= 200) fail('full');
    t.gifts.push({ id: db.nextId++, sender: clean(b.sender, 30), message, created: Date.now(), opened: false });
  };

  /* developer actions. newKey(tree) stores a fresh access code and returns it */
  function admin(db, a, newKey, code) {
    if (a.type === 'list') return;
    if (a.type === 'addTree') {
      const name = clean(a.name, 24) || fail('empty');
      const c = code || random(6);
      const t = db.trees[c] = { code: c, name, style: { ...STYLE }, created: Date.now(), gifts: [] };
      return { code: c, key: newKey(t) };
    }
    const t = db.trees[a.code] || fail('notfound');
    if (a.type === 'addLetter') addLetter(db, t, a);
    else if (a.type === 'delLetter') t.gifts = t.gifts.filter(x => x.id !== a.id);
    else if (a.type === 'delTree') delete db.trees[a.code];
    else if (a.type === 'rename') t.name = clean(a.name, 24) || fail('empty');
    else if (a.type === 'unlock') t.forceOpen = !t.forceOpen;
    else if (a.type === 'newKey') return { code: t.code, key: newKey(t) };
    else fail('bad');
  }

  /* browser-only storage */
  const load = () => JSON.parse(localStorage.getItem('pp-db') || 'null') || { nextId: 1, trees: {} };
  const save = db => localStorage.setItem('pp-db', JSON.stringify(db));
  const plain = k => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const newKey = t => { const k = random(8); t.key = k; return (k.slice(0, 4) + '-' + k.slice(4)).toUpperCase(); };

  function api(path, key, body, method) {
    method = method || (body ? 'POST' : 'GET');
    const [root, id, sub, gid, act] = path.split('/');
    if (root === 'time') return { now: Date.now() };
    const db = load();
    if (root === 'visits') { if (method === 'POST') { db.visits = (db.visits || 0) + 1; save(db); } return { visits: db.visits || 0 }; }
    if (!id) { const made = admin(db, { type: 'addTree', name: body.name }, newKey); save(db); return { code: made.code, access: made.key }; }
    const t = db.trees[id.toLowerCase()] || fail('notfound');
    const owner = !!key && plain(key) === t.key;
    if (key && !owner) fail('wrongkey');
    const unlockAt = opensAt(t), unlocked = Date.now() >= unlockAt;
    if (!sub && method === 'GET') return { code: t.code, name: t.name, style: t.style, created: t.created, unlockAt, unlocked, owner,
      gifts: t.gifts.map(x => (owner && unlocked ? x : { id: x.id, opened: owner && x.opened, ...(owner && { sender: x.sender }) })) };
    if (sub === 'gifts' && !gid) addLetter(db, t, body);
    else {
      if (!owner) fail('wrongkey');
      if (sub === 'style') t.style = body.style;
      else if (act === 'open') { if (!unlocked) fail('locked'); (t.gifts.find(x => x.id === +gid) || {}).opened = true; }
      else if (method === 'DELETE') t.gifts = t.gifts.filter(x => x.id !== +gid);
    }
    save(db);
    return { ok: true };
  }

  const lib = { admin, api, load, save, newKey, opensAt };
  if (typeof module !== 'undefined') module.exports = lib; else g.PP = lib;
})(this);
