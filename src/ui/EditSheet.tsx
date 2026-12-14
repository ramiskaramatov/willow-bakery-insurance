import { useEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { employeeError, money } from '../domain/steps';
import { changeEmployees } from '../domain/actions';
import { longDate } from '../domain/fixtures';
import { Field, Icon, Stepper } from './kit';

export function EditSheet({ s, open, onClose }: { s: State; open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const saved = s.quote ? String(s.quote.employees) : s.answers.employees;
  const [value, setValue] = useState(saved);
  const [error, setError] = useState<string>();
  // Reset the field while rendering the open, so the dialog never shows before the reset lands.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) { setValue(s.answers.employees); setError(undefined); }
  }

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      requestAnimationFrame(() => document.getElementById('edit-employees')?.focus());
    }
    if (!open && d.open) d.close();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = employeeError(value);
    if (err) { setError(err); document.getElementById('edit-employees')?.focus(); return; }
    onClose();
    void changeEmployees(Number(value));
  };

  const a = s.answers;
  const step = (d: 1 | -1) => { const n = Number(value); const v = String(Number.isInteger(n) && n > 0 ? Math.min(999, Math.max(1, n + d)) : 1); setValue(v); if (error) setError(employeeError(v)); };
  const dirty = value.trim() !== s.answers.employees;

  return (
    <dialog ref={ref} className="sheet" aria-labelledby="edit-title" onClose={onClose} onCancel={onClose}>
      <form onSubmit={submit} noValidate className="sheet-inner">
        <div className="sheet-head">
          <div>
            <h2 id="edit-title">About your business</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close without changing anything"><Icon.cross /></button>
        </div>
        <p className="sheet-lede">Change what’s wrong and we’ll reprice. Everything else stays as you entered it.</p>

        <dl className="sheet-list">
          <div><dt>Business</dt><dd>{a.businessName}</dd></div>
          <div><dt>Trading since</dt><dd>{a.tradingSince}</dd></div>
          <div><dt>Turnover</dt><dd>{money(a.turnover)} a year</dd></div>
        </dl>

        <Field
          line
          className="sheet-line"
          id="edit-employees"
          label="Employees"
          hint={`Saved as ${saved}. Count everyone on your payroll.`}
          inputMode="numeric"
          value={value}
          onChange={e => { setValue(e.target.value); if (error) setError(employeeError(e.target.value)); }}
          error={error}
          maxLength={3}
          role="spinbutton"
          aria-valuemin={1}
          aria-valuemax={999}
          aria-valuenow={Number(value) || undefined}
          autoComplete="off"
          onKeyDown={e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); step(e.key === 'ArrowUp' ? 1 : -1); } }}
          suffix={<Stepper label="employee count" onStep={step} canDown={Number(value) > 1} canUp={Number(value) < 999} />}
        />

        <dl className="sheet-list">
          <div><dt>Past claims</dt><dd>{a.claims === 'none' ? 'None' : 'Yes'}</dd></div>
          <div><dt>Cover starts</dt><dd>{longDate(a.startDate)}</dd></div>
        </dl>

        {s.accepted && (
          <p className="callout callout-info small"><Icon.info /> <span>Saving a change clears your acceptance. You’ll review the new price before accepting again.</span></p>
        )}

        <div className="sheet-actions">
          <button type="submit" className="btn btn-primary" disabled={!dirty && !error}>Update my quote</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </dialog>
  );
}
