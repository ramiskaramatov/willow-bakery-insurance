import { useEffect, useRef } from 'react';
import type { State } from '../domain/store';
import { gbp, longDate, POLICY } from '../domain/fixtures';
import { shortDate } from '../domain/steps';
import { FlowPage, Icon } from './kit';
import { Logo } from './Logo';
import inscription from '../assets/brand/inscription.jpg';

/** Print with a sensible file name for "Save as PDF", then restore the tab title. */
function printPolicy(title: string) {
  const before = document.title;
  document.title = title;
  const restore = () => { document.title = before; window.removeEventListener('afterprint', restore); };
  window.addEventListener('afterprint', restore);
  window.print();
}

export function Done({ s, onRestart }: { s: State; onRestart: () => void }) {
  const q = s.quote!;
  const p = s.policy!;
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h1.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, []);
  const first = s.answers.contactName.split(' ')[0];
  const last4 = p.cardLast4 ?? s.card.number.replace(/\s/g, '').slice(-4);

  return (
    <FlowPage
      h1Ref={h1}
      eyebrow="Policy active"
      title={`You’re covered, ${first}.`}
      sub={<>{s.answers.businessName} is insured from {longDate(POLICY.start)}.<br />Save or print your policy below.</>}
      className="flow-done"
      foot={<>
        <button type="button" className="link-btn foot-back done-new" onClick={onRestart}>Start a new demo</button>
        <button type="button" className="btn btn-primary home-cta" onClick={() => printPolicy(`${s.answers.businessName} policy ${p.reference}`)}>
          Save or print policy <Icon.arrowRight />
        </button>
      </>}
    >
      <div className="print-head" aria-hidden="true"><Logo className="print-logo" /><span>Policy schedule · {p.reference}</span></div>
      <div className="print-only print-title">
        <h2>Policy schedule</h2>
        <p>Business insurance for {s.answers.businessName}. Issued {longDate(POLICY.start)}. Demo document, not a real policy.</p>
      </div>

      <div className="ra-grid done-grid">
        <section aria-labelledby="pol-h">
          <div className="flow-h2-row">
            <h2 id="pol-h" className="flow-h2">Your policy</h2>
            <span className="tag tag-ok"><Icon.check size={12} /> Active</span>
          </div>
          <dl className="flow-terms">
            <div><dt>Policy reference</dt><dd className="strong">{p.reference}</dd></div>
            <div><dt>Policyholder</dt><dd>{s.answers.businessName}</dd></div>
            <div><dt>Address</dt><dd>{s.answers.line1}, {s.answers.town} {s.answers.postcode.toUpperCase()}</dd></div>
            <div><dt>Contact</dt><dd>{s.answers.contactName}</dd></div>
            <div><dt>Email</dt><dd>{s.answers.email}</dd></div>
            <div><dt>Starts</dt><dd>{longDate(POLICY.start)}</dd></div>
            <div><dt>Ends</dt><dd>{longDate(POLICY.end)}</dd></div>
            <div><dt>Employees</dt><dd>{q.employees}</dd></div>
            <div><dt>Public liability</dt><dd>Up to £1,000,000</dd></div>
            <div><dt>Equipment</dt><dd>£15,000, £250 excess per claim</dd></div>
            <div><dt>Not covered</dt><dd>Stock spoilage</dd></div>
          </dl>
        </section>

        <section aria-labelledby="rc-h">
          <h2 id="rc-h" className="flow-h2">Payment receipt</h2>
          <dl className="flow-terms">
            <div><dt>Receipt</dt><dd>{p.receipt}</dd></div>
            <div><dt>Paid</dt><dd>{gbp(q.monthly)}, {shortDate('2026-12-07')}</dd></div>
            <div><dt>Card</dt><dd>Visa ending {last4}</dd></div>
            <div><dt>Next</dt><dd>{gbp(q.monthly)}, {shortDate('2027-01-07')}</dd></div>
            <div><dt>Remaining</dt><dd>11 × {gbp(q.monthly)}</dd></div>
            <div><dt>Monthly</dt><dd>{gbp(q.monthly)}</dd></div>
            <div className="ra-total"><dt>For the year</dt><dd>{gbp(q.monthly * 12)}</dd></div>
          </dl>
        </section>
      </div>

      <div className="print-only print-colophon">
        <img src={inscription} width={1000} height={150} alt="ΣΩΤΗΡΙΑ, Soteria, in the original mosaic lettering" />
        <p>Soteria, Greek for safety, deliverance and preservation.</p>
      </div>
    </FlowPage>
  );
}
