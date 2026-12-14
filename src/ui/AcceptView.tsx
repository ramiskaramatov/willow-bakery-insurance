import { useEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { goView, setAccepted } from '../domain/actions';
import { gbp, longDate, POLICY } from '../domain/fixtures';
import { FlowPage, Icon } from './kit';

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
  const total = q.monthly * POLICY.instalments;
  const stale = s.quoteStatus !== 'current';
  useEffect(() => { if (stale) goView('quote'); }, [stale]);
  if (stale) return null;

  return (
    <FlowPage
      h1Ref={h1}
      eyebrow={s.answers.businessName}
      title="Review and accept"
      sub="Check your cover and payments. You won’t be charged until the next step."
      className="flow-accept"
      foot={<>
        <button type="button" className="link-btn foot-back" onClick={() => goView('quote')}><Icon.chevronLeft /> Back to quote</button>
        <button className="btn btn-primary" onClick={() => (accepted ? goView('checkout') : setNudge(true))}>
          Continue to checkout <Icon.arrowRight />
        </button>
      </>}
    >
      <div className="ra-grid">
        <section aria-labelledby="sum-h">
          <div className="flow-h2-row">
            <h2 id="sum-h" className="flow-h2">Your cover</h2>
            <button type="button" className="link-btn qv-change" onClick={onEdit}><Icon.pencil /> Change answers</button>
          </div>
          <dl className="flow-terms">
            <div><dt>Policyholder</dt><dd>{s.answers.businessName}, {s.answers.town} {s.answers.postcode.toUpperCase()}</dd></div>
            <div><dt>Cover dates</dt><dd>{longDate(POLICY.start)} to {longDate(POLICY.end)}</dd></div>
            <div><dt>Employees</dt><dd>{q.employees}</dd></div>
            <div><dt>Public liability</dt><dd>Up to £1,000,000</dd></div>
            <div><dt>Business equipment</dt><dd>£15,000 of cover</dd></div>
            <div><dt>Equipment excess</dt><dd>£250 per equipment claim</dd></div>
            <div><dt>Not covered</dt><dd>Stock spoilage</dd></div>
          </dl>
        </section>

        <section aria-labelledby="pay-h">
          <h2 id="pay-h" className="flow-h2">How you’ll pay</h2>
          <dl className="flow-terms ra-pay">
            <div><dt>Today</dt><dd>{gbp(q.monthly)}</dd></div>
            <div><dt>Then monthly, 11 times</dt><dd>{gbp(q.monthly)}</dd></div>
            <div className="ra-total"><dt>Total for the year</dt><dd>{gbp(total)}</dd></div>
          </dl>
          <p className="flow-small">12 equal payments on the 7th of each month. No fees, no interest.</p>
          <button type="button" className="link-btn ra-dates" aria-haspopup="dialog" onClick={() => setShowAll(true)}><Icon.calendar /> Show all 12 payment dates</button>
        </section>
      </div>

      <label className={`accept-box ${accepted ? 'is-on' : ''} ${nudge && !accepted ? 'is-nudge' : ''}`}>
        <input type="checkbox" checked={accepted} onChange={e => { setAccepted(e.target.checked); setNudge(false); }} aria-describedby={nudge && !accepted ? 'accept-err' : undefined} />
        <span className="cover-check" aria-hidden="true"><Icon.check size={14} /></span>
        <span>I’ve checked the details above and accept this quote of <strong>{gbp(q.monthly)} a month</strong> for {q.employees} employees.</span>
      </label>
      {nudge && !accepted && <p id="accept-err" className="field-error" role="alert"><Icon.alert size={16} /> Tick the box to accept the quote before paying.</p>}

      <DatesDialog open={showAll} onClose={() => setShowAll(false)} monthly={q.monthly} />
    </FlowPage>
  );
}

/** The 12 payment dates in a small window over a blurred page. */
function DatesDialog({ open, onClose, monthly }: { open: boolean; onClose: () => void; monthly: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const dates = schedule();
  return (
    <dialog ref={ref} className="dates-dialog" aria-labelledby="dates-h" onClose={onClose} onCancel={onClose}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dates-inner">
        <div className="dates-head">
          <h2 id="dates-h">Your 12 payment dates</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon.cross /></button>
        </div>
        <ol className="dates-list">
          {dates.map((d, i) => <li key={d}><span className="dl-n">{i + 1}</span><span className="dl-d">{longDate(d)}</span><span className="dl-a">{gbp(monthly)}{i === 0 && <em> today</em>}</span></li>)}
        </ol>
        <p className="dates-total"><span>Total</span><span>{gbp(monthly * POLICY.instalments)}</span></p>
      </div>
    </dialog>
  );
}
