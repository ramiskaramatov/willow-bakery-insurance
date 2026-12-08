import { useEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { generateQuote, cancelGeneration } from '../domain/actions';
import { Icon, Spinner } from './kit';

const STAGES = ['Checking your answers', 'Pricing public liability', 'Pricing business equipment', 'Preparing your quote'];

export function Generating({ s }: { s: State }) {
  const failed = s.generation.status === 'failed';
  const [stage, setStage] = useState(0);
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (failed) return;
    setStage(0);
    const timers = STAGES.map((_, i) => setTimeout(() => setStage(i + 1), 600 * (i + 1)));
    return () => timers.forEach(clearTimeout);
  }, [failed, s.generation.requestKey]);
  useEffect(() => { h1.current?.focus(); }, [failed]);

  if (failed) {
    return (
      <div className="stage">
        <div className="question">
          <h1 ref={h1} tabIndex={-1}>We couldn’t finish your quote</h1>
          <div className="callout callout-warn" role="alert">
            <Icon.alert />
            <div>
              <p><strong>Something went wrong on our side.</strong> Your answers are saved. Trying again won’t create a second quote.</p>
            </div>
          </div>
          <div className="actions">
            <button className="btn btn-primary" onClick={() => void generateQuote()}>Try again <Icon.arrowRight /></button>
            <button className="btn btn-ghost" onClick={cancelGeneration}>Back to my answers</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stage">
      <div className="question">
        <h1 ref={h1} tabIndex={-1}>Pricing cover for {s.answers.businessName || 'your business'}</h1>
        <p className="quote-busy" aria-live="polite"><Spinner /> <span>{STAGES[Math.min(stage, STAGES.length - 1)]}…</span></p>
        <p className="muted small">This takes a few seconds. Please keep this page open.</p>
      </div>
    </div>
  );
}
