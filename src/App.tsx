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

  const restart = () => { if (homeLocked(getState())) return; resetAll(); history.replaceState({ view: 'questions', step: 0 }, '', '#q0'); setSheet(false); };

  const step = STEPS[s.step];

  return (
    <>
    {landing !== 'show' && <MotionConfig reducedMotion="user">
      <a href="#main" className="skip">Skip to main content</a>
      <main id="main" className={`desk view-${s.view}`}>
        <DeskPanel s={s} onEdit={openEdit} />
        <div className="desk-main">
          {s.resumed && s.view !== 'done' && s.view !== 'home' && (
            <div className="resume" role="status">
              <p><strong>Welcome back.</strong> We kept everything you entered{s.view === 'questions' ? <>, so you’re picking up at <em>{step.label.toLowerCase()}</em></> : ''}.</p>
              <div className="resume-actions">
                <button className="link-btn" onClick={() => setState(d => { d.resumed = false; })}>Got it</button>
                <button className="link-btn" onClick={restart}>Start a new quote</button>
              </div>
            </div>
          )}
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

