import { useEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { generateQuote, cancelGeneration } from '../domain/actions';
import { Icon, Spinner } from './kit';

const STAGES = ['Reading your answers', 'Checking your premises and trade', 'Pricing public liability', 'Pricing business equipment', 'Printing your quote'];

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
          <p className="eyebrow">Quote</p>
          <h1 ref={h1} tabIndex={-1}>We couldn’t finish your quote</h1>
          <div className="callout callout-warn" role="alert">
            <Icon.alert />
            <div>
              <p><strong>Something went wrong on our side while pricing.</strong></p>
              <p>All your answers are saved and nothing was sent twice. Trying again won’t create a second quote.</p>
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
        <p className="eyebrow">Quote</p>
        <h1 ref={h1} tabIndex={-1}>Pricing cover for {s.answers.businessName || 'your business'}</h1>
        <p className="lede">This usually takes a few seconds. Please keep this page open.</p>
        <ol className="gen-list" aria-live="polite">
          {STAGES.map((label, i) => {
            const state = i < stage ? 'done' : i === stage ? 'now' : 'todo';
            return (
              <li key={label} className={`gen-item is-${state}`}>
                <span className="gen-icon">{state === 'done' ? <Icon.check size={14} /> : state === 'now' ? <Spinner /> : null}</span>
                <span>{label}</span>
                <span className="sr-only">{state === 'done' ? ' done' : state === 'now' ? ' in progress' : ''}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
