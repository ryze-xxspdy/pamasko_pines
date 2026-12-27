export async function api<T = any>(path: string, key = '', body?: unknown, method?: string): Promise<T> {
  const sb = (window as any).PP_SUPABASE;
  if (sb?.url && sb?.key) {
    const h: Record<string, string> = { apikey: sb.key, 'Content-Type': 'application/json' };
    if (sb.key.startsWith('eyJ')) h.Authorization = 'Bearer ' + sb.key;
    const r = await fetch(sb.url.replace(/\/+$/, '') + '/rest/v1/rpc/pp_api', {
      method: 'POST', headers: h,
      body: JSON.stringify({ path, key, body: body ?? null, method: method || (body ? 'POST' : 'GET') }),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(['notfound', 'wrongkey', 'full', 'empty'].includes(out.message) ? out.message : 'bad');
    return out;
  }
  // opened by double-click: no server, keep everything in this browser
  if (location.protocol === 'file:' || (window as any).PP_TEST) return (window as any).PP.api(path, key, body, method);
  const headers: Record<string, string> = {};
  if (key) headers['X-Access'] = key;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch('/api/' + path, {
    method: method || (body ? 'POST' : 'GET'),
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'bad');
  return data;
}

export const store = {
  get<T>(key: string): T | null { try { return JSON.parse(localStorage.getItem(((window as any).PP_TEST ? 't-' : '') + key) as string); } catch (e) { return null; } },
  set(key: string, value: unknown) { try { localStorage.setItem(((window as any).PP_TEST ? 't-' : '') + key, JSON.stringify(value)); } catch (e) {} },
};
