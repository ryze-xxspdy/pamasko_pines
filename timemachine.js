(() => {
  const say = t => { document.getElementById('clocknote').textContent = t; };
  const when = document.getElementById('when');
  const nextNewYear = () => Date.UTC(new Date(Date.now() + 288e5).getUTCFullYear() + 1, 0, 1) - 288e5;
  const travel = ms => {
    localStorage.setItem('pp-shift', JSON.stringify(ms - Date.now()));
    say('Time set. Opening the tree…');
    const owner = localStorage.getItem('t-pp-owner');
    if (owner) localStorage.setItem('t-pp-mine', owner);
    const mine = JSON.parse(owner || 'null');
    setTimeout(() => { location.href = 'index.html' + (mine ? '#' + mine.code : ''); }, 700);
  };
  const actions = {
    owner() {
      const db = PP.load(), made = PP.admin(db, { type: 'addTree', name: 'Test' }, PP.newKey);
      for (const [sender, message] of [['Ana', 'Maligayang Pasko!'], ['Ben', 'Happy New Year, friend.'], ['Cara', 'Ingat palagi.']])
        PP.admin(db, { type: 'addLetter', code: made.code, sender, message }, PP.newKey);
      PP.save(db);
      localStorage.setItem('t-pp-mine', JSON.stringify({ code: made.code, access: made.key }));
      localStorage.setItem('t-pp-owner', localStorage.getItem('t-pp-mine'));
      say('Test tree ready. Now pick a time.');
    },
    set() { if (!when.value) return say('Pick a date and time first.'); travel(Date.parse(when.value + '+08:00')); },
    eve() { travel(nextNewYear() - 10000); },
    ny() { travel(nextNewYear() + 1000); },
    friend() {
      const mine = JSON.parse(localStorage.getItem('t-pp-mine') || 'null');
      if (!mine) return say('Make a test tree first.');
      localStorage.removeItem('t-pp-mine');
      if (localStorage.getItem('pp-shift') === null) localStorage.setItem('pp-shift', '0');
      location.href = 'index.html#' + mine.code;
    },
    off() { localStorage.removeItem('pp-shift'); say('Test mode is off. The app uses real time and real data.'); }
  };
  document.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => actions[b.dataset.go](); });
})();
