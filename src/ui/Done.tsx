import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { State } from '../domain/store';
import { gbp, longDate, POLICY } from '../domain/fixtures';
import { Icon } from './kit';
import { Logo } from './Logo';
import roundel from '../assets/brand/roundel.jpg';
import inscription from '../assets/brand/inscription.jpg';
import closingScene from '../assets/scenes/daphne-courtyard.jpg';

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
  const reduce = useReducedMotion();
  useEffect(() => { h1.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, []);
  const first = s.answers.contactName.split(' ')[0];

  return (
    <div className="stage">
      <div className="question">
        <div className="print-head" aria-hidden="true"><Logo className="print-logo" caps size={36} /><span>Policy schedule · {p.reference}</span></div>
        <div className="scene scene-done" aria-hidden="true">
          <img src={closingScene} width={1376} height={625} alt="" decoding="async" />
        </div>
        <motion.img
          className="done-roundel"
          src={roundel}
          width={112}
          height={112}
          alt="The Soteria seal: the woman from the 5th-century Soteria mosaic"
          initial={reduce ? false : { opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32, delay: 0.1 }}
        />
        <div className="screen-only">
          <p className="eyebrow">Policy active</p>
          <h1 ref={h1} tabIndex={-1}>You’re covered, {first}.</h1>
          <p className="lede">{s.answers.businessName} is insured from today. Save or print your policy below.</p>
        </div>
        <div className="print-only print-title">
          <h1>Policy schedule</h1>
          <p>Business insurance for {s.answers.businessName}. Issued {longDate(POLICY.start)}. Demo document, not a real policy.</p>
        </div>

        <section className="block" aria-labelledby="pol-h">
          <h2 id="pol-h">Your policy</h2>
          <dl className="terms">
            <div><dt>Policy reference</dt><dd className="mono strong">{p.reference}</dd></div>
            <div><dt>Policyholder</dt><dd>{s.answers.businessName}, {s.answers.line1}, {s.answers.town} {s.answers.postcode.toUpperCase()}</dd></div>
            <div><dt>Contact</dt><dd>{s.answers.contactName}, {s.answers.email}</dd></div>
            <div><dt>Status</dt><dd><span className="tag tag-ok"><Icon.check size={12} /> Active</span></dd></div>
            <div><dt>Start</dt><dd>{longDate(POLICY.start)}</dd></div>
            <div><dt>Expiry</dt><dd>{longDate(POLICY.end)}</dd></div>
            <div><dt>Employees</dt><dd>{q.employees}</dd></div>
            <div><dt>Public liability</dt><dd>Up to £1,000,000</dd></div>
            <div><dt>Business equipment</dt><dd>£15,000, £250 excess per claim</dd></div>
            <div><dt>Not covered</dt><dd>Stock spoilage</dd></div>
            <div><dt>Price</dt><dd>{gbp(q.monthly)} a month, {gbp(q.monthly * 12)} a year</dd></div>
          </dl>
        </section>

        <section className="block receipt" aria-labelledby="rc-h">
          <h2 id="rc-h">Payment receipt</h2>
          <dl className="terms mono">
            <div><dt>Receipt</dt><dd>{p.receipt}</dd></div>
            <div><dt>Paid</dt><dd>{gbp(q.monthly)} on {longDate('2026-12-07')}</dd></div>
            <div><dt>Card</dt><dd>Test card ending {p.cardLast4 ?? s.card.number.replace(/\s/g, '').slice(-4)}</dd></div>
            <div><dt>Next payment</dt><dd>{gbp(q.monthly)} on {longDate('2027-01-07')}</dd></div>
            <div><dt>Remaining</dt><dd>11 × {gbp(q.monthly)}</dd></div>
          </dl>
        </section>

        <div className="print-only print-colophon">
          <img src={inscription} width={1000} height={150} alt="ΣΩΤΗΡΙΑ, Soteria, in the original mosaic lettering" />
          <p>Soteria, Greek for safety and preservation. Portrait and lettering from the Soteria mosaic, Daphne, late 4th to 5th century AD, Hatay Archaeology Museum. Photo by Dosseman, CC BY-SA 4.0, cropped and resized.</p>
        </div>

        <div className="actions">
          <button className="btn btn-primary" onClick={() => printPolicy(`${s.answers.businessName} policy ${p.reference}`)}>Save or print policy</button>
          <button className="btn btn-ghost" onClick={onRestart}>Start a new demo</button>
        </div>
      </div>
    </div>
  );
}
