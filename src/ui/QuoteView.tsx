import { useEffect, useRef } from 'react';
import type { State } from '../domain/store';
import { goView, recalc, undoChange } from '../domain/actions';
import { gbp, longDate, POLICY } from '../domain/fixtures';
import { Icon, Spinner } from './kit';
import { Ticker } from './Slip';

export function QuoteView({ s, onEdit }: { s: State; onEdit: () => void }) {
  const q = s.quote!;
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h1.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, []);
  const status = s.quoteStatus;
  const prev = s.previous;

  return (
    <div className="stage">
      <div className="question">
        <p className="eyebrow">{s.answers.businessName}</p>
        <h1 ref={h1} tabIndex={-1}>{prev && status === 'current' ? 'Your quote is updated' : 'Your quote is ready'}</h1>

        <div className={`quote-hero ${status !== 'current' ? 'is-muted' : ''}`} aria-live="polite">
          {status === 'current' && (
            <>
              <p className="quote-price">
                {prev && <s className="mono">{gbp(prev.monthly)}</s>}
                <span className="mono"><Ticker value={q.monthly} from={prev?.monthly} /></span>
                <span className="quote-per">a month</span>
              </p>
              {prev ? (
                <p className="quote-why">
                  <strong>{q.monthly >= prev.monthly ? 'Up' : 'Down'} {gbp(Math.abs(q.monthly - prev.monthly))} a month</strong> because you now have {q.employees} employees, not {prev.employees}. That’s the only change: your cover, excess and dates are exactly the same.
                </p>
              ) : (
                <p className="quote-why">For public liability and business equipment cover, starting {longDate(s.answers.startDate)}.</p>
              )}
            </>
          )}
          {status === 'recalculating' && (
            <div className="quote-busy"><Spinner /> <span>Repricing for {s.pendingEmployees} employees. Your other answers stay as they are.</span></div>
          )}
          {status === 'stale' && (
            <div className="callout callout-warn" role="alert">
              <Icon.alert />
              <div>
                <p><strong>Your price is out of date.</strong> We couldn’t reprice for {s.pendingEmployees} employees, so the {gbp(q.monthly)} price for {q.employees} employees no longer matches your answers.</p>
                <p>You can’t buy until it’s repriced. Your change is kept.</p>
                <div className="callout-actions">
                  <button className="btn btn-primary btn-sm" onClick={() => void recalc()}>Try repricing again</button>
                  <button className="btn btn-ghost btn-sm" onClick={undoChange}>Undo change ({q.employees} employees, {gbp(q.monthly)})</button>
                </div>
              </div>
            </div>
          )}
        </div>

        <section className="block" aria-labelledby="cov-h">
          <h2 id="cov-h">What you’re covered for</h2>
          <ul className="cover-list">
            <li>
              <span className="cl-icon ok"><Icon.check size={14} /></span>
              <div><p className="cl-title">Public liability <span className="mono">up to £1,000,000</span></p><p>Legal costs and compensation if a customer is hurt at your shop or made ill by something you sold.</p></div>
            </li>
            <li>
              <span className="cl-icon ok"><Icon.check size={14} /></span>
              <div><p className="cl-title">Business equipment <span className="mono">£15,000</span></p><p>Repairs or replaces your ovens, mixers, fridges and tills. You pay the first <strong>£250</strong> of each equipment claim.</p></div>
            </li>
            <li>
              <span className="cl-icon no"><Icon.cross size={14} /></span>
              <div><p className="cl-title">Not covered: stock spoilage</p><p>If a fridge fails, we repair the fridge, but not the food that spoils inside it.</p></div>
            </li>
          </ul>
        </section>

        <section className="block answers-peek" aria-labelledby="ans-h">
          <div className="block-head">
            <h2 id="ans-h">Your answers</h2>
            <button className="btn btn-ghost btn-sm" onClick={onEdit} disabled={status === 'recalculating'}><Icon.pencil /> Change answers</button>
          </div>
          <p className="muted">Change an answer and we’ll reprice straight away. Everything else stays as it is.</p>
          <dl className="peek">
            <div><dt>Employees</dt><dd className="mono">{s.answers.employees}{status === 'stale' && <span className="tag tag-warn">not yet priced</span>}</dd></div>
            <div><dt>Turnover</dt><dd className="mono">£{Number(s.answers.turnover.replace(/[,£\s]/g, '')).toLocaleString('en-GB')}</dd></div>
            <div><dt>Premises</dt><dd>{s.answers.line1}, {s.answers.town}</dd></div>
          </dl>
        </section>

        <p className="fine">Cover would run {longDate(POLICY.start)} to {longDate(POLICY.end)}.</p>
        <footer className="page-foot">
          {status !== 'current'
            ? <p id="buy-blocked" className="foot-note"><Icon.lock /> {status === 'stale' ? 'Available once your price is up to date.' : 'Available once repricing finishes.'}</p>
            : <span />}
          <button className="btn btn-primary" disabled={status !== 'current'} onClick={() => goView('accept')} aria-describedby={status !== 'current' ? 'buy-blocked' : undefined}>
            Review and accept <Icon.arrowRight />
          </button>
        </footer>
      </div>
    </div>
  );
}
