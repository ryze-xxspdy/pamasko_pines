import { useEffect, useRef } from 'react';

type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string; rocket?: boolean };

const COLORS = ['#ff4d6d', '#ffd23f', '#4cc9f0', '#80ed99', '#c77dff', '#ff9f1c', '#ffffff'];

/** A full-screen fireworks show. It never blocks clicks. */
export function Fireworks({ title, seconds, onDone }: { title: string; seconds: number; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const canvas = ref.current!, x = canvas.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, frameId = 0, last = 0, wait = 0, elapsed = 0;
    let sparks: Spark[] = [];
    const resize = () => {
      const ratio = Math.min(devicePixelRatio, 2);
      w = innerWidth; h = innerHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      x.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
    function explode(at: Spark) {
      const second = pick(), size = Math.min(w, h) * (.25 + Math.random() * .2);
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * Math.PI * 2, v = Math.sqrt(Math.random()) * size;
        sparks.push({ x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 + Math.random() * .8, color: i % 3 ? at.color : second });
      }
    }
    function launch() {
      const gravity = h * .5, rise = h * (.5 + Math.random() * .35);
      sparks.push({ x: w * (.1 + Math.random() * .8), y: h, vx: (Math.random() - .5) * 60, vy: -Math.sqrt(2 * gravity * rise), life: 9, color: pick(), rocket: true });
    }
    function frame(time: number) {
      const dt = Math.min((time - last) / 1000, .05) || 0;
      last = time; elapsed += dt; wait -= dt;
      if (elapsed < seconds && wait <= 0) {
        launch();
        if (!calm && Math.random() < .4) launch();
        wait = calm ? 1.6 : .25 + Math.random() * .45;
      }
      // fade old trails while keeping the canvas see-through
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = 'rgba(0,0,0,.18)';
      x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'lighter';
      const alive: Spark[] = [], bursting: Spark[] = [];
      for (const p of sparks) {
        const fromX = p.x, fromY = p.y;
        p.vy += h * (p.rocket ? .5 : .12) * dt;
        if (!p.rocket) { p.vx *= 1 - 1.1 * dt; p.vy *= 1 - 1.1 * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.rocket && p.vy >= 0) { bursting.push(p); continue; }
        if (p.life <= 0) continue;
        x.globalAlpha = Math.min(1, p.life);
        x.strokeStyle = p.color;
        x.lineWidth = p.rocket ? 3 : 2.2;
        x.lineCap = 'round';
        x.beginPath(); x.moveTo(fromX, fromY); x.lineTo(p.x, p.y + .5); x.stroke();
        alive.push(p);
      }
      x.globalAlpha = 1;
      sparks = alive;
      bursting.forEach(explode);
      if (elapsed >= seconds && !sparks.length) return done.current();
      frameId = requestAnimationFrame(frame);
    }
    addEventListener('resize', resize);
    resize();
    document.body.classList.add('night');
    frameId = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(frameId); removeEventListener('resize', resize); document.body.classList.remove('night'); };
  }, [seconds]);

  return (
    <div className="fireworks" role="status">
      <canvas ref={ref} />
      {title && <p className="greeting">{title}</p>}
    </div>
  );
}
