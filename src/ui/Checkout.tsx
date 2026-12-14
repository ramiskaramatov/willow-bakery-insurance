import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getState, setState, type State } from '../domain/store';
import { goView, pay } from '../domain/actions';
import { gbp, TEST_CARD } from '../domain/fixtures';
import { Field, FlowPage, Icon, Spinner } from './kit';

const luhn = (n: string) => {
  let sum = 0, alt = false;
  for (let i = n.length - 1; i >= 0; i--) { let d = +n[i]; if (alt) { d *= 2; if (d > 9) d -= 9; } sum += d; alt = !alt; }
  return sum % 10 === 0;
};
const fmtCard = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
const fmtExp = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

function check(c: State['card']) {
  const e: Record<string, string> = {};
  if (!c.name.trim()) e.name = 'Enter the name on the card.';
  const n = c.number.replace(/\s/g, '');
  if (!n) e.number = 'Enter the card number.';
  else if (n.length !== 16 || !luhn(n)) e.number = 'Check the card number. It should be 16 digits.';
  const m = c.expiry.match(/^(\d{2})\/(\d{2})$/);
  if (!c.expiry) e.expiry = 'Enter the expiry date.';
  else if (!m || +m[1] < 1 || +m[1] > 12) e.expiry = 'Enter the expiry as MM/YY.';
  else if (+m[2] < 26 || (+m[2] === 26 && +m[1] < 12)) e.expiry = 'This card has expired.';
  if (!/^\d{3}$/.test(c.cvc)) e.cvc = 'Enter the 3 digits on the back.';
  return e;
}

/** Digits that fall into place one by one, like a row of dominoes. */
const STEP = 32;
const DOMINO_MS = 27 * STEP + 420;
function Domino({ text, start = 0 }: { text: string; start?: number }) {
  // Take the field's own type, so the falling digits land exactly where the real ones sit.
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const input = el?.parentElement?.querySelector('input');
    if (!el || !input) return;
    const cs = getComputedStyle(input);
    const ir = input.getBoundingClientRect(), pr = el.parentElement!.getBoundingClientRect();
    Object.assign(el.style, {
      fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, letterSpacing: cs.letterSpacing,
      fontFeatureSettings: cs.fontFeatureSettings, fontVariantNumeric: cs.fontVariantNumeric, lineHeight: cs.lineHeight,
      left: `${ir.left - pr.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)}px`,
      top: `${ir.top - pr.top}px`, height: `${ir.height}px`, bottom: 'auto',
    });
    // Each digit is its own box, which loses a fraction of a pixel per gap; spread the
    // difference over the gaps so the row is exactly as wide as the typed text.
    const probe = document.createElement('span');
    Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', font: cs.font, letterSpacing: cs.letterSpacing, fontFeatureSettings: cs.fontFeatureSettings });
    probe.textContent = text;
    document.body.appendChild(probe);
    const want = probe.getBoundingClientRect().width;
    probe.remove();
    const have = el.getBoundingClientRect().width;
    if (text.length > 1 && Math.abs(want - have) > 0.2) {
      el.style.letterSpacing = `${(parseFloat(cs.letterSpacing) || 0) + (want - have) / text.length}px`;
    }
  }, []);
  return (
    <span ref={ref} className="domino" aria-hidden="true">
      {[...text].map((ch, i) => <span key={i} style={{ animationDelay: `${start + i * STEP}ms` }}>{ch === ' ' ? '\u00a0' : ch}</span>)}
    </span>
  );
}

export function Checkout({ s }: { s: State }) {
  const q = s.quote!;
  const c = s.card;
  const busy = s.payment.status === 'processing';
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reveal, setReveal] = useState(0);
  const revealTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(revealTimer.current), []);
  const h1 = useRef<HTMLHeadingElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    h1.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 });
    // Enter once, reuse everywhere: the contact name starts as the name on the card.
    if (!getState().card.name) setState(d => { d.card.name = d.answers.contactName; });
  }, []);
  useEffect(() => { if (s.payment.status === 'failed') alertRef.current?.focus(); }, [s.payment.status, s.payment.attempts]);

  const set = (k: keyof State['card'], v: string) => {
    setState(d => { d.card[k] = v; });
    if (errors[k]) setErrors(e => ({ ...e, [k]: check({ ...c, [k]: v })[k] }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const errs = check(c);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) { document.getElementById(`card-${first}`)?.focus(); return; }
    void pay();
  };

  const applyTestCard = (num: string) => {
    setState(d => { d.card = { name: d.card.name || s.answers.contactName, number: num, expiry: TEST_CARD.expiry, cvc: TEST_CARD.cvc }; if (d.payment.status === 'failed') d.payment.status = 'idle'; });
    setErrors({});
    // The picked card's digits drop in one after another.
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setReveal(r => r + 1);
      clearTimeout(revealTimer.current);
      revealTimer.current = setTimeout(() => setReveal(0), DOMINO_MS);
    }
  };

  return (
    <FlowPage
      onSubmit={submit}
      busy={busy}
      h1Ref={h1}
      eyebrow={s.answers.businessName}
      title="Checkout"
      sub={<>Pay your first {gbp(q.monthly)} today, then {gbp(q.monthly)} on the 7th of each month.<br />{gbp(q.monthly * 12)} in total <span className="sub-small">(no hidden fees)</span></>}
      className="flow-checkout"
      foot={<>
        <button type="button" className="link-btn foot-back" onClick={() => goView('accept')} disabled={busy}><Icon.chevronLeft /> Back to review</button>
        <div className="pay-submit">
          <p className="pay-due" aria-live="polite">{busy ? 'Don’t close this page. You won’t be charged twice.' : <><span className="mono">{gbp(q.monthly)}</span> due today</>}</p>
          <button type="submit" className="btn btn-primary btn-pay" disabled={busy} aria-disabled={busy}>
            {busy ? <><Spinner /> Authorising…</> : s.payment.status === 'failed' ? <>Try again <Icon.arrowRight /></> : <>Authorise payment <Icon.arrowRight /></>}
          </button>
        </div>
      </>}
    >
        <fieldset className="pay-cards" disabled={busy}>
          <legend className="lf-label">Choose a payment method</legend>
          <div className="pay-card-grid">
            {[
              { num: TEST_CARD.success, title: 'Payment succeeds', last: TEST_CARD.success.slice(-4) },
              { num: TEST_CARD.decline, title: 'Card is declined', last: TEST_CARD.decline.slice(-4) },
            ].map(t => {
              const on = c.number === t.num;
              return (
                <button key={t.num} type="button" className={`pay-card ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => applyTestCard(t.num)}>
                  <span className="pay-card-brand" aria-hidden="true">VISA</span>
                  <span className="pay-card-num mono">•••• {t.last}</span>
                  <span className="pay-card-title">{t.title}</span>
                </button>
              );
            })}
          </div>
          <p className="test-note"><span className="test-chip">Test mode</span> No real money moves. Pick a card to fill it in, or type any test number. Expiry {TEST_CARD.expiry}, CVC {TEST_CARD.cvc}.</p>
        </fieldset>

        {s.payment.status === 'failed' && (
          <div className="pay-error" role="alert" tabIndex={-1} ref={alertRef}>
            <Icon.alert size={16} />
            {(() => {
              // What happened on the first line; what to do next on the second.
              const err = s.payment.error ?? '';
              const at = err.indexOf('Try ');
              const what = at > 0 ? err.slice(0, at).trim() : err;
              const next = at > 0 ? err.slice(at) : '';
              return <p><strong>Payment didn’t go through.</strong> {what}<br />{next ? `${next} ` : ''}Your quote and card details are kept.</p>;
            })()}
          </div>
        )}

        <fieldset className="card-fields" disabled={busy}>
          <legend className="sr-only">Card details</legend>
          <div className="row">
            <Field line id="card-number" label="Card number" hint="The 16 digits on the front" inputMode="numeric" value={c.number} onChange={e => set('number', fmtCard(e.target.value))} error={errors.number} autoComplete="cc-number" className={`mono-input${reveal ? ' is-domino' : ''}`} suffix={reveal ? <Domino key={`n${reveal}`} text={c.number} /> : undefined} />
            <Field line id="card-expiry" label="Expiry" hint="MM/YY" inputMode="numeric" value={c.expiry} onChange={e => set('expiry', fmtExp(e.target.value))} error={errors.expiry} autoComplete="cc-exp" className={reveal ? 'is-domino' : undefined} suffix={reveal ? <Domino key={`e${reveal}`} text={c.expiry} start={19 * STEP} /> : undefined} />
          </div>
          <div className="row">
            <Field line id="card-name" label="Name on card" hint="As it’s printed on the card" value={c.name} onChange={e => set('name', e.target.value)} error={errors.name} autoComplete="cc-name" />
            <Field line id="card-cvc" label="CVC" hint="The 3 digits on the back" inputMode="numeric" value={c.cvc} onChange={e => set('cvc', e.target.value.replace(/\D/g, '').slice(0, 3))} error={errors.cvc} autoComplete="cc-csc" className={reveal ? 'is-domino' : undefined} suffix={reveal ? <Domino key={`c${reveal}`} text={c.cvc} start={24 * STEP} /> : undefined} />
          </div>
        </fieldset>

    </FlowPage>
  );
}
