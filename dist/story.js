/* Story picture editor for Instagram and Facebook */
window.PPStory = (title, tree, link, app) => {
  const d = document.createElement('dialog');
  d.className = 'story';
  d.innerHTML = `<h2></h2><canvas width="1080" height="1920"></canvas>
    <label>Headline<input name="head" maxlength="30"></label>
    <label>Message<input name="msg" maxlength="44" value="Leave me a letter on my tree"></label>
    <label>Background<select name="bg"><option value="#10213f,#2c4a7c">Night sky</option><option value="#173a2b,#3c7a57">Pine green</option><option value="#6d1f24,#b8433c">Christmas red</option><option value="#f4f3ee,#d9ddd3">Snow</option></select></label>
    <label>Or use your own photo<input name="photo" type="file" accept="image/*"></label>
    <button class="btn main" data-a="share">Share or save picture</button>
    <button class="btn" data-a="copy">Copy tree link</button>
    <button class="btn" data-a="fb">Post link on Facebook</button>
    <p class="soft" role="status">For a clickable link in a Story: add the Link sticker, then paste.</p>
    <button class="btn" data-a="close">Close</button>`;
  document.body.append(d);
  const q = s => d.querySelector(s), c = q('canvas'), x = c.getContext('2d');
  let photo = null;
  q('h2').textContent = app + ' story';
  q('[name=head]').value = title;
  const text = (t, y, size, color) => { x.fillStyle = color; x.font = `${size}px Fraunces, Georgia`; x.fillText(t, 540, y, 960); };
  const draw = () => {
    const [a, b] = q('[name=bg]').value.split(','), light = !photo && a === '#f4f3ee', ink = light ? '#203a2e' : '#fff';
    if (photo) {
      const k = Math.max(1080 / photo.width, 1920 / photo.height);
      x.drawImage(photo, (1080 - photo.width * k) / 2, (1920 - photo.height * k) / 2, photo.width * k, photo.height * k);
      x.fillStyle = '#0006'; x.fillRect(0, 0, 1080, 1920);
    } else {
      const g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, a); g.addColorStop(1, b);
      x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    }
    x.fillStyle = light ? '#8aa' : '#fff9';
    for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(i * 397 % 1080, i * 631 % 1920, 2 + i % 5, 0, 7); x.fill(); }
    const k = Math.min(1836 / tree.width, 1100 / tree.height);
    x.drawImage(tree, (1080 - tree.width * k) / 2, 420, tree.width * k, tree.height * k);
    x.textAlign = 'center';
    text(q('[name=head]').value, 250, 84, ink);
    text(q('[name=msg]').value, 345, 46, ink);
    x.fillStyle = '#fff'; x.beginPath();
    x.roundRect ? x.roundRect(70, 1610, 940, 120, 60) : x.rect(70, 1610, 940, 120);
    x.fill();
    text(link.replace(/^https?:\/\//, ''), 1685, 38, '#203a2e');
  };
  const say = t => { q('[role=status]').textContent = t; };
  const copy = () => navigator.clipboard?.writeText(link).then(() => say('Link copied. Paste it in the Link sticker.')).catch(() => say(link));
  d.oninput = draw;
  q('[name=photo]').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const i = new Image(); i.onload = () => { photo = i; draw(); }; i.src = URL.createObjectURL(f);
  };
  d.onclose = () => d.remove();
  d.onclick = e => {
    const act = e.target.dataset.a;
    if (act === 'close') d.close();
    if (act === 'copy') copy();
    if (act === 'fb') window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link), '_blank', 'noopener');
    if (act !== 'share') return;
    const url = c.toDataURL('image/png');
    const file = new File([Uint8Array.from(atob(url.split(',')[1]), ch => ch.charCodeAt(0))], 'pamasko-story.png', { type: 'image/png' });
    const save = () => { const l = document.createElement('a'); l.href = url; l.download = file.name; l.click(); say('Picture saved. Add it to your story.'); };
    copy();
    navigator.canShare?.({ files: [file] }) ? navigator.share({ files: [file] }).catch(err => err.name !== 'AbortError' && save()) : save();
  };
  d.showModal();
  draw();
};
