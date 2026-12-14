import type { Answers } from './store';
import { RATES, TODAY, gbp, longDate } from './fixtures';

export type Errors = Partial<Record<keyof Answers | 'cover', string>>;

export const TRADES = [
  { value: 'retail-bakery', label: 'Bakery', hint: 'Selling bread, cakes or pastries' },
  { value: 'cafe', label: 'Café or coffee shop', hint: 'Food and drink to eat in or take away' },
  { value: 'deli', label: 'Deli or food shop', hint: 'Groceries, cheese, cooked meats' },
  { value: 'other', label: 'Something else', hint: 'Tell us in your own words below' },
];

export const PREMISES = [
  { value: 'leased-shop', label: 'A shop I lease or rent' },
  { value: 'owned-shop', label: 'A shop I own' },
  { value: 'home', label: 'From home' },
  { value: 'mobile', label: 'A market stall or van' },
];

export const tradeLabel = (v: string) => TRADES.find(t => t.value === v)?.label;
export const premisesLabel = (v: string) => PREMISES.find(t => t.value === v)?.label;

export type StepId = 'business' | 'premises' | 'cover' | 'about' | 'check';

/** Four steps grouped by topic, then a review. `short` names the step in the eyebrow and the Continue button. */
export const STEPS: { id: StepId; label: string; short: string }[] = [
  { id: 'business', label: 'Your business', short: 'Your business' },
  { id: 'premises', label: 'Where you trade', short: 'Premises' },
  { id: 'cover', label: 'Your cover', short: 'Cover' },
  { id: 'about', label: 'About you', short: 'About you' },
  { id: 'check', label: 'Check your answers', short: 'Review' },
];

const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const digits = (v: string) => v.replace(/[,£\s]/g, '');

export function employeeError(raw: string): string | undefined {
  const v = raw.trim();
  if (v === '') return 'Enter how many people you employ.';
  if (!/^[+-]?\d*\.?\d+$/.test(v)) return 'Enter a number, like 4.'; // Number() would also accept 0x2 or 2e0
  const n = Number(v);
  if (n < 0) return 'The number of employees can’t be negative.';
  if (!Number.isInteger(n)) return 'Enter a whole number of people, like 4.';
  if (n === 0) return 'Enter at least 1. Include yourself if you’re on the payroll.';
  if (!(n in RATES)) return 'This demo can only price 2 or 4 employees.';
  return undefined;
}

export function validate(id: StepId, a: Answers): Errors {
  const e: Errors = {};
  if (id === 'business') {
    if (!a.trade) e.trade = 'Choose the option closest to your business.';
    if (a.sells.trim().length < 3) e.sells = 'Tell us what you sell, in a few words.';
    if (!a.businessName.trim()) e.businessName = 'Enter your business name.';
  }
  if (id === 'premises') {
    if (!a.premises) e.premises = 'Choose where you work from.';
    if (!a.equipmentOnSite) e.equipmentOnSite = 'Tell us where your equipment is kept.';
    if (!a.line1.trim()) e.line1 = 'Enter the first line of the address.';
    if (!a.town.trim()) e.town = 'Enter the town or city.';
    if (!a.postcode.trim()) e.postcode = 'Enter the postcode.';
    else if (!POSTCODE.test(a.postcode.trim())) e.postcode = 'Enter a UK postcode, like BS1 4QA.';
  }
  if (id === 'cover') {
    if (!a.coverPL || !a.coverEquip) e.cover = 'This demo prices both covers together. Select both to continue.';
    if (a.coverEquip) {
      const v = digits(a.equipmentAmount);
      if (!v) e.equipmentAmount = 'Enter what it would cost to replace your equipment.';
      else if (!/^\d+$/.test(v) || Number(v) <= 0) e.equipmentAmount = 'Enter an amount in whole pounds, like 15,000.';
      else if (Number(v) !== 15000) e.equipmentAmount = 'This demo can only price £15,000 of equipment cover.';
    }
  }
  if (id === 'about') {
    if (!a.contactName.trim()) e.contactName = 'Enter your full name.';
    if (!a.email.trim()) e.email = 'Enter your email address.';
    else if (!EMAIL.test(a.email.trim())) e.email = 'Enter an email address like name@example.com.';
    const y = Number(a.tradingSince);
    if (!a.tradingSince.trim()) e.tradingSince = 'Enter the year you started trading.';
    else if (!/^\d{4}$/.test(a.tradingSince.trim()) || y < 1900 || y > TODAY.getUTCFullYear()) e.tradingSince = 'Enter a year between 1900 and 2026.';
    const t = digits(a.turnover);
    if (!t) e.turnover = 'Enter your yearly turnover.';
    else if (!/^\d+$/.test(t)) e.turnover = 'Enter an amount in whole pounds, like 180,000.';
    const em = employeeError(a.employees);
    if (em) e.employees = em;
    if (!a.claims) e.claims = 'Tell us if you’ve made any claims.';
    else if (a.claims === 'some') e.claims = 'We can’t quote online with previous claims in this demo.';
    if (!a.startDate) e.startDate = 'Choose when you want cover to start.';
    else if (a.startDate < '2026-12-07') e.startDate = 'Cover can start today (7 December 2026) at the earliest.';
    else if (a.startDate !== '2026-12-07') e.startDate = 'This demo can only start cover on 7 December 2026.';
  }
  return e;
}

export function firstIncomplete(a: Answers): number {
  for (let i = 0; i < STEPS.length - 1; i++) if (Object.keys(validate(STEPS[i].id, a)).length) return i;
  return STEPS.length - 1;
}

export const money = (raw: string) => (raw && /^\d+$/.test(raw.replace(/[,£\s]/g, '')) ? gbp(Number(raw.replace(/[,£\s]/g, ''))) : raw);

// Slip lines: the single source of truth for how answers are shown everywhere.
export type Line = { key: keyof Answers | 'cover-pl' | 'cover-eq' | 'excess' | 'exclusion'; label: string; value: string | null; step: StepId };
export function slipSections(a: Answers): { title: string; lines: Line[] }[] {
  const v = (s: string) => (s.trim() ? s.trim() : null);
  return [
    { title: 'Your business', lines: [
      { key: 'trade', label: 'Activity', value: a.trade ? `${a.trade === 'other' ? 'Other' : tradeLabel(a.trade)}${a.sells.trim() ? ` · ${a.sells.trim()}` : ''}` : null, step: 'business' },
      { key: 'businessName', label: 'Name', value: v(a.businessName), step: 'business' },
      { key: 'premises', label: 'Premises', value: a.premises ? `${premisesLabel(a.premises)}${a.equipmentOnSite === 'yes' ? ', equipment on site' : a.equipmentOnSite === 'no' ? ', equipment elsewhere' : ''}` : null, step: 'premises' },
      { key: 'line1', label: 'Address', value: a.line1.trim() ? [a.line1, a.town, a.postcode.toUpperCase()].filter(x => x.trim()).join(', ') : null, step: 'premises' },
    ] },
    { title: 'Your cover', lines: [
      { key: 'cover-pl', label: 'Public liability', value: a.coverPL ? 'Up to £1,000,000' : null, step: 'cover' },
      { key: 'cover-eq', label: 'Equipment', value: a.coverEquip ? `${money(a.equipmentAmount) || '£15,000'} of cover` : null, step: 'cover' },
      { key: 'excess', label: 'Excess', value: a.coverEquip ? '£250 per equipment claim' : null, step: 'cover' },
      { key: 'exclusion', label: 'Not covered', value: a.coverEquip ? 'Stock spoilage' : null, step: 'cover' },
    ] },
    { title: 'About you', lines: [
      { key: 'contactName', label: 'Your name', value: v(a.contactName), step: 'about' },
      { key: 'email', label: 'Email', value: v(a.email), step: 'about' },
      { key: 'tradingSince', label: 'Trading since', value: v(a.tradingSince), step: 'about' },
      { key: 'turnover', label: 'Turnover', value: a.turnover.trim() ? `${money(a.turnover)} a year` : null, step: 'about' },
      { key: 'employees', label: 'Employees', value: v(a.employees), step: 'about' },
      { key: 'claims', label: 'Past claims', value: a.claims === 'none' ? 'None' : a.claims === 'some' ? 'Yes' : null, step: 'about' },
      { key: 'startDate', label: 'Cover starts', value: a.startDate ? longDate(a.startDate) : null, step: 'about' },
    ] },
  ];
}
