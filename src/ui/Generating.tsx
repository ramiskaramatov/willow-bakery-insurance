import { useEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { generateQuote, cancelGeneration } from '../domain/actions';
import { FlowPage, Icon } from './kit';

/** Each check gets its own line, ticked off in turn, so the whole run is visible while the quote is made. */
const STAGES = [
  { t: 'Checking your answers', d: 'Your business, cover and details' },
  { t: 'Pricing public liability', d: 'Up to £1,000,000' },
  { t: 'Pricing business equipment', d: '£15,000 of cover, £250 excess' },
  { t: 'Preparing your quote', d: 'Saving your answers and price' },
];
/** The whole run lasts about as long as the quote takes (3.2 seconds). */
const STEP_MS = 750;

export function Generating({ s }: { s: State }) {
  const failed = s.generation.status === 'failed';
  const [stage, setStage] = useState(0);
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (failed) return;
    setStage(0);
    const timers = STAGES.map((_, i) => setTimeout(() => setStage(i + 1), STEP_MS * (i + 1)));
    return () => timers.forEach(clearTimeout);
  }, [failed, s.generation.requestKey]);
  useEffect(() => { h1.current?.focus({ preventScroll: true }); }, [failed]);

  if (failed) {
    return (
      <FlowPage h1Ref={h1} eyebrow={s.answers.businessName} title="We couldn’t finish your quote"
        sub="Something went wrong on our side. Your answers are saved, and trying again won’t create a second quote."
        foot={<>
          <button type="button" className="link-btn foot-back" onClick={cancelGeneration}><Icon.chevronLeft /> Back to my answers</button>
          <button className="btn btn-primary" onClick={() => void generateQuote()}>Try again <Icon.arrowRight /></button>
        </>}>
        <p className="note-line is-warn" role="alert"><Icon.alert size={16} /> <span><strong>Your quote wasn’t created.</strong> Nothing was charged.</span></p>
      </FlowPage>
    );
  }

  const done = Math.min(stage, STAGES.length);
  return (
    <FlowPage h1Ref={h1} eyebrow={s.answers.businessName} title="Preparing your quote" sub="This takes a few seconds. Please keep this page open.">
      <div className="gen">
        <div className="gen-bar" aria-hidden="true"><span style={{ animationDuration: `${STEP_MS * STAGES.length}ms` }} /></div>
        <ol className="gen-list" aria-live="polite">
          {STAGES.map((x, i) => {
            const st = i < done ? 'is-done' : i === done ? 'is-now' : '';
            return (
              <li key={x.t} className={st}>
                <span className="gen-mark" aria-hidden="true">{i < done ? <Icon.check size={12} /> : i === done ? <span className="gen-spin" /> : null}</span>
                <span className="gen-text"><span className="gen-t">{x.t}</span><span className="gen-d">{x.d}</span></span>
                <span className="sr-only">{i < done ? ', done' : i === done ? ', in progress' : ', waiting'}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </FlowPage>
  );
}
