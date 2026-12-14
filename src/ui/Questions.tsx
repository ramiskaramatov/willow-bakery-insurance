import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { setState, exampleAnswers, type Answers, type State } from '../domain/store';
import { STEPS, TRADES, PREMISES, validate, slipSections, type Errors } from '../domain/steps';
import { next, back, goStep, generateQuote } from '../domain/actions';
import { Field, Choices, ErrorSummary, Icon } from './kit';

const LABELS: Record<string, string> = {
  trade: 'Type of business', sells: 'What you sell', businessName: 'Business name', premises: 'Premises',
  equipmentOnSite: 'Equipment location', line1: 'Address line 1', town: 'Town or city', postcode: 'Postcode',
  contactName: 'Full name', email: 'Email', cover: 'Cover', equipmentAmount: 'Equipment cover amount',
  tradingSince: 'Trading since', turnover: 'Yearly turnover', employees: 'Employees', claims: 'Previous claims', startDate: 'Start date',
};

const TITLES: Record<string, { h: string; lede: string }> = {
  activity: { h: 'What does your business do?', lede: 'This helps us suggest the right cover. You can change it later.' },
  business: { h: 'Tell us about the business', lede: 'Where you trade from affects what we need to cover.' },
  contact: { h: 'Who should we send the policy to?', lede: 'We’ll only use this for your quote and policy documents.' },
  cover: { h: 'Choose your cover', lede: 'Most food shops start with these two.' },
  details: { h: 'A few more details', lede: 'We use these to work out your price.' },
  check: { h: 'Check your answers', lede: 'Change anything that’s wrong before we price your cover.' },
};

/** One or two plain sentences beside each question: why we need it, never what to answer. */
const WHY: Record<string, string> = {
  activity: 'A bakery, a café and a deli each face different everyday risks, from hot ovens to allergens. Knowing which is closest lets us suggest cover that fits.',
  business: 'Where you trade, and where your equipment lives, change what could go wrong and what we would need to repair or replace.',
  contact: 'Your quote and policy documents are sent here. We only use these details for your cover.',
  cover: 'Public liability protects you if a customer is hurt or made ill. Equipment cover repairs or replaces the things you work with. Choose one or both.',
  details: 'How long you’ve traded, your turnover, your team and any past claims are what we use to set a fair price.',
  check: 'We price your cover from exactly these answers, so a quick check now saves changes later.',
};

export function Questions({ s }: { s: State }) {
  const step = STEPS[s.step];
  const [errors, setErrors] = useState<Errors>({});
  const [showSummary, setShowSummary] = useState(false);
  const h1 = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();
  const dir = useRef(1);
  const [summaryTick, setSummaryTick] = useState(0);
  const prevStep = useRef(s.step);

  useEffect(() => {
    dir.current = s.step >= prevStep.current ? 1 : -1;
    prevStep.current = s.step;
    setErrors({});
    setShowSummary(false);
    h1.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }, [s.step, reduce]);

  useEffect(() => {
    if (showSummary) document.getElementById('error-summary')?.focus();
  }, [showSummary, summaryTick]); // not on every keystroke while fixing a field

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => {
    setState(d => { d.answers[k] = v; });
    if (errors[k] || (k.startsWith('cover') && errors.cover)) {
      // Re-check as they fix it, so the error clears the moment it’s right.
      const fresh = validate(step.id, { ...s.answers, [k]: v });
      setErrors(e => ({ ...e, [k]: fresh[k], ...(k.startsWith('cover') ? { cover: fresh.cover } : {}) }));
    }
  };

  const onContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (step.id === 'check') { void generateQuote(); return; }
    const errs = next();
    if (Object.keys(errs).length) { setErrors(errs); setShowSummary(true); setSummaryTick(t => t + 1); }
  };

  const fillExample = () => {
    const keys: Record<string, (keyof Answers)[]> = {
      activity: ['trade', 'sells'],
      business: ['businessName', 'premises', 'equipmentOnSite', 'line1', 'town', 'postcode'],
      contact: ['contactName', 'email'],
      cover: ['coverPL', 'coverEquip', 'equipmentAmount'],
      details: ['tradingSince', 'turnover', 'employees', 'claims', 'startDate'],
    };
    setState(d => { for (const k of keys[step.id] ?? []) (d.answers as Record<string, unknown>)[k] = exampleAnswers[k]; });
    setErrors({});
    setShowSummary(false);
  };

  const a = s.answers;
  const err = (k: keyof Errors) => errors[k];
  const t = TITLES[step.id];
  const total = STEPS.length - 1;

  return (
    <form className="stage" onSubmit={onContinue} noValidate>
      <div className="stage-top">
        <p className="eyebrow">{step.id === 'check' ? 'Review' : `Question ${s.step + 1} of ${total}`}</p>
        <Progress step={s.step} total={total} answers={a} />
      </div>

      <AnimatePresence mode="wait" initial={false} custom={dir.current}>
        <motion.div
          key={step.id}
          custom={dir.current}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 * dir.current }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 * dir.current }}
          transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
          className="panel"
          onAnimationStart={() => h1.current?.focus({ preventScroll: true })}
        >
          <div className="question">
          <h1 ref={h1} tabIndex={-1}>{t.h}</h1>
          <p className="lede">{t.lede}</p>

          {showSummary && <ErrorSummary errors={errors} labels={LABELS} />}

          {step.id === 'activity' && (
            <>
              <Choices legend="Which is closest?" name="trade" value={a.trade} onChange={v => set('trade', v)} options={TRADES} error={err('trade')} columns={2} />
              <Field id="f-sells" label="What do you sell?" hint="A few words is fine, like ‘sourdough, cakes and coffee’." value={a.sells} onChange={e => set('sells', e.target.value)} error={err('sells')} autoComplete="off" />
            </>
          )}

          {step.id === 'business' && (
            <>
              <Field id="f-businessName" label="Business name" value={a.businessName} onChange={e => set('businessName', e.target.value)} error={err('businessName')} autoComplete="organization" />
              <Choices legend="Where do you trade from?" name="premises" value={a.premises} onChange={v => set('premises', v)} options={PREMISES} error={err('premises')} columns={2} />
              <Choices legend="Is your equipment kept at the shop?" hint="Ovens, mixers, fridges, tills and so on." name="equipmentOnSite" value={a.equipmentOnSite} onChange={v => set('equipmentOnSite', v)} options={[{ value: 'yes', label: 'Yes, on site' }, { value: 'no', label: 'No, somewhere else' }]} error={err('equipmentOnSite')} columns={2} />
              <fieldset className="field group">
                <legend className="field-label">Business address</legend>
                <Field id="f-line1" label="Address line 1" value={a.line1} onChange={e => set('line1', e.target.value)} error={err('line1')} autoComplete="address-line1" />
                <div className="row">
                  <Field id="f-town" label="Town or city" value={a.town} onChange={e => set('town', e.target.value)} error={err('town')} autoComplete="address-level2" />
                  <Field id="f-postcode" label="Postcode" value={a.postcode} onChange={e => set('postcode', e.target.value)} error={err('postcode')} autoComplete="postal-code" width="sm" />
                </div>
              </fieldset>
            </>
          )}

          {step.id === 'contact' && (
            <>
              <Field id="f-contactName" label="Your full name" value={a.contactName} onChange={e => set('contactName', e.target.value)} error={err('contactName')} autoComplete="name" />
              <Field id="f-email" label="Email address" hint="Your quote and policy documents go here." type="email" inputMode="email" value={a.email} onChange={e => set('email', e.target.value)} error={err('email')} autoComplete="email" spellCheck={false} />
            </>
          )}

          {step.id === 'cover' && <CoverStep a={a} set={set} errors={errors} />}

          {step.id === 'details' && (
            <>
              <div className="row">
                <Field id="f-tradingSince" label="Year you started trading" hint="For example, 2023." inputMode="numeric" value={a.tradingSince} onChange={e => set('tradingSince', e.target.value)} error={err('tradingSince')} width="xs" placeholder="YYYY" />
                <Field id="f-turnover" label="Yearly turnover" hint="Roughly, before costs." prefix="£" inputMode="numeric" value={a.turnover} onChange={e => set('turnover', e.target.value)} error={err('turnover')} width="sm" />
              </div>
              <Field id="f-employees" label="How many employees do you have?" hint="Count everyone on your payroll, full or part time." inputMode="numeric" value={a.employees} onChange={e => set('employees', e.target.value)} error={err('employees')} width="xs" />
              <Choices legend="Any insurance claims in the last 5 years?" name="claims" value={a.claims} onChange={v => set('claims', v)} options={[{ value: 'none', label: 'No claims' }, { value: 'some', label: 'Yes, I’ve claimed' }]} error={err('claims')} columns={2} />
              <Field id="f-startDate" label="When should cover start?" hint={<>Today is 7 December 2026. <button type="button" className="link-btn inline" onClick={() => set('startDate', '2026-12-07')}>Start today</button></>} type="date" min="2026-12-07" value={a.startDate} onChange={e => set('startDate', e.target.value)} error={err('startDate')} width="sm" note={a.startDate === '2026-12-07' ? <>Your 12-month policy will run until <strong>6 December 2027</strong>.</> : 'Your policy runs for 12 months from the start date.'} />
            </>
          )}

          {step.id === 'check' && <CheckAnswers s={s} />}

          {s.generation.status === 'failed' && step.id === 'check' && (
            <div className="callout callout-warn" role="alert">
              <Icon.alert />
              <div>
                <p><strong>We couldn’t generate your quote just now.</strong></p>
                <p>Your answers are saved. Nothing was submitted twice. Try again in a moment.</p>
              </div>
            </div>
          )}

          {step.id !== 'check' && (
            <button type="button" className="link-btn demo-fill" onClick={fillExample}>
              <span className="demo-chip">Demo</span> Fill with Willow Bakery’s answers
            </button>
          )}
          </div>

          <aside className="why" aria-labelledby="why-title">
            <h2 id="why-title" className="why-title">Why we’re asking</h2>
            <p>{WHY[step.id]}</p>
          </aside>
        </motion.div>
      </AnimatePresence>

      <div className="actions">
        {s.step > 0 ? (
          <button type="button" className="link-btn back" onClick={back}><Icon.arrowLeft /> Back</button>
        ) : <span />}
        <button type="submit" className="btn btn-primary">
          {step.id === 'check' ? (s.generation.status === 'failed' ? 'Try again' : 'Get my quote') : s.returnToCheck ? 'Save and go back to check' : 'Continue'}
          <Icon.arrowRight />
        </button>
      </div>
    </form>
  );
}

function Progress({ step, total, answers }: { step: number; total: number; answers: Answers }) {
  // A segment fills as soon as that question's answers are all valid, so the bar
  // is full once every field is filled in, not only after reaching the check step.
  const complete = STEPS.slice(0, total).map(st => Object.keys(validate(st.id, answers)).length === 0);
  const done = complete.filter(Boolean).length;
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label={`${done} of ${total} questions answered`}>
      {complete.map((ok, i) => (
        <span key={i} className={`progress-seg ${ok ? 'is-done' : i === step ? 'is-current' : ''}`} />
      ))}
    </div>
  );
}

function CoverStep({ a, set, errors }: { a: Answers; set: <K extends keyof Answers>(k: K, v: Answers[K]) => void; errors: Errors }) {
  return (
    <fieldset className={`field ${errors.cover ? 'has-error' : ''}`} id="fs-cover">
      <legend className="sr-only">Covers</legend>
      {errors.cover && <p className="field-error"><Icon.alert size={16} /> {errors.cover}</p>}
      <div className="cover-cards">
        <label className={`cover-card ${a.coverPL ? 'is-on' : ''}`}>
          <input type="checkbox" checked={a.coverPL} onChange={e => set('coverPL', e.target.checked)} />
          <span className="cover-check" aria-hidden="true"><Icon.check size={14} /></span>
          <span className="cover-body">
            <span className="cover-title">Public liability <span className="cover-limit mono">up to £1,000,000</span></span>
            <span className="cover-desc">If a customer slips on a wet floor, or something you sold makes them ill, this pays for legal costs and compensation.</span>
          </span>
        </label>
        <label className={`cover-card ${a.coverEquip ? 'is-on' : ''}`}>
          <input type="checkbox" checked={a.coverEquip} onChange={e => set('coverEquip', e.target.checked)} />
          <span className="cover-check" aria-hidden="true"><Icon.check size={14} /></span>
          <span className="cover-body">
            <span className="cover-title">Business equipment <span className="cover-limit mono">£15,000</span></span>
            <span className="cover-desc">Repairs or replaces ovens, mixers, display fridges and tills if they’re damaged or stolen. You pay the first <strong>£250</strong> of each claim.</span>
            <span className="cover-excl"><Icon.cross size={14} /> <span><strong>Not covered: stock spoilage.</strong> If a fridge breaks, we fix the fridge, but not the food that goes off inside it.</span></span>
          </span>
        </label>
      </div>
      {a.coverEquip && (
        <Field id="f-equipmentAmount" label="How much would it cost to replace all your equipment?" hint="New-for-old value. Willow Bakery’s is £15,000." prefix="£" inputMode="numeric" value={a.equipmentAmount} onChange={e => set('equipmentAmount', e.target.value)} error={errors.equipmentAmount} width="sm" />
      )}
    </fieldset>
  );
}

function CheckAnswers({ s }: { s: State }) {
  const sections = slipSections(s.answers);
  return (
    <div className="check">
      {sections.map(sec => {
        const stepIndex = STEPS.findIndex(x => x.id === sec.lines[0].step);
        return (
          <section key={sec.title} className="check-section">
            <div className="check-head">
              <h2>{sec.title}</h2>
            </div>
            <dl>
              {sec.lines.filter(l => l.value).map(l => {
                const si = STEPS.findIndex(x => x.id === l.step);
                return (
                  <div key={l.key} className="check-row">
                    <dt>{l.label}</dt>
                    <dd>{l.value}</dd>
                    <dd className="check-edit"><button type="button" className="link-btn" onClick={() => goStep(si, { fromCheck: true })}>Change<span className="sr-only"> {l.label.toLowerCase()}</span></button></dd>
                  </div>
                );
              })}
            </dl>
            {stepIndex < 0 && null}
          </section>
        );
      })}
    </div>
  );
}
