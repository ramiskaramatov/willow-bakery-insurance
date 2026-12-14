import { useSyncExternalStore } from 'react';
import { PREFILL } from './fixtures';
import { STEPS } from './steps';

export type Answers = {
  trade: string;
  sells: string;
  businessName: string;
  /** False until they say they have a site: "My business does not have a website yet" is ticked by default. */
  hasWebsite: boolean;
  website: string;
  premises: string;
  equipmentOnSite: '' | 'yes' | 'no';
  line1: string;
  town: string;
  postcode: string;
  contactName: string;
  email: string;
  coverPL: boolean;
  coverEquip: boolean;
  equipmentAmount: string;
  tradingSince: string;
  turnover: string;
  employees: string;
  claims: '' | 'none' | 'some';
  startDate: string;
};

export type Quote = { id: string; employees: number; monthly: number; createdAt: string };
export type View = 'home' | 'questions' | 'generating' | 'quote' | 'accept' | 'checkout' | 'done';

export type Card = { name: string; number: string; expiry: string; cvc: string };

export type State = {
  version: 1;
  view: View;
  step: number;
  maxStep: number;
  returnToCheck: boolean;
  answers: Answers;
  generation: { status: 'idle' | 'running' | 'failed'; requestKey?: string };
  quote: Quote | null;
  previous: Quote | null;
  quoteStatus: 'current' | 'recalculating' | 'stale';
  pendingEmployees: number | null;
  accepted: { quoteId: string; at: string } | null;
  card: Card;
  payment: { status: 'idle' | 'processing' | 'failed' | 'paid'; error?: string; attempts: number };
  policy: { reference: string; quoteId: string; paidAt: string; receipt: string; cardLast4?: string } | null;
  ledger: { quotes: string[]; charges: string[]; policies: string[] };
  demo: { failGenerate: boolean; failRecalc: boolean; failPayment: boolean };
  notice: { id: number; tone: 'info' | 'warn' | 'success'; text: string } | null;
  resumed: boolean;
  /** Where "Continue your quote" on the start screen returns to. */
  returnTo: { view: View; step: number } | null;
};

export const emptyAnswers: Answers = {
  trade: '', sells: '', businessName: '', hasWebsite: false, website: '', premises: '', equipmentOnSite: '',
  line1: '', town: '', postcode: '', contactName: '', email: '',
  coverPL: false, coverEquip: false, equipmentAmount: '',
  tradingSince: '', turnover: '', employees: '', claims: '', startDate: '',
};

export const exampleAnswers: Answers = {
  trade: 'retail-bakery',
  sells: 'Bread, cakes and pastries',
  businessName: PREFILL.businessName,
  hasWebsite: false,
  website: '',
  premises: 'leased-shop',
  equipmentOnSite: 'yes',
  line1: PREFILL.address.line1,
  town: PREFILL.address.town,
  postcode: PREFILL.address.postcode,
  contactName: PREFILL.contactName,
  email: PREFILL.email,
  coverPL: true,
  coverEquip: true,
  equipmentAmount: '15000',
  tradingSince: PREFILL.tradingSince,
  turnover: String(PREFILL.turnover),
  employees: '2',
  claims: 'none',
  startDate: PREFILL.startDate,
};

const fresh = (): State => ({
  version: 1,
  view: 'questions',
  step: 0,
  maxStep: 0,
  returnToCheck: false,
  answers: { ...emptyAnswers },
  generation: { status: 'idle' },
  quote: null,
  previous: null,
  quoteStatus: 'current',
  pendingEmployees: null,
  accepted: null,
  card: { name: '', number: '', expiry: '', cvc: '' },
  payment: { status: 'idle', attempts: 0 },
  policy: null,
  ledger: { quotes: [], charges: [], policies: [] },
  demo: { failGenerate: false, failRecalc: false, failPayment: false },
  notice: null,
  resumed: false,
  returnTo: null,
});

const KEY = 'willow-quote:v1';

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const p = JSON.parse(raw) as Partial<State>;
    const base = fresh();
    const views: View[] = ['home', 'questions', 'generating', 'quote', 'accept', 'checkout', 'done'];
    if (!p || typeof p !== 'object' || p.version !== base.version || !views.includes(p.view as View)) throw new Error('unrecognised saved state');
    // Merge nested objects too, so a blob from an older build never leaves a field undefined.
    const s: State = {
      ...base, ...p,
      answers: { ...base.answers, ...p.answers },
      card: { ...base.card, ...p.card },
      payment: { ...base.payment, ...p.payment },
      ledger: { ...base.ledger, ...p.ledger },
      demo: { ...base.demo, ...p.demo },
    };
    const last = STEPS.length - 1;
    const clamp = (n: unknown) => (Number.isInteger(n) ? Math.min(Math.max(n as number, 0), last) : 0);
    s.maxStep = clamp(s.maxStep);
    s.step = Math.min(clamp(s.step), s.maxStep);
    // Anything that was in flight when the tab closed is settled safely.
    if (s.view === 'generating') { s.view = 'questions'; s.generation = { status: 'idle' }; }
    if (s.quoteStatus === 'recalculating') s.quoteStatus = 'stale';
    if (s.payment.status === 'processing') s.payment = { ...s.payment, status: 'idle' };
    s.notice = null;
    s.card = { ...s.card, number: '', expiry: '', cvc: '' }; // scrub anything saved by an older version
    const started = s.view !== 'questions' || s.step > 0 || Object.values(s.answers).some(v => v !== '' && v !== false);
    s.resumed = started && s.view !== 'done' && s.view !== 'home';
    return s;
  } catch {
    try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
    return fresh();
  }
}

let state: State = typeof window === 'undefined' ? fresh() : load();
const listeners = new Set<() => void>();
let savedAt = Date.now();

/** Card number, expiry and CVC stay in memory for the retry flow and are never written to storage. */
function persistable(s: State): State {
  return { ...s, card: { name: s.card.name, number: '', expiry: '', cvc: '' } };
}

export function getState() { return state; }
export function getSavedAt() { return savedAt; }

export function setState(fn: (s: State) => State | void) {
  const draft = structuredClone(state);
  const next = fn(draft) ?? draft;
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(persistable(state))); savedAt = Date.now(); } catch { /* storage full or blocked */ }
  listeners.forEach(l => l());
}

export function resetAll() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked: the in-memory reset below still works */ }
  state = fresh();
  listeners.forEach(l => l());
}

export function notify(tone: 'info' | 'warn' | 'success', text: string) {
  setState(s => { s.notice = { id: Date.now(), tone, text }; });
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}
