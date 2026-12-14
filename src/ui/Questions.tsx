import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { setState, exampleAnswers, type Answers, type State } from '../domain/store';
import { STEPS, TRADES, PREMISES, tradeLabel, validate, slipSections, type Errors, type StepId } from '../domain/steps';
import { next, back, goStep, generateQuote } from '../domain/actions';
import { longDate, policyEnd } from '../domain/fixtures';
import { Field, Choices, Icon, InfoTip, ErrorMsg, Stepper, DateField, groupDigits, onGroupedChange } from './kit';

/** Each page: its name (the page title), a line on what it asks and why, and a note beside the fields. */
const PAGES: Record<StepId, { title: string; sub: string; aside?: { h: string; p: string } }> = {
  business: {
    title: 'What does your business do?',
    sub: 'Start with the activity that best describes your work.',
    aside: { h: 'Can’t find your trade?', p: 'Pick the closest match, then describe what you sell in your own words. We’ll check it fits before you pay anything.' },
  },
  details: {
    title: 'Tell us about your business',
    sub: 'Your business name and address go on your policy. We send your quote and documents to the contact below.',
    aside: { h: 'Your details stay private', p: 'We use your email only to send your quote and policy. Nothing else, and no marketing.' },
  },
  cover: {
    title: 'Choose your cover',
    sub: 'Select the cover you need and check the important details. Both covers are priced together for a bakery like yours.',
    aside: { h: 'Important exclusion', p: 'Stock spoilage is not covered. If a fridge breaks, we repair the fridge, but not the food that goes off inside it.' },
  },
  more: {
    title: 'A few more details',
    sub: 'These answers help us understand your business and set your price. If\u00a0anything changes later, you can amend your policy.',
  },
  check: {
    title: 'Check your answers',
    sub: 'Make sure everything is correct before getting your quote.',
  },
};

const EMPTY = 'This field is mandatory';

export function Questions({ s }: { s: State }) {
  const step = STEPS[s.step];
  const [errors, setErrors] = useState<Errors>({});
  const h1 = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();
  // An answer left empty or wrong shows its error when you click away onto the page, and clears as soon as you go back into any field.
  const [blurErrors, setBlurErrors] = useState<Errors>({});

  useEffect(() => {
    setErrors({});
    setBlurErrors({});
    h1.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }, [s.step, reduce]);

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => {
    setState(d => { d.answers[k] = v; });
    if (errors[k] || (k.startsWith('cover') && errors.cover)) {
      // Re-check as they fix it, so the error clears the moment it’s right.
      const fresh = validate(step.id, { ...s.answers, [k]: v });
      setErrors(e => ({ ...e, [k]: fresh[k], ...(k.startsWith('cover') ? { cover: fresh.cover } : {}) }));
    }
  };
  // − and + (and the arrow keys) on the two small number fields.
  const stepYear = (d: 1 | -1) => { const y = Number(a.tradingSince); set('tradingSince', String(y ? Math.min(2026, Math.max(1900, y + d)) : 2026)); };
  const stepPeople = (d: 1 | -1) => { const n = Number(a.employees); set('employees', String(n ? Math.min(999, Math.max(1, n + d)) : 1)); };

  const onContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (step.id === 'check') { void generateQuote(); return; }
    const errs = next();
    const keys = Object.keys(errs);
    if (keys.length) {
      setErrors(errs);
      // Take them to the first answer to fix.
      requestAnimationFrame(() => {
        const k = keys[0];
        const el = document.getElementById(`f-${k}`) ?? document.querySelector<HTMLElement>(`#fs-${k} input`);
        el?.focus();
      });
    }
  };

  const fillExample = () => {
    const keys: Record<string, (keyof Answers)[]> = {
      business: ['trade', 'sells'],
      details: ['businessName', 'hasWebsite', 'website', 'line1', 'town', 'postcode', 'contactName', 'email'],
      cover: ['coverPL', 'coverEquip', 'equipmentAmount'],
      more: ['premises', 'equipmentOnSite', 'tradingSince', 'turnover', 'employees', 'claims', 'startDate'],
    };
    setState(d => { for (const k of keys[step.id] ?? []) (d.answers as Record<string, unknown>)[k] = exampleAnswers[k]; });
    setErrors({});
    setBlurErrors({});
  };

  // The Demo panel's Fill button fills the page you're on.
  const fillRef = useRef(fillExample);
  fillRef.current = fillExample;
  useEffect(() => {
    const on = () => fillRef.current();
    window.addEventListener('soteria:demo-fill', on);
    return () => window.removeEventListener('soteria:demo-fill', on);
  }, []);

  const a = s.answers;
  // An empty answer says so plainly; a wrong one says what to fix.
  const err = (k: keyof Errors) => {
    const m = errors[k] ?? blurErrors[k];
    if (!m) return undefined;
    const v = (a as Record<string, unknown>)[k];
    return v === '' ? EMPTY : m;
  };
  const page = PAGES[step.id];
  const isCheck = step.id === 'check';
  // Once every answer on the page is right, Continue fills in to draw the eye.
  const ready = isCheck || Object.keys(validate(step.id, a)).length === 0;

  const cta = isCheck
    ? (s.generation.status === 'failed' ? 'Try again' : 'Get my quote')
    : s.returnToCheck ? 'Save and go back' : 'Continue';

  return (
    <form className={`step-form build ${isCheck ? 'is-check' : ''}`} onSubmit={onContinue} noValidate
      onFocusCapture={() => { if (Object.keys(blurErrors).length) setBlurErrors({}); }}
      onBlurCapture={e => {
        const t = e.target as HTMLElement;
        if (e.relatedTarget || !t.id?.startsWith('f-') || isCheck) return;
        const k = t.id.slice(2) as keyof Errors;
        const msg = validate(step.id, s.answers)[k];
        if (msg) setBlurErrors({ [k]: msg });
      }}>
      <div className="build-top">
        {s.step === 0 ? <p className="build-welcome">Let’s get you covered</p> : <span />}
        <Progress step={s.step} />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step.id}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className="question build-page"
          onAnimationStart={() => h1.current?.focus({ preventScroll: true })}
        >
          <header className="build-head">
            <h1 ref={h1} tabIndex={-1} className="build-title">{page.title}</h1>
            <p className="build-sub">{page.sub}</p>
          </header>

          <div className={`build-body ${page.aside ? 'has-aside' : ''}`}>
            <div className="build-main">
              {step.id === 'business' && (
                <>
                  <TradeSearch value={a.trade} onChange={v => set('trade', v)} error={err('trade')} />
                  <Field line id="f-sells" label="What you sell (optional)" hint="In your own words, for example: bread, cakes and pastries" value={a.sells} onChange={e => set('sells', e.target.value)} autoComplete="off" />
                </>
              )}

              {step.id === 'details' && (
                <>
                  <Field line id="f-businessName" label="Legal business name" hint="What is the legal name of the business you want to insure?" value={a.businessName} onChange={e => set('businessName', e.target.value)} error={err('businessName')} autoComplete="organization" />
                  <div className="row site-field">
                    <Field line id="f-website" label="Website URL" hint="Your business website, if you have one" type="url" inputMode="url" placeholder={a.hasWebsite ? 'For example: willowbakery.co.uk' : undefined} disabled={!a.hasWebsite} value={a.website} onChange={e => set('website', e.target.value)} error={err('website')} autoComplete="url" spellCheck={false} />
                    <label className={`lf-check ${!a.hasWebsite ? 'is-on' : ''}`}>
                      <input type="checkbox" checked={!a.hasWebsite} onChange={e => { const none = e.target.checked; set('hasWebsite', !none); if (none) { set('website', ''); setErrors(x => ({ ...x, website: undefined })); setBlurErrors(x => ({ ...x, website: undefined })); } }} />
                      <span className="cover-check" aria-hidden="true"><Icon.check size={11} /></span>
                      My business does not have a website yet
                    </label>
                  </div>
                  <Field line id="f-line1" label="Address line 1" hint="The address you want on your policy" value={a.line1} onChange={e => set('line1', e.target.value)} error={err('line1')} autoComplete="address-line1" />
                  <div className="row">
                    <Field line id="f-town" label="Town or city" value={a.town} onChange={e => set('town', e.target.value)} error={err('town')} autoComplete="address-level2" />
                    <Field line id="f-postcode" label="Postcode" value={a.postcode} onChange={e => set('postcode', e.target.value)} error={err('postcode')} autoComplete="postal-code" />
                  </div>
                  <div className="row">
                    <Field line id="f-contactName" label="Contact name" hint="Who we’ll contact about this policy" value={a.contactName} onChange={e => set('contactName', e.target.value)} error={err('contactName')} autoComplete="name" />
                    <Field line id="f-email" label="Email address" hint="Your quote and policy go here" type="email" inputMode="email" value={a.email} onChange={e => set('email', e.target.value)} error={err('email')} autoComplete="email" spellCheck={false} />
                  </div>
                </>
              )}

              {step.id === 'cover' && <CoverStep a={a} set={set} err={err} />}

              {step.id === 'more' && (
                <>
                  <div className="row">
                    <SelectField id="f-premises" label="Premises" hint="Where your customers visit you" value={a.premises} onChange={v => set('premises', v)} options={PREMISES} error={err('premises')} />
                    <Choices line legend="Equipment kept there?" hint="Ovens, mixers, fridges and tills" name="equipmentOnSite" value={a.equipmentOnSite} onChange={v => set('equipmentOnSite', v)} options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No, elsewhere' }]} error={err('equipmentOnSite')} columns={2} />
                  </div>
                  <div className="row">
                    <Field line id="f-tradingSince" label="Trading since" hint="For example: 2023" inputMode="numeric" maxLength={4} role="spinbutton" aria-valuemin={1900} aria-valuemax={2026} aria-valuenow={Number(a.tradingSince) || undefined}
                      value={a.tradingSince} onChange={e => set('tradingSince', e.target.value.replace(/\D/g, ''))} onKeyDown={e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); stepYear(e.key === 'ArrowUp' ? 1 : -1); } }} error={err('tradingSince')}
                      suffix={<Stepper label="year" onStep={stepYear} canDown={Number(a.tradingSince) !== 1900} canUp={Number(a.tradingSince) < 2026} />} />
                    <Field line id="f-turnover" label="Annual turnover" hint="Your sales before costs, roughly" prefix="£" inputMode="numeric" value={groupDigits(a.turnover)} onChange={e => onGroupedChange(e, d => set('turnover', d))} error={err('turnover')} />
                  </div>
                  <div className="row">
                    <Field line id="f-employees" label="Number of employees" hint="Everyone on the payroll, you too" inputMode="numeric" maxLength={3} role="spinbutton" aria-valuemin={1} aria-valuemax={999} aria-valuenow={Number(a.employees) || undefined}
                      value={a.employees} onChange={e => set('employees', e.target.value.replace(/\D/g, ''))} onKeyDown={e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); stepPeople(e.key === 'ArrowUp' ? 1 : -1); } }} error={err('employees')}
                      suffix={<Stepper label="employees" onStep={stepPeople} canDown={Number(a.employees) > 1} canUp={Number(a.employees) < 999} />} />
                    <Choices line legend="Previous insurance claims" hint="In the last 5 years" name="claims" value={a.claims} onChange={v => set('claims', v)} options={[{ value: 'none', label: 'None' }, { value: 'some', label: 'Yes' }]} error={err('claims')} columns={2} />
                  </div>
                  <div className="row">
                    <DateField id="f-startDate" label="Cover start date" hint={a.startDate ? `Your policy runs from ${longDate(a.startDate)} until ${longDate(policyEnd(a.startDate))}. Cover lasts 12 months and ends the day before the anniversary.` : 'Today is 7 December 2026. Cover lasts 12 months from the day you choose.'} min="2026-12-07" today="2026-12-07" value={a.startDate} onChange={v => set('startDate', v)} error={err('startDate')} />
                    {a.startDate !== '2026-12-07' && <div className="start-today"><button type="button" className="link-btn build-today" onClick={() => set('startDate', '2026-12-07')}>Start today</button></div>}
                  </div>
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

            {page.aside && (
              <aside className="build-aside">
                <h2>{page.aside.h}</h2>
                <p>{page.aside.p}</p>
              </aside>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      <footer className="page-foot">
        {s.step > 0 ? (
          <button type="button" className="link-btn foot-back" onClick={back}><Icon.chevronLeft /> Back</button>
        ) : (
          // On the first page: back to the mosaic landing page. Anything typed stays saved.
          <button type="button" className="link-btn foot-back" onClick={() => window.dispatchEvent(new Event('soteria:landing'))}><Icon.chevronLeft /> Not now</button>
        )}
        <button type="submit" className={`btn btn-primary btn-next ${ready ? 'is-ready' : ''}`}>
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
  const [listEnd, setListEnd] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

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
    <div className={`field lf trade-search ${error ? 'has-error' : ''}`}>
      <div className="lf-head"><label htmlFor="f-trade" className="lf-label">Business activity</label><InfoTip id="f-trade-hint">Choose the activity that covers most of your work</InfoTip></div>
      <div className="trade-combo input-wrap lf-box">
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
          aria-describedby={error ? 'f-trade-hint f-trade-err' : 'f-trade-hint'}
          placeholder="Start typing, for example “bakery”"
          autoComplete="off"
          value={text}
          onChange={e => { setText(e.target.value); setOpen(true); setAll(false); setActive(0); if (value) onChange(''); }}
          onFocus={() => { if (q.length >= 2 && !value) setOpen(true); }}
          onBlur={() => setTimeout(() => { setOpen(false); setAll(false); }, 120)}
          onKeyDown={onKey}
        />
        {showList && (
          <div className={`trade-list ${listEnd ? 'at-end' : ''}`} id={listId} role="listbox" aria-label="Business activities"
            ref={el => { if (el) { const end = el.scrollHeight - el.clientHeight - el.scrollTop < 8; if (end !== listEnd) setListEnd(end); } }}
            onScroll={e => { const el = e.currentTarget; setListEnd(el.scrollHeight - el.clientHeight - el.scrollTop < 8); }}>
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
            <span className="trade-more" aria-hidden="true"><Icon.chevronDown size={14} /></span>
          </div>
        )}
      </div>
      {error && <ErrorMsg id="f-trade-err">{error}</ErrorMsg>}
      <div className="trade-links">
        <button type="button" className="link-btn trade-all" onClick={() => { setAll(true); setOpen(true); setActive(0); input.current?.focus(); }}>
          Or choose from our full list of activities
        </button>
      </div>
    </div>
  );
}

function SelectField({ id, label, hint, value, onChange, options, error }: {
  id: string; label: string; hint?: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; error?: string;
}) {
  return (
    <div className={`field lf ${error ? 'has-error' : ''}`} id={`fs-${id.replace(/^f-/, '')}`}>
      <div className="lf-head"><label htmlFor={id} className="lf-label">{label}</label>{hint && <InfoTip id={`${id}-hint`}>{hint}</InfoTip>}</div>
      <div className="input-wrap lf-box">
        <select id={id} className="input select" value={value} onChange={e => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={[hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined}>
          <option value="" disabled>Choose one</option>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      {error && <ErrorMsg id={`${id}-err`}>{error}</ErrorMsg>}
    </div>
  );
}

/** Where you are, not what's valid: 3/6 fills half the bar, and going back shortens it again. */
function Progress({ step }: { step: number }) {
  const total = STEPS.length;
  const n = step + 1;
  return (
    <div className="pn" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={n} aria-label={`Step ${n} of ${total}`}>
      <span className="pn-count" aria-hidden="true">{n}/{total}</span>
      <span className="pn-track" aria-hidden="true"><span className="pn-fill" style={{ transform: `scaleX(${n / total})` }} /></span>
    </div>
  );
}

function CoverStep({ a, set, err }: { a: Answers; set: <K extends keyof Answers>(k: K, v: Answers[K]) => void; err: (k: keyof Errors) => string | undefined }) {
  return (
    <>
      <fieldset className={`field lf ${err('cover') ? 'has-error' : ''}`} id="fs-cover">
        <legend className="lf-label">Your cover<InfoTip id="f-cover-hint"><span className="tip-para"><strong>Public liability</strong> Pays claims if someone is hurt, or their property is damaged, because of your business.</span><span className="tip-para"><strong>Equipment cover</strong> Pays to repair or replace the tools you work with.</span></InfoTip></legend>
        <div className="cover-rows">
          <label className={`cover-row ${a.coverPL ? 'is-on' : ''}`}>
            <input type="checkbox" checked={a.coverPL} onChange={e => set('coverPL', e.target.checked)} />
            <span className="cover-check" aria-hidden="true"><Icon.check size={12} /></span>
            <span className="cover-title">Public liability<span className="cover-desc">Claims for injury or damage to other people or their property</span></span>
            <span className="cover-limit">Up to £1,000,000</span>
          </label>
          <label className={`cover-row ${a.coverEquip ? 'is-on' : ''}`}>
            <input type="checkbox" checked={a.coverEquip} onChange={e => set('coverEquip', e.target.checked)} />
            <span className="cover-check" aria-hidden="true"><Icon.check size={12} /></span>
            <span className="cover-title">Business equipment<span className="cover-desc">Equipment kept at your premises · £250 excess per claim</span></span>
            <span className="cover-limit">£15,000</span>
          </label>
        </div>
        {err('cover') && <ErrorMsg>{err('cover')}</ErrorMsg>}
      </fieldset>
      {a.coverEquip && (
        <div className="row">
          <Field line id="f-equipmentAmount" label="Equipment cover amount" hint="What it would cost to replace it all" prefix="£" inputMode="numeric" value={groupDigits(a.equipmentAmount)} onChange={e => onGroupedChange(e, d => set('equipmentAmount', d))} error={err('equipmentAmount')} />
        </div>
      )}
    </>
  );
}

function CheckAnswers({ s }: { s: State }) {
  const sections = slipSections(s.answers);
  return (
    <div className="check">
      {sections.map(sec => (
        <section key={sec.title} className="check-section">
          <h2 className="lf-label">{sec.title}</h2>
          <dl className="check-grid">
            {sec.lines.filter(l => l.value).map(l => {
              const si = STEPS.findIndex(x => x.id === l.step);
              return (
                <div key={l.key} className="check-item">
                  <dt>{l.label}</dt>
                  <dd>{l.key === 'email' && l.value?.includes('@') ? <>{l.value.split('@')[0]}@<wbr />{l.value.split('@').slice(1).join('@')}</> : l.value}</dd>
                  <dd className="check-edit"><button type="button" className="link-btn" onClick={() => goStep(si, { fromCheck: true })}><span className="ce-text">Change</span><span className="ce-icon" aria-hidden="true"><Icon.pencil /></span><span className="sr-only"> {l.label.toLowerCase()}</span></button></dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
    </div>
  );
}
