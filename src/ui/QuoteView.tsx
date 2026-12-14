import { useEffect, useRef } from 'react';
import type { State } from '../domain/store';
import { goView, recalc, undoChange } from '../domain/actions';
import { gbp, longDate, POLICY } from '../domain/fixtures';
import { FlowPage, Icon, Spinner } from './kit';
import { Ticker } from './Slip';

export function QuoteView({ s, onEdit }: { s: State; onEdit: () => void }) {
  const q = s.quote!;
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h1.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, []);
  const status = s.quoteStatus;
  const prev = s.previous;
  const updated = !!prev && status === 'current';

  const sub = updated
    ? <><strong>{q.monthly >= prev!.monthly ? 'Up' : 'Down'} {gbp(Math.abs(q.monthly - prev!.monthly))} a month</strong> because you now have {q.employees} employees, not {prev!.employees}.<br />Your cover, excess and dates stay exactly the same.</>
    : <>For public liability and business equipment cover, starting {longDate(s.answers.startDate)}.</>;

  return (
    <FlowPage
      h1Ref={h1}
      eyebrow={s.answers.businessName}
      title={updated ? 'Your quote is updated' : 'Your quote is ready'}
      sub={sub}
      className="flow-quote"
      foot={<>
        {status !== 'current'
          ? <p id="buy-blocked" className="foot-note"><Icon.lock /> {status === 'stale' ? 'Available once your price is up to date.' : 'Available once repricing finishes.'}</p>
          : <p className="foot-note">Cover runs {longDate(POLICY.start)} to {longDate(POLICY.end)}</p>}
        <button className="btn btn-primary" disabled={status !== 'current'} onClick={() => goView('accept')} aria-describedby={status !== 'current' ? 'buy-blocked' : undefined}>
          Review and accept <Icon.arrowRight />
        </button>
      </>}
    >
      <div className={`qv-price ${status !== 'current' ? 'is-muted' : ''}`} aria-live="polite">
        {status === 'current' && (
          <>
            <div className="qv-amt">
              <span className="qv-label">Monthly price</span>
              <span className="qv-fig">
                {prev && <s className="qv-was">{gbp(prev.monthly)}</s>}
                <span className="qv-now"><Ticker value={q.monthly} from={prev?.monthly} /></span>
                <span className="qv-per">a month</span>
              </span>
            </div>
            <dl className="qv-facts">
              <div><dt>For the year</dt><dd>{gbp(q.monthly * POLICY.instalments)}</dd></div>
              <div><dt>Payments</dt><dd>{POLICY.instalments} monthly</dd></div>
              <div><dt>Fees</dt><dd>None</dd></div>
            </dl>
          </>
        )}
        {status === 'recalculating' && (
          <div className="quote-busy"><Spinner /> <span>Repricing for {s.pendingEmployees} employees. Your other answers stay as they are.</span></div>
        )}
        {status === 'stale' && (
          <div className="qv-stale" role="alert">
            <p><Icon.alert size={16} /> <span><strong>Your price is out of date.</strong> We couldn’t reprice for {s.pendingEmployees} employees, so the {gbp(q.monthly)} price for {q.employees} employees no longer matches your answers. You can’t buy until it’s repriced. Your change is kept.</span></p>
            <div className="callout-actions">
              <button className="btn btn-primary btn-sm" onClick={() => void recalc()}>Try repricing again</button>
              <button className="btn btn-ghost btn-sm" onClick={undoChange}>Undo change ({q.employees} employees, {gbp(q.monthly)})</button>
            </div>
          </div>
        )}
      </div>

      <div className="qv-grid">
        <section aria-labelledby="cov-h">
          <h2 id="cov-h" className="flow-h2">What you’re covered for</h2>
          <ul className="qv-cover">
            <li>
              <span className="cl-icon ok" aria-hidden="true"><Icon.check size={12} /></span>
              <div><p className="cl-title">Public liability <span>up to £1,000,000</span></p><p>Legal costs and compensation if a customer is hurt at your shop or made ill by something you sold.</p></div>
            </li>
            <li>
              <span className="cl-icon ok" aria-hidden="true"><Icon.check size={12} /></span>
              <div><p className="cl-title">Business equipment <span>£15,000</span></p><p>Repairs or replaces your ovens, mixers, fridges and tills. You pay the first £250 of each claim.</p></div>
            </li>
            <li>
              <span className="cl-icon no" aria-hidden="true"><Icon.cross size={12} /></span>
              <div><p className="cl-title">Not covered: stock spoilage</p><p>If a fridge fails, we repair the fridge, but not the food that spoils inside it.</p></div>
            </li>
          </ul>
        </section>

        <section aria-labelledby="ans-h">
          <div className="flow-h2-row">
            <h2 id="ans-h" className="flow-h2">Your answers</h2>
            <button type="button" className="link-btn qv-change" onClick={onEdit} disabled={status === 'recalculating'}><Icon.pencil /> Change answers</button>
          </div>
          <dl className="flow-terms">
            <div><dt>Employees</dt><dd>{s.answers.employees}{status === 'stale' && <span className="stale-flag"><Icon.alertCircle size={13} /> Not yet priced</span>}</dd></div>
            <div><dt>Turnover</dt><dd>£{Number(s.answers.turnover.replace(/[,£\s]/g, '')).toLocaleString('en-GB')}</dd></div>
            <div><dt>Premises</dt><dd>{s.answers.line1}, {s.answers.town}</dd></div>
          </dl>
          <p className="flow-small">Change an answer and we’ll reprice straight away. Everything else stays as it is.</p>
        </section>
      </div>
    </FlowPage>
  );
}
