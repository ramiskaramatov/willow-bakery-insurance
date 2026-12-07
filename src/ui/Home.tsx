import { useEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { continueQuote } from '../domain/actions';
import { STEPS, firstIncomplete } from '../domain/steps';
import { gbp } from '../domain/fixtures';
import { Icon } from './kit';

/** The start screen the Corgi logo leads to. Nothing saved is lost here. */
export function Home({ s, onRestart }: { s: State; onRestart: () => void }) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { h1.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, []);

  const name = s.answers.businessName.trim();
  const where = s.returnTo?.view ?? 'questions';
  const status = s.policy
    ? <>Your policy <strong className="mono">{s.policy.reference}</strong> is active.</>
    : s.quote
      ? <>Your quote of <strong>{gbp(s.quote.monthly)} a month</strong> is saved{s.quoteStatus !== 'current' ? ', but the price needs updating' : ''}.{where === 'checkout' ? ' You were at payment.' : s.accepted ? ' You’ve accepted it, so payment is the next step.' : ''}</>
      : <>Your answers are saved. You’re on <em>{STEPS[Math.min(s.returnTo?.step ?? s.step, firstIncomplete(s.answers))].label.toLowerCase()}</em>.</>;

  return (
    <div className="stage">
      <div className="question">
        <p className="eyebrow">Business insurance</p>
        <h1 ref={h1} tabIndex={-1}>{name ? `Cover for ${name}` : 'Insurance for your food business'}</h1>
        <p className="lede">Public liability and business equipment cover for bakeries, cafés and food shops, priced in a few minutes.</p>

        <div className="home-saved" role="status">
          <span className="home-saved-icon" aria-hidden="true"><Icon.check size={14} /></span>
          <div>
            <p>{status}</p>
            <p className="muted small">Saved in this browser. Nothing has been lost.</p>
          </div>
        </div>

        <div className="actions">
          <button className="btn btn-primary" onClick={continueQuote}>
            {s.policy ? 'View your policy' : 'Continue your quote'} <Icon.arrowRight />
          </button>
          {!confirm && <button className="btn btn-ghost" onClick={() => setConfirm(true)}>Start a new quote</button>}
        </div>

        {confirm && (
          <div className="callout callout-warn" role="alert">
            <Icon.alert />
            <div>
              <p><strong>Start again from scratch?</strong> This clears {s.policy ? 'the policy and answers' : 'your answers and quote'} saved in this browser.</p>
              <div className="callout-actions">
                <button className="btn btn-sm btn-danger" onClick={onRestart}>Yes, start a new quote</button>
                <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(false)}>Keep my {s.policy ? 'policy' : 'quote'}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
