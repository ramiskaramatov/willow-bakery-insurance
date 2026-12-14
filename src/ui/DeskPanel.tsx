import { useEffect, useRef, useState } from 'react';
import { useStore, getSavedAt, type State } from '../domain/store';
import { goHome, homeLocked } from '../domain/actions';
import { premisesLabel, tradeLabel } from '../domain/steps';
import { POLICY, longDate } from '../domain/fixtures';
import { Logo } from './Logo';
import { PriceBlock } from './Slip';
import { Icon } from './kit';

const IMAGE = `${import.meta.env.BASE_URL}mosaic/soteria-mosaic.jpg`;

/**
 * The left half of the desk: the Soteria mosaic, the mark, and a short summary of the cover
 * with its monthly price. It replaces the long printed slip: five lines, not fifteen.
 */
export function DeskPanel({ s, onEdit }: { s: State; onEdit: () => void }) {
  const locked = homeLocked(s);
  const a = s.answers;
  const q = s.quote;
  const voided = useVoided(s);

  const title = s.policy ? 'Your policy' : q ? 'Your quote' : 'Your cover so far';
  const status = s.policy ? 'Active'
    : voided ? 'Acceptance cancelled'
    : !q ? null
    : s.quoteStatus === 'stale' ? 'Price out of date'
    : s.quoteStatus === 'recalculating' ? 'Repricing'
    : s.accepted ? 'Accepted' : 'Quoted';

  const business = a.businessName.trim() ? `${a.businessName.trim()}${a.trade && a.trade !== 'other' ? ` · ${tradeLabel(a.trade)?.toLowerCase()}` : ''}` : null;
  const premises = a.premises ? `${premisesLabel(a.premises)}${a.town.trim() ? `, ${a.town.trim()}` : ''}` : null;
  const cover = a.coverPL && a.coverEquip ? 'Liability and equipment' : a.coverPL ? 'Public liability' : a.coverEquip ? 'Equipment' : null;
  const canEditEmployees = !!q && !s.policy && (s.view === 'quote' || s.view === 'accept') && s.quoteStatus !== 'recalculating';

  const rows: { label: string; value: string | null; edit?: boolean }[] = s.policy
    ? [
      { label: 'Reference', value: POLICY.reference },
      { label: 'Business', value: business },
      { label: 'Cover', value: cover },
      { label: 'Runs', value: `${longDate(POLICY.start)} to ${longDate(POLICY.end)}` },
    ]
    : [
      { label: 'Business', value: business },
      { label: 'Premises', value: premises },
      { label: 'Cover', value: cover },
      { label: 'Employees', value: a.employees.trim() || null, edit: canEditEmployees },
      { label: 'Starts', value: a.startDate ? longDate(a.startDate) : null },
    ];

  return (
    <aside className="desk-art" aria-label="Your cover summary">
      <img className="desk-art-img" src={IMAGE} alt="" decoding="async" />
      <div className="desk-art-top">
        <button type="button" className="topbar-home desk-home" onClick={goHome} aria-disabled={locked || undefined} aria-label={locked ? 'Soteria home (available when this finishes)' : 'Soteria home'} title={locked ? 'Available when this finishes' : undefined}>
          <Logo />
        </button>
        <SaveStatus />
      </div>

      <section className="desk-card" aria-labelledby="desk-card-title">
        <div className="desk-card-head">
          <h2 id="desk-card-title">{title}</h2>
          {status && <span className={`desk-status ${voided || s.quoteStatus === 'stale' ? 'is-warn' : ''}`}>{status}</span>}
        </div>
        <dl className="desk-rows">
          {rows.map(r => (
            <div key={r.label} className="desk-row">
              <dt>{r.label}</dt>
              <dd className={r.value ? '' : 'is-empty'}>
                {r.edit ? (
                  <button type="button" className="desk-edit" onClick={onEdit}>{r.value}<Icon.pencil /><span className="sr-only"> Change employees</span></button>
                ) : r.value ?? 'Not yet'}
              </dd>
            </div>
          ))}
        </dl>
        <div className="desk-price"><PriceBlock s={s} /></div>
      </section>
    </aside>
  );
}

/** True for a moment after an edit clears an acceptance, so the summary can say so. */
function useVoided(s: State) {
  const [voided, setVoided] = useState(false);
  const prev = useRef(s.accepted);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (prev.current && !s.accepted && s.quote) {
      setVoided(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setVoided(false), 4000);
    }
    if (s.accepted || s.policy) { clearTimeout(timer.current); setVoided(false); }
    prev.current = s.accepted;
  }, [s.accepted, s.quote, s.policy]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return voided;
}

/** "Saved in this browser" shows for a moment after each save, then folds down to its check.
 *  The words stay in the DOM for screen readers, and come back on hover. */
function SaveStatus() {
  useStore(); // re-render on every save so a new savedAt is seen
  const savedAt = getSavedAt();
  const [hiddenFor, setHiddenFor] = useState(-1);
  const shown = hiddenFor !== savedAt;
  useEffect(() => {
    const t = window.setTimeout(() => setHiddenFor(savedAt), 2500);
    return () => window.clearTimeout(t);
  }, [savedAt]);
  return (
    <span className="topbar-save" data-shown={shown || undefined}>
      <span className="topbar-save-text">Saved in this browser</span>
      <Icon.check size={18} />
    </span>
  );
}
