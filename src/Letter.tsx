import { useState } from 'react';
import type { Translate } from './i18n';
import type { Gift, Tree } from './types';
import { Btn } from './ui';

import { LETTERS } from './tree';

export const paperStyle = (design?: string) => {
  const [edge, trim, background, color] = LETTERS[design || 'classic'] || LETTERS.classic;
  return { background, color, borderColor: edge, outlineColor: trim };
};

type Props = {
  t: Translate;
  date: (ms: number) => string;
  tree: Tree;
  gift: Gift;
  onNext: (id: number) => void;
  onShare: (text: string) => void;
  onBack: () => void;
  onDelete: () => void;
};

export function Letter({ t, date, tree, gift, onNext, onShare, onBack, onDelete }: Props) {
  const [showFrom, setShowFrom] = useState(true);
  const who = t('from', { n: gift.sender || t('someone') });
  const next = tree.gifts.find(g => !g.opened && g.id !== gift.id);
  return (
    <>
      <small>{tree.gifts.indexOf(gift) + 1} / {tree.gifts.length}</small>
      <div className="letter">
        {showFrom && <p className="from-tag">{who}</p>}
        <div className="paper" style={paperStyle(tree.style.letter)}><p className="message">{gift.message}</p></div>
      </div>
      <small>{date(gift.created!)}</small>
      {next && <Btn cls="btn main" onClick={() => onNext(next.id)}>{t('next')} →</Btn>}
      <label className="check">
        <input type="checkbox" checked={showFrom} onChange={e => setShowFrom(e.target.checked)} />
        {t('showFrom')}
      </label>
      <Btn onClick={() => onShare(gift.message + (showFrom ? '\n\n' + who : ''))}>{t('share')}</Btn>
      <Btn onClick={onBack}>{t('back')}</Btn>
      <Btn cls="link" onClick={onDelete}>{t('del')}</Btn>
    </>
  );
}
