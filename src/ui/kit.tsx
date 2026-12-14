import { useId, useState, type ReactNode, type InputHTMLAttributes, forwardRef } from 'react';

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

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, hint, error, note, prefix, width = 'full', id, className, line, ...rest }, ref) {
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
            className={`input ${prefix ? 'with-prefix' : ''}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}
            {...rest}
          />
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
