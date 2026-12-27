/* Test mode: shifted clock + browser-only data. Turned on from admin.html. */
(() => {
  let shift = null;
  try { shift = JSON.parse(localStorage.getItem('pp-shift')); } catch {}
  if (typeof shift !== 'number') return;
  const real = Date.now.bind(Date);
  Date.now = () => real() + shift;
  window.PP_TEST = true;
  window.PP_SUPABASE = { url: '', key: '' };
  const bar = document.createElement('a');
  bar.id = 'testbar';
  bar.href = location.protocol === 'file:' ? 'admin.html' : '/admin.html';
  document.body.append(bar);
  const show = () => { bar.textContent = 'TEST ' + new Date(Date.now()).toLocaleString('en-PH', { timeZone: 'Asia/Manila' }) + ' (change)'; };
  show(); setInterval(show, 1000);
})();
