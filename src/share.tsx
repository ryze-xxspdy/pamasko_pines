const onDisk = () => location.protocol === 'file:';
export const homeUrl = () => (onDisk() ? location.href.split('#')[0] : location.origin + '/');
export const linkOf = (code: string) => (onDisk() ? homeUrl() + '#' + code : homeUrl() + 'a/' + code);

/** Tree code from /a/code, or from an old #code link. */
export const codeInUrl = () =>
  (location.pathname.match(/^\/a\/([a-z0-9]{6})\/?$/i) || location.hash.match(/^#([a-z0-9]{6})$/i))?.[1].toLowerCase();

/** A tall picture: either the tree with its link, or a card with lines of text. */
function draw(title: string, scene: HTMLCanvasElement, lines: string[] | null, link: string) {
  const W = 1080, H = 1920, canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext('2d')!;
  x.fillStyle = '#e9eae4'; x.fillRect(0, 0, W, H); x.textAlign = 'center';
  const scale = Math.min(W / scene.width * 1.7, 1100 / scene.height);
  if (!lines) x.drawImage(scene, (W - scene.width * scale) / 2, 420, scene.width * scale, scene.height * scale);
  x.fillStyle = '#203a2e'; x.font = 'italic 84px Fraunces, Georgia'; x.fillText(title, W / 2, 260, W - 80);
  (lines || [link.replace(/^https?:\/\//, '')]).forEach((s, i) => {
    x.font = (lines ? 64 : 44) + 'px Fraunces, Georgia';
    x.fillText(s, W / 2, lines ? 620 + i * 190 : 1680, W - 80);
  });
  return canvas.toDataURL('image/png');
}

function download(name: string, href: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
}

export function picture(file: string, title: string, scene: HTMLCanvasElement, lines: string[] | null, link: string) {
  download(file, draw(title, scene, lines, link));
}

/** Hands the picture to the phone's share menu (Instagram, Facebook...), or saves it where that is not possible.
 *  Everything before share() is synchronous, because phones only allow sharing right after a tap. */
export function story(title: string, scene: HTMLCanvasElement, link: string, onSaved: () => void) {
  const url = draw(title, scene, null, link);
  const bytes = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0));
  const file = new File([bytes], 'pamasko-story.png', { type: 'image/png' });
  const save = () => { download(file.name, url); onSaved(); };
  navigator.clipboard?.writeText(link).catch(() => {});
  if (navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') save(); });
  } else save();
}
