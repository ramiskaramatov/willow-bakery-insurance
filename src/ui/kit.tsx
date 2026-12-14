import { useEffect, useId, useRef, useState, type ReactNode, type InputHTMLAttributes, type KeyboardEvent, forwardRef } from 'react';

export const Icon = {
  alert: (p: { size?: number }) => (
    <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1.8 19 17.5H1L10 1.8Zm0 4.4a.9.9 0 0 0-.9.9v4.6a.9.9 0 0 0 1.8 0V7.1a.9.9 0 0 0-.9-.9Zm0 9.6a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2Z"/></svg>
  ),
  check: (p: { size?: number }) => (
    <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="m4.5 10.5 3.6 3.6 7.4-8"/></svg>
  ),
  cross: (p: { size?: number }) => (
    <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="m5.5 5.5 9 9m0-9-9 9"/></svg>
  ),
  arrowLeft: () => (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M16 10H4m5-5-5 5 5 5"/></svg>
  ),
  chevronDown: (p: { size?: number }) => (
    <svg width={p.size ?? 16} height={p.size ?? 16} viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="m5 7.5 5 5 5-5"/></svg>
  ),
  chevronRight: () => (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="m7.5 4.5 5.5 5.5-5.5 5.5"/></svg>
  ),
  calendar: () => (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M3 8.5h14M7 2.8v3.4M13 2.8v3.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
  ),
  minus: () => (
    <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
  ),
  plus: () => (
    <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10M10 5v10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
  ),
  chevronLeft: () => (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="m12.5 4.5-5.5 5.5 5.5 5.5"/></svg>
  ),
  arrowRight: () => (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M4 10h12m-5-5 5 5-5 5"/></svg>
  ),
  pencil: () => (
    <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" d="m13.5 3.5 3 3L7 16H4v-3l9.5-9.5Z"/></svg>
  ),
  alertCircle: (p: { size?: number }) => (
    <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" strokeWidth="1.5"/><path fill="currentColor" d="M9.2 5.2h1.6v6.2H9.2zM10 12.9a1.05 1.05 0 1 1 0 2.1 1.05 1.05 0 0 1 0-2.1Z"/></svg>
  ),
  info: (p: { size?: number }) => (
    <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" strokeWidth="1.8"/><path fill="currentColor" d="M9.1 9h1.8v5.5H9.1zM10 5.2a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z"/></svg>
  ),
  lock: () => (
    <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>
  ),
};

export function Spinner({ label }: { label?: string }) {
  return <span className="spinner" role={label ? 'status' : undefined} aria-label={label} />;
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** A line shown beneath the input. */
  note?: ReactNode;
  prefix?: string;
  width?: 'full' | 'md' | 'sm' | 'xs';
  /** The clean style: a small label above, one line underneath, a hint or the error below. */
  line?: boolean;
  /** Controls at the right end of the line, such as a stepper. */
  suffix?: ReactNode;
};

/** A small ⓘ beside a label: its hint shows on hover, keyboard focus or a tap, and screen readers hear it with the field. */
export function InfoTip({ id, children }: { id: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span className={`tip ${open ? 'is-open' : ''}`} onMouseLeave={() => setOpen(false)}>
      <button type="button" className="tip-btn" aria-label="More information" aria-describedby={id} aria-expanded={open}
        onClick={() => setOpen(o => !o)} onBlur={() => setOpen(false)} onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
        <Icon.info size={13} />
      </button>
      <span id={id} role="tooltip" className="tip-pop">{children}</span>
    </span>
  );
}

/** The error under a field: a warning mark, then the message. */
export function ErrorMsg({ id, children }: { id?: string; children: ReactNode }) {
  return <p id={id} className="lf-msg is-error"><Icon.alertCircle size={13} /> <span>{children}</span></p>;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, hint, error, note, prefix, suffix, width = 'full', id, className, line, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  const hintId = hint ? `${fid}-hint` : undefined;
  const errId = error ? `${fid}-err` : undefined;
  if (line) {
    // A label above, one line underneath, and one message below: a hint, or the error in its place.
    return (
      <div className={`field lf ${error ? 'has-error' : ''} ${className ?? ''}`}>
        <div className="lf-head"><label htmlFor={fid} className="lf-label">{label}</label>{hint && <InfoTip id={hintId!}>{hint}</InfoTip>}</div>
        <div className={`input-wrap lf-box w-${width}`}>
          {prefix && <span className="input-prefix" aria-hidden="true">{prefix}</span>}
          <input
            ref={ref}
            id={fid}
            className={`input ${prefix ? 'with-prefix' : ''} ${suffix ? 'with-suffix' : ''}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}
            {...rest}
          />
          {suffix}
        </div>
        {error && <ErrorMsg id={errId}>{error}</ErrorMsg>}
      </div>
    );
  }
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className ?? ''}`}>
      <label htmlFor={fid} className="field-label">{label}</label>
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
      {error && <p id={errId} className="field-error"><Icon.alert size={16} /> {error}</p>}
      <div className={suffix ? 'input-row' : undefined} style={suffix ? undefined : { display: 'contents' }}>
      <div className={`input-wrap w-${width}`}>
          {prefix && <span className="input-prefix" aria-hidden="true">{prefix}</span>}
          <input
            ref={ref}
            id={fid}
            className={`input ${prefix ? 'with-prefix' : ''}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={[hintId, note ? `${fid}-note` : undefined, errId].filter(Boolean).join(' ') || undefined}
            {...rest}
          />
        </div>
        {suffix}
      </div>
      {note && <p id={`${fid}-note`} className="field-note">{note}</p>}
    </div>
  );
});

export function Choices<T extends string>({ legend, hint, name, value, onChange, options, error, columns = 1, line }: {
  legend: string; hint?: string; name: string; value: T | ''; onChange: (v: T) => void;
  options: { value: T; label: string; hint?: string }[]; error?: string; columns?: 1 | 2; line?: boolean;
}) {
  const id = useId();
  return (
    <fieldset className={`field choices ${line ? 'lf' : ''} ${error ? 'has-error' : ''}`} aria-describedby={[hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined} id={`fs-${name}`}>
      <legend className={line ? 'lf-label' : 'field-label'}>{legend}{line && hint && <InfoTip id={`${id}-h`}>{hint}</InfoTip>}</legend>
      {!line && hint && <p id={`${id}-h`} className="field-hint">{hint}</p>}
      {!line && error && <p id={`${id}-e`} className="field-error"><Icon.alert size={16} /> {error}</p>}
      <div className={`choice-grid cols-${columns}`}>
        {options.map(o => (
          <label key={o.value} className={`choice ${value === o.value ? 'is-on' : ''}`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} aria-invalid={error ? true : undefined} />
            <span className="choice-dot" aria-hidden="true" />
            <span className="choice-text">
              <span className="choice-label">{o.label}</span>
              {o.hint && <span className="choice-hint">{o.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {line && error && <ErrorMsg id={`${id}-e`}>{error}</ErrorMsg>}
    </fieldset>
  );
}

export function ErrorSummary({ errors, labels }: { errors: Record<string, string | undefined>; labels: Record<string, string> }) {
  const entries = Object.entries(errors).filter(([, v]) => v);
  if (!entries.length) return null;
  return (
    <div className="error-summary" role="alert" tabIndex={-1} id="error-summary">
      <p className="error-summary-title"><Icon.alert /> {entries.length === 1 ? 'Fix 1 answer to continue' : `Fix ${entries.length} answers to continue`}</p>
      <ul>
        {entries.map(([k, v]) => (
          <li key={k}><a href={`#f-${k}`} onClick={e => { e.preventDefault(); const el = document.getElementById(`f-${k}`) ?? document.querySelector<HTMLElement>(`#fs-${k} input`); el?.focus(); }}>{labels[k] ?? k}<span className="sr-only">: {v}</span></a></li>
        ))}
      </ul>
    </div>
  );
}

/** Quiet − and + at the end of a number field. The field itself takes the arrow keys, so these stay out of the tab order. */
export function Stepper({ label, onStep, canDown = true, canUp = true }: { label: string; onStep: (d: 1 | -1) => void; canDown?: boolean; canUp?: boolean }) {
  return (
    <span className="stepper">
      <button type="button" tabIndex={-1} className="step-btn" aria-label={`Decrease ${label}`} disabled={!canDown} onClick={() => onStep(-1)}><Icon.minus /></button>
      <button type="button" tabIndex={-1} className="step-btn" aria-label={`Increase ${label}`} disabled={!canUp} onClick={() => onStep(1)}><Icon.plus /></button>
    </span>
  );
}

/** Group whole pounds with commas: 180000 shows as 180,000. */
export const groupDigits = (d: string) => d.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Keep only digits, store them bare, and put the caret back after the same digit once the commas move. */
export function onGroupedChange(e: React.ChangeEvent<HTMLInputElement>, save: (digits: string) => void) {
  const el = e.target;
  const before = el.value.slice(0, el.selectionStart ?? el.value.length).replace(/\D/g, '').length;
  const d = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  save(d);
  requestAnimationFrame(() => {
    const shown = el.value; let i = 0, c = 0;
    while (i < shown.length && c < before) { if (/\d/.test(shown[i])) c++; i++; }
    if (document.activeElement === el) el.setSelectionRange(i, i);
  });
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const toDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const toIso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => { const d = toDate(iso); d.setUTCDate(d.getUTCDate() + n); return toIso(d); };
const addMonths = (iso: string, n: number) => { const d = toDate(iso); const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); return toIso(d); };
const weekday = (iso: string) => (toDate(iso).getUTCDay() + 6) % 7; // Monday first
export const longDate = (iso: string) => { const d = toDate(iso); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

/** A date field with a calendar in the site's own style, in place of the browser's. */
export function DateField({ id, label, hint, value, min, today, onChange, error }: { id: string; label: string; hint?: ReactNode; value: string; min: string; today: string; onChange: (iso: string) => void; error?: string }) {
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(value || min);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;

  useEffect(() => {
    if (!open) return;
    grid.current?.querySelector<HTMLButtonElement>(`[data-iso="${focus}"]`)?.focus();
  }, [open, focus]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const show = () => { setFocus(value || min); setOpen(true); };
  const close = () => { setOpen(false); trigger.current?.focus(); };
  const pick = (iso: string) => { onChange(iso); close(); };
  const move = (iso: string) => setFocus(iso < min ? min : iso);
  const onKey = (e: KeyboardEvent) => {
    const k = e.key;
    const to =
      k === 'ArrowLeft' ? addDays(focus, -1) : k === 'ArrowRight' ? addDays(focus, 1) :
      k === 'ArrowUp' ? addDays(focus, -7) : k === 'ArrowDown' ? addDays(focus, 7) :
      k === 'Home' ? addDays(focus, -weekday(focus)) : k === 'End' ? addDays(focus, 6 - weekday(focus)) :
      k === 'PageUp' ? addMonths(focus, e.shiftKey ? -12 : -1) : k === 'PageDown' ? addMonths(focus, e.shiftKey ? 12 : 1) : null;
    if (to) { e.preventDefault(); move(to); }
    else if (k === 'Escape') { e.preventDefault(); close(); }
  };

  const first = focus.slice(0, 8) + '01';
  const start = addDays(first, -weekday(first));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const weeks = cells.slice(35).some(c => c.slice(0, 7) === first.slice(0, 7)) ? 6 : 5;
  const month = toDate(first);
  const canPrev = addMonths(first, -1).slice(0, 7) >= min.slice(0, 7);

  return (
    <div ref={wrap} className={`field lf date-field ${error ? 'has-error' : ''}`}>
      <div className="lf-head"><label id={labelId} htmlFor={id} className="lf-label">{label}</label>{hint && <InfoTip id={hintId!}>{hint}</InfoTip>}</div>
      <div className="input-wrap lf-box w-full">
        <button ref={trigger} id={id} type="button" className={`input date-btn ${value ? '' : 'is-empty'}`} aria-haspopup="dialog" aria-expanded={open}
          aria-labelledby={`${labelId} ${valueId}`} aria-invalid={error ? true : undefined} aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}
          onClick={() => (open ? setOpen(false) : show())}>
          <span id={valueId}>{value ? longDate(value) : 'Choose a date'}</span>
          <Icon.calendar />
        </button>
      </div>
      {open && (
        <div className="cal" role="dialog" aria-label={`Choose ${label.toLowerCase()}`}>
          <div className="cal-head">
            <button type="button" className="cal-nav" aria-label="Previous month" disabled={!canPrev} onClick={() => move(addMonths(focus, -1))}><Icon.chevronLeft /></button>
            <p className="cal-title" aria-live="polite">{MONTHS[month.getUTCMonth()]} {month.getUTCFullYear()}</p>
            <button type="button" className="cal-nav" aria-label="Next month" onClick={() => move(addMonths(focus, 1))}><Icon.chevronRight /></button>
          </div>
          <div className="cal-grid" ref={grid} role="grid" aria-label={`${MONTHS[month.getUTCMonth()]} ${month.getUTCFullYear()}`} onKeyDown={onKey}>
            <div className="cal-row" role="row">{DAYS.map(d => <span key={d} className="cal-dow" role="columnheader" aria-label={d}>{d.slice(0, 2)}</span>)}</div>
            {Array.from({ length: weeks }, (_, w) => (
              <div key={w} className="cal-row" role="row">
                {cells.slice(w * 7, w * 7 + 7).map(c => {
                  const out = c.slice(0, 7) !== first.slice(0, 7);
                  const off = c < min;
                  return (
                    <span key={c} role="gridcell" aria-selected={c === value}>
                      <button type="button" data-iso={c} tabIndex={c === focus ? 0 : -1}
                        className={`cal-day ${out ? 'is-out' : ''} ${c === value ? 'is-on' : ''} ${c === today ? 'is-today' : ''}`}
                        aria-label={`${DAYS[weekday(c)]} ${longDate(c)}${c === today ? ', today' : ''}`} aria-current={c === today ? 'date' : undefined}
                        disabled={off} onClick={() => pick(c)}>
                        {toDate(c).getUTCDate()}
                      </button>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="cal-foot">
            <button type="button" className="link-btn" onClick={() => pick(today)}>Today</button>
            <button type="button" className="link-btn" onClick={close}>Close</button>
          </div>
        </div>
      )}
      {error && <ErrorMsg id={errId}>{error}</ErrorMsg>}
    </div>
  );
}

/**
 * The page frame every screen after the questions shares with them: the small gold line at the
 * top, the serif title and its intro in the same place and size, and the actions on the line at
 * the bottom.
 */
export function FlowPage({ eyebrow, title, sub, h1Ref, foot, children, className = '', onSubmit, busy }: {
  eyebrow?: ReactNode; title: ReactNode; sub?: ReactNode; h1Ref?: React.Ref<HTMLHeadingElement>;
  foot?: ReactNode; children?: ReactNode; className?: string;
  onSubmit?: (e: React.FormEvent) => void; busy?: boolean;
}) {
  const inner = (
    <>
      <div className="build-top">{eyebrow ? <p className="build-welcome">{eyebrow}</p> : <span />}<span /></div>
      <div className="question build-page">
        <header className="build-head">
          <h1 ref={h1Ref} tabIndex={-1} className="build-title">{title}</h1>
          {sub && <p className="build-sub">{sub}</p>}
        </header>
        <div className="flow-body">{children}</div>
      </div>
      {foot && <footer className="page-foot">{foot}</footer>}
    </>
  );
  return onSubmit
    ? <form className={`build flow ${className}`} onSubmit={onSubmit} noValidate aria-busy={busy}>{inner}</form>
    : <div className={`build flow ${className}`}>{inner}</div>;
}
