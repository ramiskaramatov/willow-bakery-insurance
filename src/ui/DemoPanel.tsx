import { useEffect, useRef, useState } from 'react';
import { setState, type State } from '../domain/store';
import { Icon } from './kit';

export function DemoPanel({ s, onReset }: { s: State; onReset: () => void }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    const onDown = (e: MouseEvent) => { if (!panel.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [open]);

  const toggle = (k: keyof State['demo']) => setState(d => { d.demo[k] = !d.demo[k]; });
  const armed = Object.values(s.demo).filter(Boolean).length;
  const canFill = s.view === 'questions' && s.step < 4;
  // On wide screens the pill lines up with the left edge of the page's content (the column the h1 starts in).
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const place = () => {
      const h = window.innerWidth > 960 ? document.querySelector('.desk-main h1') : null;
      setLeft(h ? Math.round(h.getBoundingClientRect().left) : null);
    };
    place();
    const t = window.setTimeout(place, 400);
    window.addEventListener('resize', place);
    return () => { window.clearTimeout(t); window.removeEventListener('resize', place); };
  }, [s.view, s.step]);

  return (
    <div className="demo" style={left != null ? { left, right: 'auto' } : undefined}>
      <div className="demo-group">
      <button ref={btn} className="demo-btn" aria-expanded={open} aria-controls="demo-panel" onClick={() => { setOpen(o => !o); setConfirm(false); }}>
        Demo{armed > 0 && <span className="demo-armed">{armed} armed</span>}
      </button>
      {canFill && (
        <button type="button" className="demo-quick" onClick={() => window.dispatchEvent(new Event('soteria:demo-fill'))}>
          Fill with answers
        </button>
      )}
      </div>
      {open && <div className="demo-scrim" aria-hidden="true" />}
      {open && (
        <div ref={panel} id="demo-panel" className="demo-panel" role="region" aria-label="Demo controls">
          <p className="demo-title">Demo controls</p>
          <p className="demo-note">For reviewers, not part of the customer journey.</p>
          <button type="button" className="btn btn-primary btn-block demo-fill-btn" disabled={!canFill}
            onClick={() => { window.dispatchEvent(new Event('soteria:demo-fill')); setOpen(false); }}>
            Fill with Willow Bakery’s answers
          </button>
          <p className="demo-note">{canFill ? 'Fills this page. Use it on each page, then Continue.' : 'Available on the question pages.'}</p>
          <p className="demo-sub">Failures</p>
          <p className="demo-note">Arm one, then do the action. It fails once, then works on retry.</p>
          <fieldset>
            <legend className="sr-only">Failures</legend>
            {([
              ['failGenerate', 'Fail the next quote', 'Quote'],
              ['failRecalc', 'Fail the next reprice', 'Reprice'],
              ['failPayment', 'Fail the next payment', 'Payment'],
            ] as const).map(([k, label, where]) => (
              <label key={k} className="demo-toggle">
                <input type="checkbox" role="switch" checked={s.demo[k]} onChange={() => toggle(k)} />
                <span className="switch" aria-hidden="true" />
                <span>{label} <small>{where}</small></span>
              </label>
            ))}
          </fieldset>
          <p className="demo-note">Card <span className="mono">4000 0000 0000 0002</span> is always declined.</p>
          <dl className="demo-ledger mono" aria-label="Records created">
            <div><dt>Quotes created</dt><dd>{s.ledger.quotes.length}</dd></div>
            <div><dt>Payments taken</dt><dd>{s.ledger.charges.length}</dd></div>
            <div><dt>Policies issued</dt><dd>{s.ledger.policies.length}</dd></div>
          </dl>
          {confirm ? (
            <div className="demo-confirm">
              <p>Clear everything saved in this browser and start again?</p>
              <button className="btn btn-sm btn-danger" onClick={() => { setOpen(false); onReset(); }}>Yes, reset</button>
              <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(false)}>Keep my progress</button>
            </div>
          ) : (
            <button type="button" className="link-btn demo-reset" onClick={() => setConfirm(true)}>Reset demo</button>
          )}
        </div>
      )}
      <span className="sr-only"><Icon.info /></span>
    </div>
  );
}
