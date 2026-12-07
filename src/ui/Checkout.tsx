import { useEffect, useRef, useState } from 'react';
import { getState, setState, type State } from '../domain/store';
import { goView, pay } from '../domain/actions';
import { gbp, TEST_CARD } from '../domain/fixtures';
import { Field, Icon, Spinner } from './kit';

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

export function Checkout({ s }: { s: State }) {
  const q = s.quote!;
  const c = s.card;
  const busy = s.payment.status === 'processing';
  const [errors, setErrors] = useState<Record<string, string>>({});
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
  };

  return (
    <div className="stage">
      <form className="question" onSubmit={submit} noValidate aria-busy={busy}>
        <button type="button" className="link-btn back" onClick={() => goView('accept')} disabled={busy}><Icon.arrowLeft /> Back</button>
        <p className="eyebrow">Payment</p>
        <h1 ref={h1} tabIndex={-1}>Pay your first {gbp(q.monthly)}</h1>
        <p className="lede">Then {gbp(q.monthly)} on the 7th of each month. {gbp(q.monthly * 12)} in total, no fees.</p>

        <div className="test-banner" role="note">
          <span className="test-chip">Test mode</span>
          <div>
            <p><strong>No real money moves.</strong> Use a test card:</p>
            <ul>
              <li><button type="button" className="link-btn inline mono" onClick={() => applyTestCard(TEST_CARD.success)} disabled={busy}>{TEST_CARD.success}</button> pays successfully</li>
              <li><button type="button" className="link-btn inline mono" onClick={() => applyTestCard(TEST_CARD.decline)} disabled={busy}>{TEST_CARD.decline}</button> is declined</li>
            </ul>
            <p className="small">Any name, expiry {TEST_CARD.expiry}, CVC {TEST_CARD.cvc}.</p>
          </div>
        </div>

        {s.payment.status === 'failed' && (
          <div className="callout callout-warn" role="alert" tabIndex={-1} ref={alertRef}>
            <Icon.alert />
            <div>
              <p><strong>Payment didn’t go through.</strong> {s.payment.error}</p>
              <p className="small">Your accepted quote of {gbp(q.monthly)} a month and your card details are kept.</p>
            </div>
          </div>
        )}

        <fieldset className="card-fields" disabled={busy}>
          <legend className="sr-only">Card details</legend>
          <Field id="card-name" label="Name on card" value={c.name} onChange={e => set('name', e.target.value)} error={errors.name} autoComplete="cc-name" />
          <Field id="card-number" label="Card number" inputMode="numeric" value={c.number} onChange={e => set('number', fmtCard(e.target.value))} error={errors.number} autoComplete="cc-number" className="mono-input" placeholder="1234 1234 1234 1234" />
          <div className="row">
            <Field id="card-expiry" label="Expiry" placeholder="MM/YY" inputMode="numeric" value={c.expiry} onChange={e => set('expiry', fmtExp(e.target.value))} error={errors.expiry} autoComplete="cc-exp" width="xs" />
            <Field id="card-cvc" label="CVC" inputMode="numeric" value={c.cvc} onChange={e => set('cvc', e.target.value.replace(/\D/g, '').slice(0, 3))} error={errors.cvc} autoComplete="cc-csc" width="xs" />
          </div>
        </fieldset>

        <div className="actions">
          <button type="submit" className="btn btn-primary btn-pay" disabled={busy} aria-disabled={busy}>
            {busy ? <><Spinner /> Processing payment…</> : s.payment.status === 'failed' ? <>Try again · pay {gbp(q.monthly)}</> : <><Icon.lock /> Pay {gbp(q.monthly)}</>}
          </button>
          <p className="muted small" aria-live="polite">{busy ? 'Don’t close this page. You won’t be charged twice.' : 'Your cover starts as soon as this payment succeeds.'}</p>
        </div>
      </form>
    </div>
  );
}
