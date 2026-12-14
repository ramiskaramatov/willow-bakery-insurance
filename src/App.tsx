import { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useStore, setState, resetAll, getState } from './domain/store';
import { initHistory, homeLocked, repairView } from './domain/actions';
import { STEPS, firstIncomplete, slipSections } from './domain/steps';
import { DeskPanel } from './ui/DeskPanel';
import { Questions } from './ui/Questions';
import { Generating } from './ui/Generating';
import { QuoteView } from './ui/QuoteView';
import { AcceptView } from './ui/AcceptView';
import { Checkout } from './ui/Checkout';
import { Done } from './ui/Done';
import { Home } from './ui/Home';
import { Hero } from './ui/Hero';
import { EditSheet } from './ui/EditSheet';
import { DemoPanel } from './ui/DemoPanel';
import { Icon } from './ui/kit';

export default function App() {
  const s = useStore();
  const [sheet, setSheet] = useState(false);
  // A fresh visit opens on the landing film; the questions start only from Get a quote.
  // Anyone with answers already saved goes straight back to their quote.
  // 'leaving' keeps the breaking glass over the first question while the pieces fly away.
  const [landing, setLanding] = useState<'show' | 'leaving' | false>(() => {
    const st = getState();
    return st.view === 'questions' && slipSections(st.answers).flatMap(x => x.lines).every(l => !l.value) ? 'show' : false;
  });

  useEffect(() => {
    // Leave and resume: return to the next unfinished question.
    const st = getState();
    if (st.resumed && st.view === 'questions' && !st.returnToCheck) {
      const target = Math.min(firstIncomplete(st.answers), Math.max(st.maxStep, 0));
      setState(d => { d.step = target; });
    }
    initHistory();
  }, []);

  useEffect(() => { repairView(); }, [s.view, s.quote, s.policy]);

  // "Not now" on the first question, before anything is typed, goes back to the landing mosaic.
  useEffect(() => {
    const show = () => { window.scrollTo({ top: 0 }); setLanding('show'); };
    window.addEventListener('soteria:landing', show);
    return () => window.removeEventListener('soteria:landing', show);
  }, []);

  useEffect(() => {
    // Warnings ask the user to act, so they stay until dismissed.
    if (!s.notice || s.notice.tone === 'warn') return;
    const t = setTimeout(() => setState(d => { d.notice = null; }), 5000);
    return () => clearTimeout(t);
  }, [s.notice]);

  const openEdit = () => setSheet(true);

  // Starting again goes back to the mosaic homepage, with a fresh quote waiting behind it.
  const restart = () => { if (homeLocked(getState())) return; resetAll(); history.replaceState({ view: 'questions', step: 0 }, '', '#q0'); setSheet(false); window.scrollTo({ top: 0 }); setLanding('show'); };

  const step = STEPS[s.step];

  return (
    <>
    {landing !== 'show' && <MotionConfig reducedMotion="user">
      <a href="#main" className="skip">Skip to main content</a>
      <main id="main" className={`desk view-${s.view}${s.view !== 'home' ? ' is-flow' : ''}`}>
        <DeskPanel s={s} onEdit={openEdit} />
        <div className="desk-main">
          <div className="desk-content">
            {s.view === 'home' && <Home s={s} onRestart={restart} />}
            {s.view === 'questions' && <Questions s={s} />}
            {s.view === 'generating' && <Generating s={s} />}
            {s.view === 'quote' && s.quote && <QuoteView s={s} onEdit={openEdit} />}
            {s.view === 'accept' && s.quote && <AcceptView s={s} onEdit={openEdit} />}
            {s.view === 'checkout' && s.quote && <Checkout s={s} />}
            {s.view === 'done' && s.policy && <Done s={s} onRestart={restart} />}
          </div>
        </div>
      </main>

      <AnimatePresence>
        {s.resumed && s.view !== 'done' && s.view !== 'home' && <ResumeNote key="resume" onRestart={restart} />}
      </AnimatePresence>

      <EditSheet s={s} open={sheet} onClose={() => setSheet(false)} />

      <div className="toasts" aria-live="polite">
        <AnimatePresence>
          {s.notice && (
            <motion.div key={s.notice.id} className={`toast toast-${s.notice.tone}`} initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.28, ease: [0.2, 0.7, 0.2, 1] } }} exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}>
              {s.notice.tone === 'warn' ? <Icon.alert /> : <Icon.check />}
              <span>{s.notice.text}</span>
              <button className="icon-btn" aria-label="Dismiss" onClick={() => setState(d => { d.notice = null; })}><Icon.cross size={14} /></button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <DemoPanel s={s} onReset={restart} />
    </MotionConfig>}
    {landing && <Hero onStart={() => setLanding('leaving')} onDone={() => setLanding(false)} />}
    </>
  );
}


/** "Welcome back" floats in the free corner beside Demo, so the header and the form never move. It leaves on its own after a few seconds. */
function ResumeNote({ onRestart }: { onRestart: () => void }) {
  const [right, setRight] = useState<number>();
  const [hold, setHold] = useState(false);
  useEffect(() => {
    // Line its right edge up with the form's right edge.
    const place = () => { const c = document.querySelector('.desk-content'); if (c && window.innerWidth > 960) setRight(Math.round(window.innerWidth - c.getBoundingClientRect().right)); else setRight(undefined); };
    place(); window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, []);
  useEffect(() => {
    if (hold) return;
    const t = setTimeout(() => setState(d => { d.resumed = false; }), 8000);
    return () => clearTimeout(t);
  }, [hold]);
  return (
    <motion.div className="resume-note" role="status" style={{ right }}
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}
      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] } }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
      <span className="resume-dot" aria-hidden="true" />
      <span>Welcome back. Your answers are saved.</span>
      <button type="button" className="resume-link" onClick={onRestart}>Start again</button>
      <button type="button" className="resume-x" aria-label="Dismiss" onClick={() => setState(d => { d.resumed = false; })}><Icon.cross size={12} /></button>
    </motion.div>
  );
}
