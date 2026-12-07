// All values come from the Corgi brief (fictional exercise data).
export const TODAY = new Date('2026-12-07T09:00:00Z');

export const PREFILL = {
  businessName: 'Willow Bakery',
  activity: 'Retail bakery selling bread, cakes and pastries',
  premises: 'One leased shop with equipment kept on site',
  address: { line1: '24 Willow Lane', town: 'Bristol', postcode: 'BS1 4QA' },
  contactName: 'Alex Morgan',
  email: 'alex@willowbakery.example',
  tradingSince: '2023',
  turnover: 180000,
  claims: 'none' as const,
  startDate: '2026-12-07',
};

export const COVER = {
  publicLiabilityLimit: 1_000_000,
  equipmentCover: 15_000,
  equipmentExcess: 250,
  exclusions: ['Stock spoilage'],
};

// Only the two supplied rating responses. No formula, no invented rates.
export const RATES: Record<number, number> = { 2: 65, 4: 82 };

export const POLICY = {
  reference: 'DEMO-WB-001',
  start: '2026-12-07',
  end: '2027-12-06',
  instalments: 12,
};

export const TEST_CARD = {
  success: '4242 4242 4242 4242',
  decline: '4000 0000 0000 0002',
  expiry: '12/28',
  cvc: '123',
};

export const gbp = (n: number, dp = 0) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n);

/** A 12-month policy ends the day before the anniversary: 7 Dec 2026 runs to 6 Dec 2027. */
export const policyEnd = (startIso: string) => {
  const d = new Date(startIso + 'T12:00:00Z');
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

export const longDate = (iso: string) => !iso ? '' :
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso + 'T12:00:00Z'));
