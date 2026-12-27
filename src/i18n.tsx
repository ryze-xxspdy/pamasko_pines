import data from './lang.json';

export const LANGS = data.langs as [string, string][];
const TEXT = data.text as Record<string, string[]>;

export function startLang(): string {
  let lang = 'en';
  try { lang = localStorage.getItem('pp-lang') || navigator.language.split('-')[0].replace('fil', 'tl'); } catch (e) {}
  return LANGS.some(l => l[0] === lang) ? lang : 'en';
}

export type Translate = (key: string, values?: Record<string, string | number>) => string;

export const translator = (lang: string): Translate => (key, values = {}) =>
  (TEXT[key] || TEXT.e_bad)[LANGS.findIndex(l => l[0] === lang)].replace(/\{(\w)\}/g, (_, k) => String(values[k]));
