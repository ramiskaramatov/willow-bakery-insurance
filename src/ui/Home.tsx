import { useEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { continueQuote } from '../domain/actions';
import { STEPS, firstIncomplete } from '../domain/steps';
import { gbp } from '../domain/fixtures';
import { Icon } from './kit';

/** The start screen the Soteria logo leads to. Nothing saved is lost here. */
export function Home({ s, onRestart }: { s: State; onRestart: () => void }) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const [confirm, setConfirm] = useState(false);
  const name = s.answers.businessName.trim();
  useEffect(() => { h1.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, []);
  // The button row ends where the title's text ends, whatever the business name.
  const titleText = useRef<HTMLSpanElement>(null);
  const ledeRef = useRef<HTMLParagraphElement>(null);
  const [rowWidth, setRowWidth] = useState<number | undefined>();
  useEffect(() => {
    // The row ends at the rightmost letter of the title or the intro, whichever reaches further.
    const measure = () => {
      const t = titleText.current, l = ledeRef.current;
      if (!t || window.innerWidth <= 600) { setRowWidth(undefined); return; }
      const left = t.getBoundingClientRect().left;
      let right = t.getBoundingClientRect().right;
      if (l) { const r = document.createRange(); r.selectNodeContents(l); for (const box of Array.from(r.getClientRects())) right = Math.max(right, box.right); }
      setRowWidth(Math.ceil(right - left));
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [name]);

  const where = s.returnTo?.view ?? 'questions';
  const status = s.policy
    ? <>Your policy <strong className="mono">{s.policy.reference}</strong> is active.</>
    : s.quote
      ? <>Your quote of <strong>{gbp(s.quote.monthly)} a month</strong> is saved{s.quoteStatus !== 'current' ? ', but the price needs updating' : ''}.{where === 'checkout' ? ' You were at payment.' : s.accepted ? ' You’ve accepted it, so payment is the next step.' : ''}</>
      : <>Your answers are saved. You’re on <em>{STEPS[Math.min(s.returnTo?.step ?? s.step, firstIncomplete(s.answers))].label.toLowerCase()}</em>.</>;

  return (
    <div className="stage">
      <div className="question">
        <h1 ref={h1} tabIndex={-1} className="home-title"><span ref={titleText}>{name ? `Insurance cover for ${name}` : 'Insurance cover for your business'}</span></h1>
        <p ref={ledeRef} className="lede">You’ve built something worth keeping. We protect it with clear cover and a fair price, so you can get on with running {name || 'your business'}.</p>

        <p className="home-status" role="status"><span className="home-saved-icon" aria-hidden="true"><Icon.check size={12} /></span><span>{status}</span></p>

        {!confirm ? (
          <div className="home-actions home-main-actions" style={{ maxWidth: rowWidth }}>
            <button type="button" className="link-btn home-new" onClick={() => setConfirm(true)}>Start a new quote</button>
            <button className="btn btn-primary btn-next is-ready" onClick={continueQuote}>
              {s.policy ? 'View your policy' : 'Continue your quote'} <Icon.arrowRight />
            </button>
          </div>
        ) : (
          <div className="home-confirm" role="alert" style={{ maxWidth: rowWidth }}>
            <p className="home-confirm-q">Start again?</p>
            <p className="home-confirm-note">This clears {s.policy ? 'the policy and answers' : 'your answers and quote'} saved in this browser.</p>
            <div className="home-actions home-main-actions">
              <button type="button" className="link-btn home-new" onClick={onRestart}>Yes, start again</button>
              <button className="btn btn-primary btn-next is-ready" onClick={() => setConfirm(false)}>Keep my {s.policy ? 'policy' : 'quote'} <Icon.arrowRight /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
