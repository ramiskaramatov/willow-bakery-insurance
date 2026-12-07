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

  return (
    <div className="demo">
      <button ref={btn} className="demo-btn" aria-expanded={open} aria-controls="demo-panel" onClick={() => { setOpen(o => !o); setConfirm(false); }}>
        <span className="demo-chip">Demo</span> Controls{armed > 0 && <span className="demo-armed">{armed} armed</span>}
      </button>
      {open && (
        <div ref={panel} id="demo-panel" className="demo-panel" role="region" aria-label="Demo controls">
          <p className="demo-title">Reviewer controls</p>
          <p className="demo-note">Not part of the customer experience. Arm a failure, then do the action. It fails once, then works on retry.</p>
          <fieldset>
            <legend className="sr-only">Failures</legend>
            {([
              ['failGenerate', 'Fail the next quote', 'Step 06'],
              ['failRecalc', 'Fail the next reprice', 'Step 09'],
              ['failPayment', 'Fail the next payment', 'Step 11'],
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
            <button className="btn btn-sm btn-ghost demo-reset" onClick={() => setConfirm(true)}>Reset demo</button>
          )}
        </div>
      )}
      <span className="sr-only"><Icon.info /></span>
    </div>
  );
}
