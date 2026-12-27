import { useEffect, useState } from 'react';
import { api } from './api';

const PH_OFFSET = 8 * 3600 * 1000;

/** Year, month and day in the Philippines for a moment in time. */
export function phDate(now: number) {
  const d = new Date(now + PH_OFFSET);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
}

export const nextNewYear = (now: number) => Date.UTC(phDate(now).year + 1, 0, 1) - PH_OFFSET;

/** The current time, ticking. Uses the server's clock so a wrong phone clock does not matter. */
export function useClock() {
  const [offset, setOffset] = useState<number | null>(null);
  const [local, setLocal] = useState(Date.now());

  useEffect(() => {
    const sync = async () => {
      const before = Date.now();
      try {
        const { now } = await api<{ now: number }>('time');
        setOffset(now - (before + Date.now()) / 2);
      } catch (e) { setOffset(o => o ?? 0); }
    };
    sync();
    const tick = setInterval(() => setLocal(Date.now()), 250);
    const wake = () => { if (!document.hidden) sync(); };
    document.addEventListener('visibilitychange', wake);
    return () => { clearInterval(tick); document.removeEventListener('visibilitychange', wake); };
  }, []);

  return offset === null ? null : local + offset;
}

export function countdown(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  const days = Math.floor(s / 86400);
  return (days ? days + 'd ' : '') + two(Math.floor(s / 3600) % 24) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
}
