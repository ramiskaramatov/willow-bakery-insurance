import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { State } from '../domain/store';
import { slipSections, STEPS, type Line } from '../domain/steps';
import { POLICY, gbp, longDate, policyEnd } from '../domain/fixtures';
import { Icon } from './kit';
import { Logo } from './Logo';
import seal from '../assets/brand/bust-192.jpg';

export function Ticker({ value, from: start0 }: { value: number; from?: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : start0 ?? value);
  const from = useRef(start0 ?? value);
  useEffect(() => {
    if (reduce || from.current === value) { setShown(value); from.current = value; return; }
    const start = performance.now(), a = from.current, b = value, dur = 900;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(a + (b - a) * e));
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = b;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduce]);
  // Screen readers get only the final price, not every animation frame.
  return <><span aria-hidden="true">{gbp(shown)}</span><span className="sr-only">{gbp(value)}</span></>;
}

export function Slip({ s, onLine, id }: { s: State; onLine?: (l: Line) => void; id?: string }) {
  const reduce = useReducedMotion();
  const sections = slipSections(s.answers);
  const all = sections.flatMap(x => x.lines);
  const filled = all.filter(l => l.value).length;
  const currentStep = s.view === 'questions' ? STEPS[s.step].id : null;
  const isPolicy = !!s.policy;
  const q = s.quote;
  const live = !q && !isPolicy;

  // Show a VOID stamp briefly when an acceptance is cleared by an edit.
  const [voided, setVoided] = useState(false);
  const prevAccepted = useRef(s.accepted);
  const voidTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    // The timer lives in a ref, so a reprice landing mid-stamp can't cancel it and leave VOID stuck.
    if (prevAccepted.current && !s.accepted && s.quote) {
      setVoided(true);
      clearTimeout(voidTimer.current);
      voidTimer.current = setTimeout(() => setVoided(false), 2600);
    }
    if (s.accepted || s.policy) { clearTimeout(voidTimer.current); setVoided(false); }
    prevAccepted.current = s.accepted;
  }, [s.accepted, s.quote, s.policy]);
  useEffect(() => () => clearTimeout(voidTimer.current), []);

  const lineInteractive = (l: Line) => {
    if (!onLine) return false;
    if (s.view === 'questions') return !!l.value && STEPS.findIndex(x => x.id === l.step) <= s.maxStep && l.step !== currentStep;
    if (s.view === 'quote' || s.view === 'accept') return l.key === 'employees' && s.quoteStatus !== 'recalculating';
    return false;
  };

  return (
    <article className={`slip ${isPolicy ? 'is-policy' : ''}`} aria-labelledby={`${id ?? 'slip'}-title`}>
      <div className={`slip-paper ${isPolicy || (s.accepted && s.quoteStatus === 'current') || voided ? 'has-stamp' : ''}`}>
        {live ? (
          // While answers are still coming in, the slip is just the mark and the lines: no reference, status or dates yet.
          <header className="slip-head is-live">
            <Logo className="slip-logo" motto={false} />
            <h2 id={`${id ?? 'slip'}-title`} className="sr-only">Your quote slip</h2>
          </header>
        ) : <>
        <header className="slip-head">
          <Logo className="slip-logo" />
          <div className="slip-kind">
            <h2 id={`${id ?? 'slip'}-title`}>{isPolicy ? 'Policy schedule' : 'Quote'}</h2>
            <p className="mono">{longDate('2026-12-07')}</p>
          </div>
        </header>
        <dl className="slip-meta mono">
          <div><dt>Ref</dt><dd>{isPolicy ? POLICY.reference : 'Issued when you buy'}</dd></div>
          <div><dt>Status</dt><dd>{isPolicy ? 'Active' : q ? (s.quoteStatus === 'stale' ? 'Price out of date' : s.quoteStatus === 'recalculating' ? 'Repricing' : s.accepted ? 'Accepted' : 'Quoted') : `${filled} of ${all.length} filled`}</dd></div>
          <div className="slip-dates"><dt>Start</dt><dd>{s.answers.startDate ? longDate(s.answers.startDate) : 'Not chosen yet'}</dd></div>
          <div className="slip-dates"><dt>Expiry</dt><dd>{s.answers.startDate ? longDate(policyEnd(s.answers.startDate)) : '12 months after start'}</dd></div>
        </dl>
        </>}

        {sections.map(sec => (
          <section key={sec.title} className="slip-section" aria-label={sec.title}>
            <h3 className="slip-section-title">{sec.title}</h3>
            <ul>
              {sec.lines.map(l => {
                const active = currentStep === l.step;
                const interactive = lineInteractive(l);
                const changed = !isPolicy && l.key === 'employees' && s.previous && q && String(s.previous.employees) !== s.answers.employees;
                const content = (
                  <>
                    <span className="slip-label">{l.label}</span>
                    <span className="slip-leader" aria-hidden="true" />
                    <span className="slip-value">
                      {l.value ? (
                        <motion.span
                          key={l.value}
                          initial={reduce ? false : { clipPath: 'inset(0 100% 0 0)' }}
                          animate={{ clipPath: 'inset(0 0% 0 0)' }}
                          transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
                          className={changed ? 'is-changed' : undefined}
                        >
                          {changed && <><s className="slip-was">{s.previous!.employees}</s><span className="slip-arrow" aria-hidden="true">→</span></>}
                          {l.value}
                        </motion.span>
                      ) : (
                        <span className="slip-empty"><span className="sr-only">Not answered yet</span></span>
                      )}
                    </span>
                    {interactive && <span className="slip-edit" aria-hidden="true"><Icon.pencil /></span>}
                  </>
                );
                return (
                  <li key={l.key} className={`slip-line ${active ? 'is-active' : ''} ${l.value ? 'is-filled' : ''}`}>
                    {interactive ? (
                      <button type="button" className="slip-line-btn" onClick={() => onLine!(l)} aria-label={`Change ${sec.title.toLowerCase()} ${l.label.toLowerCase()}: ${l.value}`}>
                        {content}
                      </button>
                    ) : <div className="slip-line-row">{content}</div>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <div className="slip-total" aria-live="polite">
          <PriceBlock s={s} />
        </div>

        {isPolicy && (
          <dl className="slip-meta mono slip-policy-meta">
            <div><dt>Cover</dt><dd>{longDate(POLICY.start)} to {longDate(POLICY.end)}</dd></div>
            <div><dt>Paid today</dt><dd>{gbp(s.quote!.monthly)} · receipt {s.policy!.receipt}</dd></div>
          </dl>
        )}

        <AnimatePresence>
          {(isPolicy || (s.accepted && s.quoteStatus === 'current') || voided) && (
            <motion.div
              key={isPolicy ? 'paid' : voided ? 'void' : 'acc'}
              className={`stamp ${isPolicy ? 'stamp-paid' : voided ? 'stamp-void' : 'stamp-accepted'}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.12 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 520, damping: 34 }}
              aria-hidden="true"
            >
              <span className="stamp-text">
                {isPolicy ? <>Paid<small>Policy active</small></> : voided ? <>Void<small>Answers changed</small></> : <>Accepted<small>{gbp(q!.monthly)} a month</small></>}
              </span>
              {voided && !isPolicy ? <span className="seal seal-void" /> : <img className="seal" src={seal} width={84} height={84} alt="" />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="slip-tear" aria-hidden="true" />
    </article>
  );
}

function PriceBlock({ s }: { s: State }) {
  const q = s.quote;
  if (s.view === 'generating' && s.generation.status === 'failed') {
    return (
      <div className="price is-empty">
        <span className="price-label">Monthly price</span>
        <span className="price-placeholder mono">£ ––</span>
        <span className="price-note">Not priced yet. Your answers are kept for the retry.</span>
      </div>
    );
  }
  if (s.view === 'generating') {
    return (
      <div className="price is-pending">
        <span className="price-label">Monthly price</span>
        <span className="price-calc mono">Calculating<span className="dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></span>
      </div>
    );
  }
  if (!q) {
    return (
      <div className="price is-empty">
        <span className="price-label">Monthly price</span>
        <span className="price-placeholder mono">£ ––</span>
        <span className="price-note">Prints here when you finish the questions.</span>
      </div>
    );
  }
  if (s.quoteStatus === 'recalculating') {
    return (
      <div className="price is-pending">
        <span className="price-label">Monthly price</span>
        <span className="price-amount is-dim mono">{gbp(q.monthly)}</span>
        <span className="price-note"><span className="mini-spin" aria-hidden="true" /> Repricing for {s.pendingEmployees} employees…</span>
      </div>
    );
  }
  if (s.quoteStatus === 'stale') {
    return (
      <div className="price is-stale">
        <span className="price-label">Monthly price</span>
        <span className="price-amount mono"><s>{gbp(q.monthly)}</s></span>
        <span className="tag tag-warn"><Icon.alert size={14} /> Out of date</span>
        <span className="price-note">This was for {q.employees} employees. We couldn’t price {s.pendingEmployees} yet.</span>
      </div>
    );
  }
  const prev = s.policy ? null : s.previous;
  return (
    <div className="price">
      <span className="price-label">{s.policy ? 'You pay' : 'Monthly price'}</span>
      <span className="price-row">
        {prev && <s className="price-prev mono" aria-label={`was ${gbp(prev.monthly)}`}>{gbp(prev.monthly)}</s>}
        <span className="price-amount mono"><Ticker value={q.monthly} /></span>
        <span className="price-per">a month</span>
      </span>
      {prev && (
        <span className="price-delta mono">{q.monthly >= prev.monthly ? '+' : '−'}{gbp(Math.abs(q.monthly - prev.monthly))} for {q.employees} employees (was {prev.employees})</span>
      )}
      <span className="price-note">12 payments · {gbp(q.monthly * POLICY.instalments)} a year · no fees</span>
    </div>
  );
}
