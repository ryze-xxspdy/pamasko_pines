import type { Translate } from './i18n';
import { COLORS } from './tree';
import type { Style } from './types';
import { Btn } from './ui';

const OPTIONS: Record<string, Record<string, string>> = {
  topper: { parol: '✴', star: '☆', diamond: '◊', heart: '♡', moon: '☾', flower: '✿' },
  lights: { warm: '🟡', colorful: '🌈', off: '○' },
  ornaments: { glass: '🔴', vintage: '🟤', ceramic: '⚪', candy: '🍬', gingerbread: '🍪', none: '○' },
  floor: { plaster: '⬜', wood: '🪵', grass: '🌿', snow: '❄', skirt: '⭕' },
};

type Props = { t: Translate; draft: Style; saved: Style; onChange: (s: Style) => void; onSave: () => void };

export function Customize({ t, draft, saved, onChange, onSave }: Props) {
  const same = Object.keys(draft).every(k => draft[k as keyof Style] === saved[k as keyof Style]);
  return (
    <>
      <h2>{t('customize')}</h2>
      <label>{t('color')}</label>
      <div className="row">
        {Object.entries(COLORS).map(([name, hex]) => (
          <button key={name} type="button" aria-label={name} className={'swatch' + (draft.color === name ? ' on' : '')}
            style={{ background: hex }} onClick={() => onChange({ ...draft, color: name })} />
        ))}
      </div>
      {Object.entries(OPTIONS).map(([key, values]) => (
        <div key={key}>
          <label>{t(key)}</label>
          <div className="row">
            {Object.entries(values).map(([value, icon]) => (
              <button key={value} type="button" className={'opt' + (draft[key as keyof Style] === value ? ' on' : '')}
                onClick={() => onChange({ ...draft, [key]: value })}>
                <i>{icon}</i>{t(value)}
              </button>
            ))}
          </div>
        </div>
      ))}
      <Btn cls="btn main" disabled={same} onClick={onSave}>{t('save')}</Btn>
    </>
  );
}
