import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useStore, setState, resetAll, getState, getSavedAt } from './domain/store';
import { initHistory, goStep, goHome, homeLocked, repairView } from './domain/actions';
import { STEPS, firstIncomplete, slipSections, type Line } from './domain/steps';
import { gbp } from './domain/fixtures';
import { Logo } from './ui/Logo';
import { Slip } from './ui/Slip';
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
  const [slipOpen, setSlipOpen] = useState(false);
  const slipDialog = useRef<HTMLDialogElement>(null);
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

  useEffect(() => {
    // Warnings ask the user to act, so they stay until dismissed.
    if (!s.notice || s.notice.tone === 'warn') return;
    const t = setTimeout(() => setState(d => { d.notice = null; }), 5000);
    return () => clearTimeout(t);
  }, [s.notice]);

  useEffect(() => {
    const d = slipDialog.current;
    if (!d) return;
    if (slipOpen && !d.open) d.showModal();
    if (!slipOpen && d.open) d.close();
  }, [slipOpen]);

  const openEdit = () => { setSlipOpen(false); setSheet(true); };

  const onLine = (l: Line) => {
    setSlipOpen(false);
    if (s.view === 'questions') {
      const i = STEPS.findIndex(x => x.id === l.step);
      goStep(i, { fromCheck: s.maxStep >= STEPS.length - 1 });
      requestAnimationFrame(() => setTimeout(() => {
        // Text fields are #f-key; radio groups and the cover cards are fieldsets.
        const fs = l.key.startsWith('cover') || l.key === 'excess' || l.key === 'exclusion' ? 'cover' : l.key;
        (document.getElementById(`f-${l.key}`) ?? document.querySelector<HTMLElement>(`#fs-${fs} input:checked, #fs-${fs} input`))?.focus();
      }, 260));
    } else openEdit();
  };

  const restart = () => { if (homeLocked(getState())) return; resetAll(); history.replaceState({ view: 'questions', step: 0 }, '', '#q0'); setSheet(false); };

  const locked = homeLocked(s);
  const step = STEPS[s.step];
  const filled = slipSections(s.answers).flatMap(x => x.lines).filter(l => l.value).length;
  const priceLabel = s.quote ? (s.quoteStatus === 'current' ? `${gbp(s.quote.monthly)}/mo` : s.quoteStatus === 'stale' ? 'Out of date' : 'Repricing…') : '£ ––';

  return (
    <>
    {landing !== 'show' && <MotionConfig reducedMotion="user">
      <a href="#main" className="skip">Skip to main content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <button type="button" className="topbar-home" onClick={goHome} aria-disabled={locked || undefined} aria-label={locked ? 'Soteria home (available when this finishes)' : 'Soteria home'} title={locked ? 'Available when this finishes' : undefined}>
            <Logo className="topbar-logo" />
          </button>
          <span className="topbar-sep" aria-hidden="true" />
          <span className="topbar-title">Business insurance</span>
          <SaveStatus />
        </div>
      </header>

      {s.resumed && s.view !== 'done' && s.view !== 'home' && (
        <div className="resume" role="status">
          <div className="resume-inner">
            <p><strong>Welcome back.</strong> We kept everything you entered{s.view === 'questions' ? <>, so you’re picking up at <em>{step.label.toLowerCase()}</em></> : ''}.</p>
            <div className="resume-actions">
              <button className="link-btn" onClick={() => setState(d => { d.resumed = false; })}>Got it</button>
              <button className="link-btn" onClick={restart}>Start a new quote</button>
            </div>
          </div>
        </div>
      )}

      <main id="main" className={`layout view-${s.view}`}>
        <div className="layout-stage">
          {s.view === 'home' && <Home s={s} onRestart={restart} />}
          {s.view === 'questions' && <Questions s={s} />}
          {s.view === 'generating' && <Generating s={s} />}
          {s.view === 'quote' && s.quote && <QuoteView s={s} onEdit={openEdit} />}
          {s.view === 'accept' && s.quote && <AcceptView s={s} onEdit={openEdit} />}
          {s.view === 'checkout' && s.quote && <Checkout s={s} />}
          {s.view === 'done' && s.policy && <Done s={s} onRestart={restart} />}
        </div>
        <aside className="layout-slip" aria-label="Your policy slip">
          <div className="slip-sticky">
            <Slip s={s} onLine={onLine} id="slip-desktop" />
            <p className="slip-caption">{s.view === 'questions' ? 'Your answers print here as you go. Tap a line to change it.' : s.view === 'quote' || s.view === 'accept' ? 'Tap the employees line to correct it.' : s.view === 'done' ? 'Your policy schedule.' : ' '}</p>
          </div>
        </aside>
      </main>

      <button className="slip-bar" onClick={() => setSlipOpen(true)} aria-haspopup="dialog">
        <span key={filled} className="slip-bar-paper is-printing" aria-hidden="true" />
        <span className="slip-bar-text"><strong>{s.policy ? 'Policy schedule' : 'Your slip'}</strong><span>{s.quote ? 'Tap to see your cover and answers' : `${filled} of 15 lines printed`}</span></span>
        <span className="slip-bar-price mono">{priceLabel}</span>
      </button>
      <dialog ref={slipDialog} className="slip-dialog" aria-label="Your policy slip" onClose={() => setSlipOpen(false)}>
        <button className="icon-btn slip-dialog-close" onClick={() => setSlipOpen(false)} aria-label="Close slip"><Icon.cross /></button>
        {slipOpen && <Slip s={s} onLine={onLine} id="slip-mobile" />}
      </dialog>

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


/** "Saved in this browser" shows for a moment after each save, then folds down to its check.
 *  The words stay in the DOM for screen readers, and come back on hover. */
function SaveStatus() {
  useStore(); // re-render on every save so a new savedAt is seen
  const savedAt = getSavedAt();
  const [hiddenFor, setHiddenFor] = useState(-1); // the save whose words have already folded away
  const shown = hiddenFor !== savedAt;
  useEffect(() => {
    const t = window.setTimeout(() => setHiddenFor(savedAt), 2500);
    return () => window.clearTimeout(t);
  }, [savedAt]);
  return (
    <span className="topbar-save" data-shown={shown || undefined}>
      <span className="topbar-save-text">Saved in this browser</span>
      <Icon.check size={18} />
    </span>
  );
}
