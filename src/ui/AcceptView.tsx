import { useEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { goView, setAccepted } from '../domain/actions';
import { gbp, longDate, POLICY } from '../domain/fixtures';
import { Icon } from './kit';

export const schedule = () => Array.from({ length: POLICY.instalments }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11 + i, 7));
  return d.toISOString().slice(0, 10);
});

export function AcceptView({ s, onEdit }: { s: State; onEdit: () => void }) {
  const q = s.quote!;
  const h1 = useRef<HTMLHeadingElement>(null);
  const [showAll, setShowAll] = useState(false);
  const [nudge, setNudge] = useState(false);
  useEffect(() => { h1.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, []);
  const accepted = s.accepted?.quoteId === q.id;
  const dates = schedule();
  const total = q.monthly * POLICY.instalments;
  const stale = s.quoteStatus !== 'current';
  useEffect(() => { if (stale) goView('quote'); }, [stale]);
  if (stale) return null;

  return (
    <div className="stage">
      <div className="question">
        <button type="button" className="link-btn back" onClick={() => goView('quote')}><Icon.arrowLeft /> Back to quote</button>
        <p className="eyebrow">Before you buy</p>
        <h1 ref={h1} tabIndex={-1}>Review and accept</h1>
        <p className="lede">This is exactly what you’re agreeing to. Nothing is charged until the next step.</p>

        <section className="block" aria-labelledby="sum-h">
          <h2 id="sum-h">Your cover</h2>
          <dl className="terms">
            <div><dt>Policyholder</dt><dd>{s.answers.businessName}, {s.answers.line1}, {s.answers.town} {s.answers.postcode.toUpperCase()}</dd></div>
            <div><dt>Cover dates</dt><dd>{longDate(POLICY.start)} to {longDate(POLICY.end)}</dd></div>
            <div><dt>Employees</dt><dd>{q.employees}</dd></div>
            <div><dt>Public liability</dt><dd>Up to £1,000,000</dd></div>
            <div><dt>Business equipment</dt><dd>£15,000 of cover</dd></div>
            <div><dt>Equipment excess</dt><dd>£250 per equipment claim</dd></div>
            <div><dt>Not covered</dt><dd>Stock spoilage</dd></div>
          </dl>
          <button type="button" className="link-btn" onClick={onEdit}><Icon.pencil /> Something wrong? Change your answers</button>
        </section>

        <section className="block" aria-labelledby="pay-h">
          <h2 id="pay-h">How you’ll pay</h2>
          <div className="pay-summary">
            <div><span className="ps-label">Today</span><span className="ps-value mono">{gbp(q.monthly)}</span></div>
            <div><span className="ps-label">Then monthly, 11 times</span><span className="ps-value mono">{gbp(q.monthly)}</span></div>
            <div className="ps-total"><span className="ps-label">Total for the year</span><span className="ps-value mono">{gbp(total)}</span></div>
          </div>
          <p className="muted small">12 equal payments, taken on the 7th of each month. No fees, no interest.</p>
          <button type="button" className="link-btn" aria-expanded={showAll} aria-controls="sched" onClick={() => setShowAll(v => !v)}>{showAll ? 'Hide' : 'Show'} all 12 payment dates</button>
          {showAll && (
            <ol id="sched" className="sched mono">
              {dates.map((d, i) => <li key={d}><span>{i + 1}.</span><span>{longDate(d)}</span><span>{gbp(q.monthly)}{i === 0 ? ' · today' : ''}</span></li>)}
            </ol>
          )}
        </section>

        <label className={`accept-box ${accepted ? 'is-on' : ''} ${nudge && !accepted ? 'is-nudge' : ''}`}>
          <input type="checkbox" checked={accepted} onChange={e => { setAccepted(e.target.checked); setNudge(false); }} aria-describedby={nudge && !accepted ? 'accept-err' : undefined} />
          <span className="cover-check" aria-hidden="true"><Icon.check size={14} /></span>
          <span>I’ve checked the details above and accept this quote of <strong>{gbp(q.monthly)} a month</strong> for {q.employees} employees.</span>
        </label>
        {nudge && !accepted && <p id="accept-err" className="field-error" role="alert"><Icon.alert size={16} /> Tick the box to accept the quote before paying.</p>}

        <div className="actions">
          <button className="btn btn-primary" onClick={() => (accepted ? goView('checkout') : setNudge(true))}>
            Continue to payment <Icon.arrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}
