import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { setState, exampleAnswers, type Answers, type State } from '../domain/store';
import { STEPS, TRADES, PREMISES, tradeLabel, validate, slipSections, type Errors, type StepId } from '../domain/steps';
import { next, back, goStep, generateQuote } from '../domain/actions';
import { Field, Choices, ErrorSummary, Icon } from './kit';

const LABELS: Record<string, string> = {
  trade: 'Business activity', sells: 'What you sell', businessName: 'Business name', premises: 'Premises',
  equipmentOnSite: 'Equipment location', line1: 'Address line 1', town: 'Town or city', postcode: 'Postcode',
  contactName: 'Full name', email: 'Email', cover: 'Cover', equipmentAmount: 'Equipment cover amount',
  tradingSince: 'Trading since', turnover: 'Yearly turnover', employees: 'Employees', claims: 'Previous claims', startDate: 'Start date',
};

/** Each step: the question in the box (a plain part and a bold part), a line under it, and the help card beside it. */
const STEP_COPY: Record<StepId, { q: [string, string]; sub: string; aside: { h: string; p: string } }> = {
  business: {
    q: ['First,', 'what does your business do?'],
    sub: 'Choose the activity that best describes most of your work.',
    aside: { h: 'Can’t find your trade?', p: 'Pick the closest match, then tell us what you sell in your own words. We’ll check it fits before you pay anything.' },
  },
  premises: {
    q: ['Now, tell us', 'where you trade'],
    sub: 'We insure your equipment at this address.',
    aside: { h: 'Equipment kept elsewhere?', p: 'Choose “No” if your ovens or tills live somewhere other than this address, like a unit or a van.' },
  },
  team: {
    q: ['Tell us about', 'your team'],
    sub: 'Count everyone on your payroll, full or part time, including you.',
    aside: { h: 'Why the number matters', p: 'Your price depends on how many people you employ. If it changes later, you can update it from your quote.' },
  },
  cover: {
    q: ['Choose', 'your cover'],
    sub: 'Both covers are priced together for a bakery like yours.',
    aside: { h: 'What’s not covered', p: 'Stock spoilage. If a fridge breaks, we repair the fridge, but not the food that goes off inside it.' },
  },
  about: {
    q: ['Finally,', 'where should we send it?'],
    sub: 'Your quote and policy documents go to this email.',
    aside: { h: 'Your details stay private', p: 'We use your email only to send your quote and policy. Nothing else, and no marketing.' },
  },
  check: {
    q: ['Check', 'your answers'],
    sub: 'Change anything that’s wrong before we price your cover.',
    aside: { h: '', p: '' },
  },
};

export function Questions({ s }: { s: State }) {
  const step = STEPS[s.step];
  const [errors, setErrors] = useState<Errors>({});
  const [showSummary, setShowSummary] = useState(false);
  const h1 = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();
  const [summaryTick, setSummaryTick] = useState(0);
  // An answer left empty or wrong shows its error when you click away onto the page, and clears as soon as you go back into any field.
  const [blurErrors, setBlurErrors] = useState<Errors>({});

  useEffect(() => {
    setErrors({});
    setBlurErrors({});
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
      business: ['trade', 'sells', 'businessName'],
      premises: ['premises', 'equipmentOnSite', 'line1', 'town', 'postcode'],
      team: ['employees', 'tradingSince', 'turnover', 'claims'],
      cover: ['coverPL', 'coverEquip', 'equipmentAmount', 'startDate'],
      about: ['contactName', 'email'],
    };
    setState(d => { for (const k of keys[step.id] ?? []) (d.answers as Record<string, unknown>)[k] = exampleAnswers[k]; });
    setErrors({});
    setShowSummary(false);
  };

  const a = s.answers;
  const err = (k: keyof Errors) => errors[k] ?? blurErrors[k];
  const copy = STEP_COPY[step.id];
  const total = STEPS.length - 1;
  const isCheck = step.id === 'check';

  const cta = isCheck
    ? (s.generation.status === 'failed' ? 'Try again' : 'Get my quote')
    : s.returnToCheck ? 'Save and go back' : 'Next';

  return (
    <form className="step-form build" onSubmit={onContinue} noValidate
      onFocusCapture={() => { if (Object.keys(blurErrors).length) setBlurErrors({}); }}
      onBlurCapture={e => {
        const t = e.target as HTMLElement;
        if (e.relatedTarget || !t.id?.startsWith('f-') || step.id === 'check') return;
        const k = t.id.slice(2) as keyof Errors;
        const msg = validate(step.id, s.answers)[k];
        if (msg) setBlurErrors({ [k]: msg });
      }}>
      <div className="step-top">
        <p className="eyebrow">{isCheck ? 'Review' : `Step ${s.step + 1} of ${total}`}<span aria-hidden="true"> · </span><span className="eyebrow-step">{isCheck ? 'Last step before your price' : step.label}</span></p>
        <Progress step={s.step} total={total} answers={a} />
      </div>

      {!isCheck && <header className="build-head">
        <div className="build-head-text">
          <p className="build-title">{s.step === 0 ? 'Let’s get you covered' : 'Build your cover'}</p>
          {s.step === 0 && <p className="build-lede">Tell us about the business</p>}
          <span className="build-rule" aria-hidden="true" />
        </div>
        <button type="button" className="demo-fill build-demo" onClick={fillExample}>
          <span className="demo-chip">Demo</span> Fill with Willow Bakery’s answers
        </button>
      </header>}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step.id}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className="question"
          onAnimationStart={() => h1.current?.focus({ preventScroll: true })}
        >
          {showSummary && <ErrorSummary errors={errors} labels={LABELS} />}

          <section className={`build-box ${isCheck ? 'is-check' : ''}`}>
            <div className="build-main">
              <h1 ref={h1} tabIndex={-1} className="build-q">{copy.q[0]} <strong>{copy.q[1]}</strong></h1>
              <p className="build-sub">{copy.sub}</p>

              {step.id === 'business' && (
                <>
                  <TradeSearch value={a.trade} onChange={v => set('trade', v)} error={err('trade')} />
                  <div className="row">
                    <Field float id="f-businessName" onClear={() => set('businessName', '')} label="Business name" hint="As it appears on your sign" value={a.businessName} onChange={e => set('businessName', e.target.value)} error={err('businessName')} autoComplete="organization" />
                    <Field float id="f-sells" onClear={() => set('sells', '')} label="What you sell" hint="Optional" placeholder="e.g. bread, cakes" value={a.sells} className="f-sells" onChange={e => set('sells', e.target.value)} autoComplete="off" />
                  </div>
                </>
              )}

              {step.id === 'premises' && (
                <>
                  <SelectField id="f-premises" label="Where do you trade from?" value={a.premises} onChange={v => set('premises', v)} options={PREMISES} placeholder="Choose one" error={err('premises')} />
                  <Choices legend="Is your equipment kept there?" name="equipmentOnSite" value={a.equipmentOnSite} onChange={v => set('equipmentOnSite', v)} options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No, somewhere else' }]} error={err('equipmentOnSite')} columns={2} />
                  <Field float id="f-line1" onClear={() => set('line1', '')} label="Address line 1" hint="The address you want on your policy" value={a.line1} onChange={e => set('line1', e.target.value)} error={err('line1')} autoComplete="address-line1" />
                  <div className="row">
                    <Field float id="f-town" onClear={() => set('town', '')} label="Town or city" value={a.town} onChange={e => set('town', e.target.value)} error={err('town')} autoComplete="address-level2" />
                    <Field float id="f-postcode" onClear={() => set('postcode', '')} label="Postcode" value={a.postcode} onChange={e => set('postcode', e.target.value)} error={err('postcode')} autoComplete="postal-code" className="f-postcode" />
                  </div>
                </>
              )}

              {step.id === 'team' && (
                <>
                  <div className="row">
                    <Field float id="f-employees" onClear={() => set('employees', '')} label="Employees" hint="Including you" inputMode="numeric" value={a.employees} onChange={e => set('employees', e.target.value)} error={err('employees')} />
                  </div>
                  <div className="row">
                    <Field float id="f-tradingSince" onClear={() => set('tradingSince', '')} label="Year started" inputMode="numeric" value={a.tradingSince} onChange={e => set('tradingSince', e.target.value)} error={err('tradingSince')} placeholder="e.g. 2023" />
                    <Field float id="f-turnover" onClear={() => set('turnover', '')} label="Yearly turnover" prefix="£" inputMode="numeric" value={a.turnover} onChange={e => set('turnover', e.target.value)} error={err('turnover')} />
                  </div>
                  <Choices legend="Any insurance claims in the last 5 years?" name="claims" value={a.claims} onChange={v => set('claims', v)} options={[{ value: 'none', label: 'No claims' }, { value: 'some', label: 'Yes, I’ve claimed' }]} error={err('claims')} columns={2} />
                </>
              )}

              {step.id === 'cover' && <CoverStep a={a} set={set} errors={errors} />}

              {step.id === 'about' && (
                <>
                  <Field float id="f-contactName" onClear={() => set('contactName', '')} label="Your full name" value={a.contactName} onChange={e => set('contactName', e.target.value)} error={err('contactName')} autoComplete="name" />
                  <Field float id="f-email" onClear={() => set('email', '')} label="Email address" type="email" inputMode="email" value={a.email} onChange={e => set('email', e.target.value)} error={err('email')} autoComplete="email" spellCheck={false} />
                </>
              )}

              {isCheck && <CheckAnswers s={s} />}

              {s.generation.status === 'failed' && isCheck && (
                <div className="callout callout-warn" role="alert">
                  <Icon.alert />
                  <div>
                    <p><strong>We couldn’t generate your quote just now.</strong></p>
                    <p>Your answers are saved. Nothing was submitted twice. Try again in a moment.</p>
                  </div>
                </div>
              )}
            </div>

            {!isCheck && (
              <aside className="build-aside">
                <h2>{copy.aside.h}</h2>
                <span className="build-aside-rule" aria-hidden="true" />
                <p>{copy.aside.p}</p>
              </aside>
            )}
          </section>
        </motion.div>
      </AnimatePresence>

      <footer className="build-foot">
        {s.step > 0 ? (
          <button type="button" className="link-btn build-back" onClick={back}><Icon.chevronLeft /> Back</button>
        ) : (
          // On the first question: back to the mosaic landing page. Anything typed stays saved.
          <button type="button" className="link-btn build-back" onClick={() => window.dispatchEvent(new Event('soteria:landing'))}><Icon.chevronLeft /> Not now</button>
        )}
        <button type="submit" className="btn btn-primary build-next">
          {cta}
          <Icon.arrowRight />
        </button>
      </footer>
    </form>
  );
}

/** A type-ahead for the business activity: Exact and Suggested matches after two letters, or the full list. */
function TradeSearch({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const [text, setText] = useState(() => (value ? tradeLabel(value) ?? '' : ''));
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const [active, setActive] = useState(0);
  const [info, setInfo] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const infoId = useId();

  // The demo fill or a resumed quote sets the value from outside: show its name.
  useEffect(() => {
    const label = value ? tradeLabel(value) ?? '' : '';
    if (value && text !== label) setText(label);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const q = text.trim().toLowerCase();
  const groups = useMemo(() => {
    if (all) {
      const by = new Map<string, typeof TRADES>();
      for (const t of TRADES) by.set(t.group, [...(by.get(t.group) ?? []), t]);
      return [...by].map(([title, items]) => ({ title, items }));
    }
    if (q.length < 2) return [];
    const exact = TRADES.filter(t => t.value !== 'other' && t.label.toLowerCase().includes(q));
    const suggested = TRADES.filter(t => t.value !== 'other' && !exact.includes(t) && t.words?.some(w => w.includes(q))).slice(0, 5);
    return [
      { title: 'Exact', items: exact },
      { title: 'Suggested', items: suggested },
      ...(!exact.length && !suggested.length ? [{ title: 'No match', items: TRADES.filter(t => t.value === 'other') }] : []),
    ].filter(g => g.items.length);
  }, [q, all]);
  const flat = groups.flatMap(g => g.items);
  const showList = open && flat.length > 0;

  const pick = (v: string) => {
    onChange(v);
    setText(tradeLabel(v) ?? '');
    setOpen(false);
    setAll(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(i => Math.min(i + 1, flat.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && showList) { e.preventDefault(); pick(flat[active].value); }
    else if (e.key === 'Escape') { setOpen(false); setAll(false); }
  };

  const mark = (label: string) => {
    const i = q ? label.toLowerCase().indexOf(q) : -1;
    if (all || i < 0) return label;
    return <>{label.slice(0, i)}<strong>{label.slice(i, i + q.length)}</strong>{label.slice(i + q.length)}</>;
  };

  return (
    <div className={`field ff trade-search ${text ? 'has-value' : ''} ${error ? 'has-error' : ''}`}>
      <div className="trade-combo input-wrap ff-box">
        <input
          ref={input}
          id="f-trade"
          className="input"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${listId}-${flat[active]?.value}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'f-trade-err' : 'f-trade-hint'}
          placeholder="e.g. bakery, café"
          autoComplete="off"
          value={text}
          onChange={e => { setText(e.target.value); setOpen(true); setAll(false); setActive(0); if (value) onChange(''); }}
          onFocus={() => { if (q.length >= 2 && !value) setOpen(true); }}
          onBlur={() => setTimeout(() => { setOpen(false); setAll(false); }, 120)}
          onKeyDown={onKey}
        />
        <label htmlFor="f-trade" className="ff-label">Your business activity</label>
        {value && <span className="trade-ok" aria-hidden="true"><Icon.check size={16} /></span>}
        {text && (
          <button type="button" className="ff-clear"
            onClick={() => { setText(''); setOpen(false); setAll(false); if (value) onChange(''); input.current?.focus(); }}>
            <Icon.cross size={14} /><span className="sr-only">Clear your business activity</span>
          </button>
        )}
        {showList && (
          <div className="trade-list" id={listId} role="listbox" aria-label="Business activities">
            {groups.map(g => (
              <div key={g.title} role="group" aria-label={g.title}>
                <p className="trade-group" aria-hidden="true">{g.title}</p>
                {g.items.map(t => {
                  const i = flat.indexOf(t);
                  return (
                    <div key={t.value} id={`${listId}-${t.value}`} role="option" aria-selected={i === active}
                      className={`trade-opt ${i === active ? 'is-active' : ''}`}
                      onMouseDown={e => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => pick(t.value)}>
                      {mark(t.label)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
      {error
        ? <p id="f-trade-err" className="ff-msg is-error">{error}</p>
        : <p id="f-trade-hint" className="ff-msg">Start typing, then pick the closest match</p>}
      <div className="trade-links">
        <button type="button" className="link-btn trade-all" onClick={() => { setAll(true); setOpen(true); setActive(0); input.current?.focus(); }}>
          Or choose from the full list
        </button>
        <span className="trade-help">
          <button type="button" className="info-btn" aria-expanded={info} aria-controls={infoId} onClick={() => setInfo(o => !o)}>
            <Icon.info size={16} /> How to choose
          </button>
          {info && (
            <div className="info-pop" id={infoId} role="dialog" aria-label="How to choose your activity" onKeyDown={e => { if (e.key === 'Escape') setInfo(false); }}>
              <button type="button" className="info-close" onClick={() => setInfo(false)} aria-label="Close"><Icon.cross size={16} /></button>
              <p className="info-title">How to choose your activity</p>
              <ol>
                <li>Type what your business does, like “bakery”.</li>
                <li>After two letters, matching activities appear.</li>
                <li>Choose the one that fits most of your work.</li>
                <li>Select Next.</li>
              </ol>
              <p><strong>Can’t find a match?</strong> Choose “Something else” from the full list and tell us what you sell.</p>
            </div>
          )}
        </span>
      </div>
    </div>
  );
}

function SelectField({ id, label, value, onChange, options, error }: {
  id: string; label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder?: string; error?: string;
}) {
  return (
    <div className={`field ff ${value ? 'has-value' : ''} ${error ? 'has-error' : ''}`} id={`fs-${id.replace(/^f-/, '')}`}>
      <div className="input-wrap ff-box">
        <select id={id} className="input select" value={value} onChange={e => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-err` : undefined}>
          <option value="" disabled hidden></option>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <label htmlFor={id} className="ff-label">{label}</label>
      </div>
      {error && <p id={`${id}-err`} className="ff-msg is-error">{error}</p>}
    </div>
  );
}

function Progress({ step, total, answers }: { step: number; total: number; answers: Answers }) {
  // A segment fills as soon as that step's answers are all valid.
  const complete = STEPS.slice(0, total).map(st => Object.keys(validate(st.id, answers)).length === 0);
  const done = complete.filter(Boolean).length;
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label={`${done} of ${total} steps complete`}>
      {complete.map((ok, i) => (
        <span key={i} className={`progress-seg ${ok ? 'is-done' : i === step ? 'is-current' : ''}`} />
      ))}
    </div>
  );
}

function CoverStep({ a, set, errors }: { a: Answers; set: <K extends keyof Answers>(k: K, v: Answers[K]) => void; errors: Errors }) {
  return (
    <>
      <fieldset className={`field ${errors.cover ? 'has-error' : ''}`} id="fs-cover">
        <legend className="sr-only">Covers</legend>
        {errors.cover && <p className="field-error"><Icon.alert size={16} /> {errors.cover}</p>}
        <div className="cover-rows">
          <label className={`cover-row ${a.coverPL ? 'is-on' : ''}`}>
            <input type="checkbox" checked={a.coverPL} onChange={e => set('coverPL', e.target.checked)} />
            <span className="cover-check" aria-hidden="true"><Icon.check size={14} /></span>
            <span className="cover-title">Public liability</span>
            <span className="cover-limit">Up to £1,000,000</span>
          </label>
          <label className={`cover-row ${a.coverEquip ? 'is-on' : ''}`}>
            <input type="checkbox" checked={a.coverEquip} onChange={e => set('coverEquip', e.target.checked)} />
            <span className="cover-check" aria-hidden="true"><Icon.check size={14} /></span>
            <span className="cover-title">Business equipment</span>
            <span className="cover-limit">£15,000, £250 excess</span>
          </label>
        </div>
      </fieldset>
      <div className="row">
        {a.coverEquip && <Field float id="f-equipmentAmount" onClear={() => set('equipmentAmount', '')} label="Equipment value" prefix="£" inputMode="numeric" value={a.equipmentAmount} onChange={e => set('equipmentAmount', e.target.value)} error={errors.equipmentAmount} />}
        <Field float id="f-startDate" onClear={() => set('startDate', '')} label="Cover starts" type="date" min="2026-12-07" value={a.startDate} onChange={e => set('startDate', e.target.value)} error={errors.startDate} />
      </div>
      <p className="build-note">
        {a.startDate === '2026-12-07'
          ? <>Your 12-month policy runs until <strong>6 December 2027</strong>.</>
          : <>Today is 7 December 2026. <button type="button" className="link-btn inline" onClick={() => set('startDate', '2026-12-07')}>Start today</button></>}
      </p>
    </>
  );
}

function CheckAnswers({ s }: { s: State }) {
  const sections = slipSections(s.answers);
  return (
    <div className="check">
      {sections.map(sec => (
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
        </section>
      ))}
    </div>
  );
}
