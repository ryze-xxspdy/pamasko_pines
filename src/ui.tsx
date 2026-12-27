import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';

export const Btn = ({ children, onClick, cls = 'btn', disabled }: { children: ReactNode; onClick: () => void; cls?: string; disabled?: boolean }) => (
  <button type="button" className={cls} onClick={onClick} disabled={disabled}>{children}</button>
);

export function Modal({ onClose, toast, children }: { onClose: () => void; toast: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current!.open) ref.current!.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose}>
      <Btn cls="close" onClick={onClose}>✕</Btn>
      {children}
      {toast}
    </dialog>
  );
}

export function Form({ label, onSubmit, children }: { label: string; onSubmit: (data: Record<string, string>) => Promise<void>; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    await onSubmit(data);
    setBusy(false);
  };
  return (
    <form onSubmit={submit}>
      {children}
      <button className="btn main" disabled={busy}>{label}</button>
    </form>
  );
}

/** Link to the developer's Instagram. The username is set in config.js; empty hides the link. */
export function Follow({ label }: { label: string }) {
  const name = String((window as any).PP_DEVELOPER_INSTAGRAM || '')
    .replace(/^.*instagram\.com\/|^@|[/?].*$/g, '').trim();
  if (!name) return null;
  return <a className="follow" href={'https://www.instagram.com/' + name + '/'} target="_blank" rel="noopener noreferrer">{label} @{name}</a>;
}
