import { useCallback, useEffect, useRef, useState } from 'react';
import { api, store } from './api';
import { countdown, nextNewYear, phDate, useClock } from './clock';
import { Customize } from './Customize';
import { Fireworks } from './fireworks';
import { LANGS, startLang, translator } from './i18n';
import { Letter, paperStyle } from './Letter';
import { codeInUrl, homeUrl, linkOf, picture } from './share';
import type { Scene } from './tree';
import type { Style, Tree } from './types';
import { Btn, Follow, Form, Modal } from './ui';

const DEMO: Style = { color: 'forest', topper: 'parol', lights: 'colorful', ornaments: 'glass', floor: 'snow' };

type ModalState = null | { type: 'create' | 'open' | 'gift' | 'help' | 'codes' } | { type: 'letter'; id: number };
type PanelState = null | 'letters' | 'share' | 'custom';
type Mine = { code: string; access: string };

export function App({ scene }: { scene: Scene }) {
  const [lang, setLang] = useState(startLang);
  const [tree, setTree] = useState<Tree | null>(null);
  const [access, setAccess] = useState('');
  const [draft, setDraft] = useState<Style | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [panel, setPanel] = useState<PanelState>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [visits, setVisits] = useState(0);
  // counted once per browser tab, so refreshing does not add more
  useEffect(() => {
    let seen = false;
    try { seen = !!sessionStorage.getItem('pp-visit'); } catch (e) {}
    api<{ visits: number }>('visits', '', seen ? undefined : {}).then(d => {
      setVisits(d.visits);
      try { sessionStorage.setItem('pp-visit', '1'); } catch (e) {}
    }).catch(() => {});
  }, []);
  const [show, setShow] = useState(0);           // year being celebrated, 0 = no fireworks
  const [sound, setSound] = useState(false);
  const toastTimer = useRef(0);
  const audio = useRef<AudioContext | null>(null);
  const t = translator(lang);
  const now = useClock();

  const date = (ms: number) => new Date(ms).toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Manila' });

  const toast = useCallback((text: string) => {
    setMessage(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setMessage(''), 2600);
  }, []);
  const fail = (e: unknown) => toast(t('e_' + (e as Error).message));

  const closePanel = () => { setPanel(null); setDraft(null); };   // unsaved changes are dropped

  const load = async (code: string, key = '', invited = false) => {
    setLoading(true);
    try {
      const [data] = await Promise.all([api<Tree>('trees/' + code, key), new Promise(r => setTimeout(r, 700))]);
      const mine = data.owner ? key : '';
      setTree(data); setAccess(mine); setModal(null); closePanel();
      if (mine) store.set('pp-mine', { code: data.code, access: mine });
      const url = linkOf(data.code);
      if (codeInUrl() !== data.code) history.pushState(null, '', url);
      else if (location.href !== url) history.replaceState(null, '', url);   // old #code links
      if (invited && !data.owner) setModal({ type: 'gift' });                // friends go straight to the letter
      scene.front();
    } catch (e) { fail(e); }
    finally { setLoading(false); }
  };

  const reload = async () => {
    if (!tree) return;
    const data = await api<Tree>('trees/' + tree.code, access);
    setTree(current => (current && current.code === data.code ? data : current));
  };

  const goHome = () => { setTree(null); setAccess(''); setModal(null); closePanel(); };

  /* ---------- address bar ---------- */
  useEffect(() => {
    const route = () => {
      goHome();
      const code = codeInUrl();
      if (!code) return;
      const saved = store.get<Mine>('pp-mine');
      load(code, saved && saved.code === code ? saved.access : '', true);
    };
    addEventListener('popstate', route);
    route();
    return () => removeEventListener('popstate', route);
  }, []);

  /* ---------- New Year ---------- */
  const year = now === null ? 0 : phDate(now).year;
  const newYearsDay = now !== null && phDate(now).month === 0 && phDate(now).day === 1;

  // fires at midnight for open pages, and once when someone visits on January 1
  useEffect(() => { if (newYearsDay) setShow(year); }, [newYearsDay, year]);

  // unlock the letters without a page refresh, retrying until the server agrees
  const waiting = !!tree && !tree.unlocked && now !== null && now >= tree.unlockAt;
  useEffect(() => {
    if (!waiting) return;
    const retry = () => { reload().catch(() => {}); };
    retry();
    const id = setInterval(retry, 3000);
    return () => clearInterval(id);
  }, [waiting, tree?.code, access]);

  // new letters from friends appear on the tree without refreshing the page
  useEffect(() => {
    if (!tree) return;
    const id = setInterval(async () => {
      if (document.hidden) return;
      try {
        const data = await api<Tree>('trees/' + tree.code, access);
        setTree(current => (current && current.code === data.code && JSON.stringify(current.gifts) !== JSON.stringify(data.gifts)
          ? { ...current, gifts: data.gifts } : current));
      } catch (e) {}
    }, 10000);
    return () => clearInterval(id);
  }, [tree?.code, access]);

  /* ---------- 3D tree ---------- */
  const style = draft || (tree ? tree.style : DEMO);
  useEffect(() => {
    scene.build(style, tree ? tree.gifts : [], g => (g.sender === undefined ? '' : t('from', { n: g.sender || t('someone') })));
  }, [style, tree?.gifts, lang]);
  useEffect(() => { if (!loading) scene.grow(); }, [loading, tree?.code]);
  useEffect(() => { document.getElementById('loader')!.hidden = !loading; }, [loading]);

  useEffect(() => {
    const layout = () => {
      const wide = innerWidth > 760;
      if (!tree) {
        // keep the tree in the space between the title and the buttons
        const top = document.querySelector('.home > div')!.getBoundingClientRect().bottom;
        const bottom = document.querySelector('.home .actions')!.getBoundingClientRect().top;
        const fit = 10 * innerHeight / (Math.max(80, bottom - top - 16) * 13.5 * Math.max(1, .85 * innerHeight / innerWidth));
        scene.shift(0, .5 - (top + bottom) / 2 / innerHeight, Math.max(1.1, fit));
      }
      else if (panel) scene.shift(wide ? -.17 : 0, wide ? 0 : .28, wide ? 1 : 1.6);
      else scene.shift(wide ? .1 : 0, wide ? 0 : .15, wide ? 1 : 1.2);
    };
    layout();
    addEventListener('resize', layout);
    return () => removeEventListener('resize', layout);
  }, [!!tree, panel, lang, !!show, visits > 0]);

  useEffect(() => { document.body.classList.toggle('paneled', !!panel); }, [panel]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = tree ? t('treeOf', { n: tree.name }) + ' · Pamasko Pines' : 'Pamasko Pines';
  }, [lang, tree?.name]);

  /* ---------- letters ---------- */
  const openGift = async (id: number) => {
    if (!tree) return;
    if (!tree.owner) return toast(t('onlyOwner'));
    if (!tree.unlocked) return toast(t('locked', { d: date(tree.unlockAt) }));
    const gift = tree.gifts.find(g => g.id === id);
    if (!gift) return;
    if (!gift.opened) {
      try { await api('trees/' + tree.code + '/gifts/' + id + '/open', access, {}); } catch (e) { return fail(e); }
      setTree({ ...tree, gifts: tree.gifts.map(g => (g.id === id ? { ...g, opened: true } : g)) });
      closePanel();
    }
    setModal({ type: 'letter', id });
  };
  const pickRef = useRef(openGift);
  pickRef.current = openGift;
  useEffect(() => { scene.onPick(id => pickRef.current(id)); }, []);

  const deleteGift = async (id: number) => {
    if (!confirm(t('sure'))) return;
    try { await api('trees/' + tree!.code + '/gifts/' + id, access, undefined, 'DELETE'); setModal(null); await reload(); }
    catch (e) { fail(e); }
  };

  /* ---------- sharing ---------- */
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); toast(t('copied')); }
    catch (e) { prompt('', value); }   // plain http on a phone has no clipboard access
  };
  const share = async (data: ShareData) => {
    if (typeof navigator.share === 'function') { try { await navigator.share(data); } catch (e) {} }
    else copy(data.url || data.text || '');
  };

  /* ---------- sound: a soft wind chime made in the browser ---------- */
  useEffect(() => {
    if (!sound) return;
    const ctx = audio.current!;
    const notes = [523, 587, 659, 784, 880, 1047];
    const id = setInterval(() => {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime;
      o.frequency.value = notes[Math.floor(Math.random() * notes.length)];
      g.gain.setValueAtTime(.06, at); g.gain.exponentialRampToValueAtTime(.001, at + 1.8);
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 1.9);
    }, 620);
    return () => clearInterval(id);
  }, [sound]);
  const toggleSound = () => {
    audio.current = audio.current || new AudioContext();
    audio.current.resume();
    setSound(!sound);
  };

  const changeLang = (value: string) => {
    setLang(value);
    try { localStorage.setItem('pp-lang', value); } catch (e) {}
  };

  /* ---------- screens ---------- */
  function home() {
    const saved = store.get<Mine>('pp-mine');
    return (
      <div className="home">
        <div><h1>Pamasko Pines</h1><p className="soft">{t('tagline')}</p>{!!show && <p className="greeting">{t('newYear', { y: show })}</p>}</div>
        <div className="actions">
          <Btn cls="btn main" onClick={() => setModal({ type: 'create' })}>{t('create')}</Btn>
          {saved && <Btn onClick={() => load(saved.code, saved.access)}>{t('mine')}</Btn>}
          <Btn onClick={() => setModal({ type: 'open' })}>{t('openCode')}</Btn>
          <Follow label={t('follow')} />
          {visits > 0 && <small className="visits">👁 {t('visits', { n: visits.toLocaleString(lang) })}</small>}
        </div>
      </div>
    );
  }

  function treeScreen(tree: Tree) {
    const unopened = tree.gifts.filter(g => !g.opened);
    const ready = tree.unlocked && unopened.length > 0;
    return (
      <>
        <div className="info">
          <h1>{t('treeOf', { n: tree.name })}</h1>
          <small>{t('made', { d: date(tree.created) })}</small>
          <hr />
          <p>{t('count', { n: tree.gifts.length })}</p>
          {tree.owner ? (
            <>
              <small>{!tree.unlocked ? t('locked', { d: date(tree.unlockAt) }) : tree.gifts.length && !unopened.length ? t('allOpen') : t('canOpen')}</small>
              {ready && <Btn cls="btn main" onClick={() => openGift(unopened[0].id)}>{t('openNext')}</Btn>}
              <Btn cls={ready ? 'btn' : 'btn main'} onClick={() => setPanel('share')}>{t('shareTree')}</Btn>
              <div className="links">
                <Btn cls="link" onClick={() => setPanel('letters')}>{t('letters')} ({tree.gifts.length})</Btn>
                <Btn cls="link" onClick={() => setModal({ type: 'codes' })}>{t('access')}</Btn>
              </div>
            </>
          ) : (
            <>
              <small>{t('guest')}</small>
              <Btn cls="btn main" onClick={() => setModal({ type: 'gift' })}>✉️ {t('leave')}</Btn>
              <Btn onClick={() => setModal({ type: 'create' })}>🎄 {t('create')}</Btn>
              <Follow label={t('follow')} />
            </>
          )}
        </div>
        {tree.owner && <Btn cls="btn custom" onClick={() => { setDraft({ ...tree.style }); setPanel('custom'); }}>🖌 {t('customize')}</Btn>}
      </>
    );
  }

  function panelContent(tree: Tree) {
    if (panel === 'custom' && draft) {
      return <Customize t={t} draft={draft} saved={tree.style} onChange={setDraft} onSave={async () => {
        try { await api('trees/' + tree.code + '/style', access, { style: draft }); setTree({ ...tree, style: draft }); closePanel(); }
        catch (e) { fail(e); }
      }} />;
    }
    if (panel === 'share') {
      const url = linkOf(tree.code);
      return (
        <>
          <h2>{t('shareTree')}</h2>
          <p className="soft">{t('shareHelp')}</p>
          <div className="code"><p className="wrap">{url}</p></div>
          <Btn onClick={() => copy(url)}>{t('copyLink')}</Btn>
          <Btn cls="btn main" onClick={() => share({ title: t('treeOf', { n: tree.name }), url })}>{t('sendLink')}</Btn>
          {['Instagram', 'Facebook'].map(app => (
            <Btn key={app} onClick={() => (window as any).PPStory(t('treeOf', { n: tree.name }), scene.el, url, app)}>
              {t('storyOn', { a: app })}
            </Btn>
          ))}
          <p className="soft">{t('storyHint')}</p>
          <Follow label={t('follow')} />
        </>
      );
    }
    return (
      <>
        <h2>{t('letters')}</h2>
        {tree.gifts.map((g, i) => (
          <button key={g.id} type="button" className="item" onClick={() => openGift(g.id)}>
            {g.opened ? <><b>{g.sender || t('someone')}</b><br />{g.message}</> : '✉️ Sealed letter ' + (i + 1)}
          </button>
        ))}
        {!tree.gifts.length && <p className="soft">{t('noLetters')}</p>}
      </>
    );
  }

  function modalContent(m: NonNullable<ModalState>) {
    if (m.type === 'help') return <><h2>{t('howTitle')}</h2><p className="lines">{t('how')}</p></>;
    if (m.type === 'create') return (
      <>
        <h2>{t('create')}</h2>
        <Form label={t('create')} onSubmit={async data => {
          try {
            const made = await api<Mine>('trees', '', { name: data.name });
            store.set('pp-mine', made);
            await load(made.code, made.access);
            setModal({ type: 'codes' });
          } catch (e) { fail(e); }
        }}>
          <label htmlFor="f-name">{t('yourName')}</label>
          <input id="f-name" name="name" maxLength={24} required />
        </Form>
      </>
    );
    if (m.type === 'open') return (
      <>
        <h2>{t('openCode')}</h2>
        <Form label={t('see')} onSubmit={async data => {
          const found = data.code.trim().match(/(?:\/a\/|#)?([a-z0-9]{6})\/?$/i);
          if (!found) return toast(t('e_notfound'));
          await load(found[1].toLowerCase(), data.key.trim());
        }}>
          <label htmlFor="f-code">{t('link')}</label>
          <input id="f-code" name="code" required placeholder="k7qm2x" autoCapitalize="off" />
          <label htmlFor="f-key">{t('accessCode')} · {t('ownerOnly')}</label>
          <input id="f-key" name="key" placeholder="ABCD-EFGH" autoComplete="off" />
        </Form>
      </>
    );
    if (!tree) return null;
    if (m.type === 'gift') return (
      <>
        <h2>{t('leave')}</h2>
        <Form label={t('send')} onSubmit={async data => {
          try {
            await api('trees/' + tree.code + '/gifts', access, { sender: data.sender, message: data.message });
            setModal(null); await reload(); toast(t('sent'));
          } catch (e) { fail(e); }
        }}>
          <label htmlFor="f-from">{t('yourName')}</label>
          <input id="f-from" name="sender" maxLength={30} />
          <label htmlFor="f-msg">{t('message')}</label>
          <textarea id="f-msg" className="paper" style={paperStyle(tree.style.letter)} name="message" rows={7} maxLength={1000} required />
        </Form>
      </>
    );
    if (m.type === 'codes') return (
      <>
        <h2>{t('saveCode')}</h2>
        <p className="soft">{t('codeHelp')}</p>
        <div className="code">{t('accessCode')}<b>{access}</b><span className="warn">{t('secret')}</span></div>
        <div className="code">{t('treeCode')}<b>{tree.code}</b><small className="wrap">{linkOf(tree.code)}</small></div>
        <Btn cls="btn main" onClick={() => picture('pamasko-codes.png', t('treeOf', { n: tree.name }), scene.el,
          [t('accessCode'), access, t('treeCode') + ': ' + tree.code, t('secret')], linkOf(tree.code))}>{t('saveImage')}</Btn>
        <Btn onClick={() => copy(access)}>{t('copyCode')}</Btn>
      </>
    );
    if (m.type !== 'letter') return null;
    const gift = tree.gifts.find(g => g.id === m.id);
    return gift && gift.message !== undefined && (
      <Letter key={gift.id} t={t} date={date} tree={tree} gift={gift} onNext={openGift}
        onShare={text => share({ text })} onBack={() => setModal(null)} onDelete={() => deleteGift(gift.id)} />
    );
  }

  const toastBox = <div className={'toast' + (message ? ' show' : '')} role="status">{message}</div>;

  return (
    <>
      <header>
        <a id="brand" href={homeUrl()} onClick={e => { e.preventDefault(); history.pushState(null, '', homeUrl()); goHome(); }}>Pamasko Pines</a>
        <div className="tools">
          <button type="button" className="icon" title={t('howTitle')} onClick={() => setModal({ type: 'help' })}>?</button>
          <select aria-label="Language" value={lang} onChange={e => { changeLang(e.target.value); closePanel(); }}>
            {LANGS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
          <button type="button" className="icon" aria-label="Sound" onClick={toggleSound}>{sound ? '🔊' : '🔇'}</button>
        </div>
      </header>
      {now !== null && !show && !panel && (
        <div className="countdown">
          {newYearsDay
            ? <button type="button" onClick={() => setShow(year)}>🎆 {t('newYear', { y: year })}</button>
            : <span>🎆 {t('countdown', { t: countdown(nextNewYear(now) - now) })}</span>}
        </div>
      )}
      <main>{tree ? treeScreen(tree) : home()}</main>
      {panel && tree && (
        <section id="panel">
          <Btn cls="close" onClick={closePanel}>✕</Btn>
          {panelContent(tree)}
        </section>
      )}
      {modal && <Modal key={modal.type} onClose={() => setModal(null)} toast={toastBox}>{modalContent(modal)}</Modal>}
      {!modal && toastBox}
      {!!show && <Fireworks title={tree ? t('newYear', { y: show }) : ''} seconds={60} onDone={() => setShow(0)} />}
    </>
  );
}
