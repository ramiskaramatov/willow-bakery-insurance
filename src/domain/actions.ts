import { getState, setState, notify, type View } from './store';
import { RATES, TODAY, POLICY, TEST_CARD, gbp } from './fixtures';
import { STEPS, validate, firstIncomplete } from './steps';

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const now = () => TODAY.toISOString();

/* ---------- navigation + browser history ---------- */
type Loc = { view: View; step: number };
const keyOf = (l: Loc) => (l.view === 'questions' ? `q${l.step}` : l.view);

function push(loc: Loc, replace = false) {
  const url = `#${keyOf(loc)}`;
  if (replace) history.replaceState(loc, '', url);
  else if (location.hash !== url) history.pushState(loc, '', url);
}

const VIEWS: readonly View[] = ['home', 'questions', 'generating', 'quote', 'accept', 'checkout', 'done'];
function isLoc(v: unknown): v is Loc {
  const l = v as Loc | null;
  return !!l && typeof l === 'object' && VIEWS.includes(l.view) && Number.isInteger(l.step) && l.step >= 0;
}

let historyReady = false;
export function initHistory() {
  if (historyReady) return;
  historyReady = true;
  const s = getState();
  push({ view: s.view, step: s.step }, true);
  window.addEventListener('popstate', e => {
    const loc = isLoc(e.state) ? e.state : null;
    const s = getState();
    if (!loc) return;
    // Never travel back into a transient or finished state.
    if (s.view === 'done' || s.view === 'generating' || loc.view === 'generating' || s.payment.status === 'processing') { push({ view: s.view, step: s.step }); return; }
    // Only travel to a screen the saved state can still show. Older entries (from before
    // "Start a new quote", say) would otherwise open a quote or policy that no longer exists.
    const stay = () => push({ view: s.view, step: s.step }, true);
    if (loc.view === 'questions') {
      if (s.quote) { stay(); return; } // answers are edited from the quote once it exists
      setState(d => { d.view = 'questions'; d.step = Math.min(loc.step, d.maxStep); d.returnToCheck = false; });
      return;
    }
    if (loc.view === 'checkout' && s.quote && !s.policy && !canCheckout()) { setState(d => { d.view = 'quote'; }); push({ view: 'quote', step: s.step }, true); return; }
    const ok = loc.view === 'home' ? hasProgress(s)
      : loc.view === 'quote' ? !!s.quote && !s.policy
      : loc.view === 'accept' ? !!s.quote && s.quoteStatus === 'current' && !s.policy
      : loc.view === 'checkout' ? canCheckout() && !s.policy
      : loc.view === 'done' ? !!s.policy
      : false;
    if (!ok) { stay(); return; }
    setState(d => { d.view = loc.view; });
  });
}

/* ---------- the start screen (Corgi logo) ---------- */
export const hasProgress = (s = getState()) =>
  s.view !== 'questions' || s.step > 0 || !!s.quote || Object.values(s.answers).some(v => v !== '' && v !== false);

/** The logo is locked while something is in flight, like the Back button. */
export const homeLocked = (s = getState()) => s.view === 'generating' || s.payment.status === 'processing';

export function goHome() {
  const s = getState();
  if (homeLocked(s) || s.view === 'home') return;
  if (!hasProgress(s)) { goStep(0); return; } // nothing saved yet: question 1 is the start
  setState(d => { d.returnTo = { view: d.view, step: d.step }; d.view = 'home'; d.resumed = false; d.notice = null; });
  push({ view: 'home', step: s.step });
}

export function continueQuote() {
  const s = getState();
  const to = s.returnTo ?? { view: s.policy ? 'done' : s.quote ? 'quote' : 'questions', step: s.step };
  // Re-check the gates: never resume straight into a step that's no longer allowed.
  let view = to.view;
  if (view === 'checkout' && !canCheckout()) view = 'quote';
  if (view === 'accept' && s.quoteStatus !== 'current') view = 'quote';
  if (view === 'home' || view === 'generating') view = s.policy ? 'done' : s.quote ? 'quote' : 'questions';
  if (view === 'questions') { setState(d => { d.returnTo = null; }); goStep(Math.min(to.step, s.maxStep)); return; }
  setState(d => { d.returnTo = null; d.view = view; });
  push({ view, step: s.step });
}

/** Safety net: if the saved view needs a quote or policy that isn't there, go to the next unfinished question. */
export function repairView() {
  const s = getState();
  const missing = (['quote', 'accept', 'checkout'].includes(s.view) && !s.quote) || (s.view === 'done' && !s.policy) || (s.view === 'home' && !hasProgress({ ...s, view: 'questions' }));
  if (!missing) return;
  const step = Math.min(firstIncomplete(s.answers), Math.max(s.maxStep, 0));
  setState(d => { d.view = 'questions'; d.step = step; d.returnTo = null; });
  push({ view: 'questions', step }, true);
}

export function goView(view: View) {
  setState(d => { d.view = view; if (view !== 'quote') d.notice = null; });
  const s = getState();
  push({ view, step: s.step });
}

export function goStep(step: number, opts: { fromCheck?: boolean } = {}) {
  setState(d => {
    d.view = 'questions';
    d.step = step;
    d.maxStep = Math.max(d.maxStep, step);
    if (opts.fromCheck) d.returnToCheck = true;
  });
  push({ view: 'questions', step });
}

/** Validates the current step; returns errors (empty object = moved on). */
export function next() {
  const s = getState();
  const id = STEPS[s.step].id;
  const errors = validate(id, s.answers);
  if (Object.keys(errors).length) return errors;
  const target = s.returnToCheck ? STEPS.length - 1 : s.step + 1;
  setState(d => { d.returnToCheck = false; });
  goStep(target);
  return {};
}

export function back() {
  const s = getState();
  if (s.step > 0) goStep(s.step - 1);
}

/* ---------- quote generation ---------- */
const answersKey = () => JSON.stringify(getState().answers);

export async function generateQuote() {
  const s = getState();
  if (s.generation.status === 'running') return; // double click / double submit guard
  for (const st of STEPS.slice(0, -1)) {
    if (Object.keys(validate(st.id, s.answers)).length) { goStep(STEPS.indexOf(st)); return; }
  }
  const requestKey = answersKey();
  setState(d => { d.generation = { status: 'running', requestKey }; d.view = 'generating'; });
  push({ view: 'generating', step: s.step }, true);
  await wait(3200);
  const cur = getState();
  if (cur.generation.requestKey !== requestKey || cur.view !== 'generating') return; // reset mid-flight
  if (cur.demo.failGenerate) {
    setState(d => { d.demo.failGenerate = false; d.generation = { status: 'failed', requestKey }; });
    return;
  }
  const employees = Number(cur.answers.employees);
  const id = `Q-${employees}-${requestKey.length.toString(36)}`;
  setState(d => {
    // Idempotent: the same completed application never creates a second quote.
    if (!d.ledger.quotes.includes(id)) d.ledger.quotes.push(id);
    d.quote = { id, employees, monthly: RATES[employees], createdAt: now() };
    d.previous = null;
    d.quoteStatus = 'current';
    d.generation = { status: 'idle' };
    d.view = 'quote';
  });
  push({ view: 'quote', step: getState().step }, true);
}

export function cancelGeneration() {
  setState(d => { d.generation = { status: 'idle' }; d.view = 'questions'; d.step = STEPS.length - 1; });
  push({ view: 'questions', step: STEPS.length - 1 }, true);
}

/* ---------- correcting answers after the quote ---------- */
export async function changeEmployees(n: number) {
  const s = getState();
  if (!s.quote || s.quoteStatus === 'recalculating') return;
  if (n === s.quote.employees && s.quoteStatus === 'current') return;
  const hadAcceptance = !!s.accepted;
  setState(d => {
    d.answers.employees = String(n);
    d.pendingEmployees = n;
    d.quoteStatus = 'recalculating';
    d.accepted = null;
    if (d.payment.status === 'failed') d.payment = { status: 'idle', attempts: d.payment.attempts };
    if (d.view === 'accept' || d.view === 'checkout') d.view = 'quote';
  });
  if (location.hash !== '#quote') push({ view: 'quote', step: getState().step }, true);
  if (hadAcceptance) notify('warn', 'You changed your answers, so your earlier acceptance was cleared. Review the new price before you accept again.');
  await recalc();
}

let recalcRun = 0;
export async function recalc() {
  const s = getState();
  const n = s.pendingEmployees;
  if (n == null) return;
  const run = ++recalcRun; // a later call (a double click on retry) supersedes this one
  setState(d => { d.quoteStatus = 'recalculating'; });
  await wait(2400);
  const cur = getState();
  if (run !== recalcRun || cur.pendingEmployees !== n) return;
  if (cur.demo.failRecalc) {
    setState(d => { d.demo.failRecalc = false; d.quoteStatus = 'stale'; });
    return;
  }
  setState(d => {
    const id = `Q-${n}-r`;
    if (!d.ledger.quotes.includes(id)) d.ledger.quotes.push(id);
    if (d.quote && d.quote.employees !== n) d.previous = d.quote;
    d.quote = { id, employees: n, monthly: RATES[n], createdAt: now() };
    d.pendingEmployees = null;
    d.quoteStatus = 'current';
  });
  const q = getState();
  if (q.previous) notify('success', `Quote updated to ${gbp(q.quote!.monthly)} a month.`);
}

/** Abandon a correction that couldn't be priced: back to the last good quote. */
export function undoChange() {
  setState(d => {
    if (!d.quote) return;
    d.answers.employees = String(d.quote.employees);
    d.pendingEmployees = null;
    d.quoteStatus = 'current';
  });
}

/* ---------- acceptance + payment ---------- */
export function setAccepted(on: boolean) {
  setState(d => { d.accepted = on && d.quote && d.quoteStatus === 'current' ? { quoteId: d.quote.id, at: now() } : null; });
}

export function canCheckout() {
  const s = getState();
  return !!(s.quote && s.quoteStatus === 'current' && s.accepted?.quoteId === s.quote.id);
}

export async function pay() {
  const s = getState();
  if (s.payment.status === 'processing' || s.payment.status === 'paid') return; // no double charge
  if (!canCheckout()) { goView('quote'); return; }
  const quote = s.quote!;
  setState(d => { d.payment = { status: 'processing', attempts: d.payment.attempts + 1 }; });
  await wait(2600);
  const cur = getState();
  if (cur.payment.status !== 'processing') return;
  if (cur.quote?.id !== quote.id || !canCheckout()) {
    // The quote changed while the payment was in flight: never charge for a quote the customer no longer has.
    setState(d => { d.payment = { status: 'failed', attempts: d.payment.attempts, error: 'Your quote changed before the payment finished, so nothing was taken. Review and accept the new price first.' }; });
    if (getState().view === 'checkout') goView('quote');
    return;
  }
  const declined = cur.card.number.replace(/\s/g, '') === TEST_CARD.decline.replace(/\s/g, '');
  if (cur.demo.failPayment || declined) {
    setState(d => {
      d.demo.failPayment = false;
      d.payment = { status: 'failed', attempts: d.payment.attempts, error: declined
        ? 'Your bank declined this card. No money was taken. Try a different card, or use the test card that succeeds.'
        : 'We couldn’t reach the payment provider. No money was taken. Your details are kept, so you can try again.' };
    });
    return;
  }
  setState(d => {
    const charge = `CH-${quote.id}`;
    if (!d.ledger.charges.includes(charge)) d.ledger.charges.push(charge);
    if (!d.ledger.policies.includes(POLICY.reference)) d.ledger.policies.push(POLICY.reference);
    d.policy = d.policy ?? { reference: POLICY.reference, quoteId: quote.id, paidAt: now(), receipt: 'RCPT-WB-0001', cardLast4: d.card.number.replace(/\s/g, '').slice(-4) };
    d.payment = { status: 'paid', attempts: d.payment.attempts };
    d.card = { name: d.card.name, number: '', expiry: '', cvc: '' }; // no longer needed once paid
    d.view = 'done';
    d.notice = null;
  });
  push({ view: 'done', step: getState().step }, true);
}
