import type { Answers } from './store';
import { RATES, TODAY, gbp, longDate, policyEnd } from './fixtures';

export type Errors = Partial<Record<keyof Answers | 'cover', string>>;

/**
 * Business activities for the type-ahead. `value` is what is saved; the first three keep the values
 * earlier builds saved. `words` are related terms, so "bak" also suggests a patisserie or a cake maker.
 * Pricing does not read the trade: this demo prices from the supplied rates only.
 */
export const TRADES: { value: string; label: string; group: string; words?: string[] }[] = [
  { value: 'retail-bakery', label: 'Bakery', group: 'Food and drink', words: ['bread', 'cakes', 'pastries', 'sourdough'] },
  { value: 'wholesale-bakery', label: 'Wholesale bakery', group: 'Food and drink', words: ['bread', 'supplier'] },
  { value: 'patisserie', label: 'Patisserie', group: 'Food and drink', words: ['bakery', 'cakes', 'pastries'] },
  { value: 'cake-maker', label: 'Cake maker', group: 'Food and drink', words: ['bakery', 'celebration cakes', 'wedding cakes'] },
  { value: 'cafe', label: 'Café or coffee shop', group: 'Food and drink', words: ['coffee', 'bakery', 'tea'] },
  { value: 'tea-room', label: 'Tea room', group: 'Food and drink', words: ['cafe', 'cakes', 'bakery'] },
  { value: 'sandwich-shop', label: 'Sandwich shop', group: 'Food and drink', words: ['bakery', 'lunch', 'takeaway'] },
  { value: 'deli', label: 'Deli or food shop', group: 'Food and drink', words: ['cheese', 'cooked meats', 'grocer'] },
  { value: 'farm-shop', label: 'Farm shop', group: 'Food and drink', words: ['grocer', 'produce'] },
  { value: 'greengrocer', label: 'Greengrocer', group: 'Food and drink', words: ['fruit', 'vegetables'] },
  { value: 'butcher', label: 'Butcher', group: 'Food and drink', words: ['meat'] },
  { value: 'fishmonger', label: 'Fishmonger', group: 'Food and drink', words: ['fish', 'seafood'] },
  { value: 'cheese-shop', label: 'Cheese shop', group: 'Food and drink', words: ['deli', 'cheesemonger'] },
  { value: 'chocolatier', label: 'Chocolatier', group: 'Food and drink', words: ['sweets', 'confectionery'] },
  { value: 'sweet-shop', label: 'Sweet shop', group: 'Food and drink', words: ['confectionery', 'chocolate'] },
  { value: 'ice-cream', label: 'Ice cream parlour', group: 'Food and drink', words: ['gelato', 'dessert'] },
  { value: 'juice-bar', label: 'Juice bar', group: 'Food and drink', words: ['smoothies', 'drinks'] },
  { value: 'restaurant', label: 'Restaurant', group: 'Food and drink', words: ['dining'] },
  { value: 'takeaway', label: 'Takeaway', group: 'Food and drink', words: ['fast food', 'delivery'] },
  { value: 'street-food', label: 'Street food or market stall', group: 'Food and drink', words: ['van', 'market', 'bakery stall'] },
  { value: 'caterer', label: 'Caterer', group: 'Food and drink', words: ['events', 'buffets', 'cakes'] },
  { value: 'wine-shop', label: 'Wine shop', group: 'Food and drink', words: ['off licence', 'drinks'] },
  { value: 'bakeware-shop', label: 'Cookware and bakeware shop', group: 'Shops', words: ['kitchen', 'baking'] },
  { value: 'bakery-supplier', label: 'Baking equipment supplier', group: 'Shops', words: ['ovens', 'mixers'] },
  { value: 'florist', label: 'Florist', group: 'Shops', words: ['flowers'] },
  { value: 'gift-shop', label: 'Gift shop', group: 'Shops', words: ['cards', 'gifts'] },
  { value: 'bookshop', label: 'Bookshop', group: 'Shops', words: ['books'] },
  { value: 'clothes-shop', label: 'Clothes shop', group: 'Shops', words: ['fashion', 'boutique'] },
  { value: 'other', label: 'Something else', group: 'Other' },
];

export const PREMISES = [
  { value: 'leased-shop', label: 'A shop I lease or rent' },
  { value: 'owned-shop', label: 'A shop I own' },
  { value: 'home', label: 'From home' },
  { value: 'mobile', label: 'A market stall or van' },
];

export const tradeLabel = (v: string) => TRADES.find(t => t.value === v)?.label;
export const premisesLabel = (v: string) => PREMISES.find(t => t.value === v)?.label;

export type StepId = 'business' | 'details' | 'cover' | 'more' | 'check';

/** The assignment's pages, in its order: four short steps, then a review. */
export const STEPS: { id: StepId; label: string; short: string }[] = [
  { id: 'business', label: 'What your business does', short: 'Activity' },
  { id: 'details', label: 'About your business', short: 'Business' },
  { id: 'cover', label: 'Your cover', short: 'Cover' },
  { id: 'more', label: 'A few more details', short: 'Details' },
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
    if (!a.trade) e.trade = 'Start typing, then choose the activity closest to your business.';
  }
  if (id === 'details') {
    if (!a.businessName.trim()) e.businessName = 'Enter your business name.';
    if (a.hasWebsite) {
      if (!a.website.trim()) e.website = 'Enter your website address, or tick that you do not have one yet.';
      else if (!/^(https?:\/\/)?[^\s.\/]+(\.[^\s.\/]+)+(\/\S*)?$/i.test(a.website.trim())) e.website = 'Enter a web address like willowbakery.co.uk.';
    }
    if (!a.line1.trim()) e.line1 = 'Enter the first line of the address.';
    if (!a.town.trim()) e.town = 'Enter the town or city.';
    if (!a.postcode.trim()) e.postcode = 'Enter the postcode.';
    else if (!POSTCODE.test(a.postcode.trim())) e.postcode = 'Enter a UK postcode, like BS1 4QA.';
    if (!a.contactName.trim()) e.contactName = 'Enter your full name.';
    if (!a.email.trim()) e.email = 'Enter your email address.';
    else if (!EMAIL.test(a.email.trim())) e.email = 'Enter an email address like name@example.com.';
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
  if (id === 'more') {
    if (!a.premises) e.premises = 'Choose where you work from.';
    if (!a.equipmentOnSite) e.equipmentOnSite = 'Tell us where your equipment is kept.';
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

/** 7 Dec 2026: short enough to keep a date range on one line. */
export const shortDate = (iso: string) => longDate(iso).replace(/^(\d+ \w{3})\w*/, '$1');

export const money = (raw: string) => (raw && /^\d+$/.test(raw.replace(/[,£\s]/g, '')) ? gbp(Number(raw.replace(/[,£\s]/g, ''))) : raw);

// Slip lines: the single source of truth for how answers are shown everywhere.
export type Line = { key: keyof Answers | 'cover-pl' | 'cover-eq' | 'excess' | 'exclusion'; label: string; value: string | null; step: StepId };
export function slipSections(a: Answers): { title: string; lines: Line[] }[] {
  const v = (s: string) => (s.trim() ? s.trim() : null);
  return [
    { title: 'Your business', lines: [
      { key: 'trade', label: 'Activity', value: a.trade ? `${a.trade === 'other' ? 'Other' : tradeLabel(a.trade)}${a.sells.trim() ? ` · ${a.sells.trim()}` : ''}` : null, step: 'business' },
      { key: 'businessName', label: 'Name', value: v(a.businessName), step: 'details' },
      { key: 'website', label: 'Website', value: a.hasWebsite ? v(a.website) : a.businessName.trim() ? 'None yet' : null, step: 'details' },
      { key: 'premises', label: 'Premises', value: a.premises ? premisesLabel(a.premises) ?? null : null, step: 'more' },
      { key: 'line1', label: 'Address', value: a.line1.trim() ? [a.line1, a.town, a.postcode.toUpperCase()].filter(x => x.trim()).join(', ') : null, step: 'details' },
      { key: 'employees', label: 'Employees', value: v(a.employees), step: 'more' },
      { key: 'tradingSince', label: 'Trading since', value: v(a.tradingSince), step: 'more' },
      { key: 'turnover', label: 'Turnover', value: a.turnover.trim() ? `${money(a.turnover)} a year` : null, step: 'more' },
      { key: 'claims', label: 'Past claims', value: a.claims === 'none' ? 'None' : a.claims === 'some' ? 'Yes' : null, step: 'more' },
    ] },
    { title: 'Your cover', lines: [
      { key: 'cover-pl', label: 'Public liability', value: a.coverPL ? 'Up to £1,000,000' : null, step: 'cover' },
      { key: 'cover-eq', label: 'Equipment', value: a.coverEquip ? `${money(a.equipmentAmount) || '£15,000'} of cover` : null, step: 'cover' },
      { key: 'excess', label: 'Excess', value: a.coverEquip ? '£250 per claim' : null, step: 'cover' },
      { key: 'exclusion', label: 'Not covered', value: a.coverEquip ? 'Stock spoilage' : null, step: 'cover' },
      { key: 'equipmentOnSite', label: 'Equipment kept', value: a.equipmentOnSite === 'yes' ? 'On site' : a.equipmentOnSite === 'no' ? 'Elsewhere' : null, step: 'more' },
      { key: 'startDate', label: 'Cover dates', value: a.startDate ? `${shortDate(a.startDate)} – ${shortDate(policyEnd(a.startDate))}` : null, step: 'more' },
    ] },
    { title: 'About you', lines: [
      { key: 'contactName', label: 'Your name', value: v(a.contactName), step: 'details' },
      { key: 'email', label: 'Email', value: v(a.email), step: 'details' },
    ] },
  ];
}
