import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { goHome, homeLocked } from '../domain/actions';
import { premisesLabel, tradeLabel } from '../domain/steps';
import { POLICY, longDate } from '../domain/fixtures';
import { Logo } from './Logo';
import { PriceBlock } from './Slip';
import { Icon } from './kit';

const IMAGE = `${import.meta.env.BASE_URL}mosaic/soteria-mosaic.jpg`;
/** The roundel in the photograph (x, y as fractions of the image), the same point the landing centres on. */
const ROUNDEL = { ix: 0.478, iy: 0.4 };

/**
 * The left half of the desk: the Soteria mosaic, the mark, and a short summary of the cover
 * with its monthly price. It replaces the long printed slip: five lines, not fifteen.
 */
export function DeskPanel({ s, onEdit }: { s: State; onEdit: () => void }) {
  const locked = homeLocked(s);
  const a = s.answers;
  const q = s.quote;
  const voided = useVoided(s);
  const art = useRef<HTMLElement>(null);
  const img = useRef<HTMLImageElement>(null);
  useCentredRoundel(art, img);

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
    <aside ref={art} className="desk-art" aria-label="Your cover summary">
      <img ref={img} className="desk-art-img" src={IMAGE} alt="" decoding="async" />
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

/** A quiet check that the answers are kept. The words show on hover and are always there for screen readers,
 *  but no longer pop up on every step. */
function SaveStatus() {
  return (
    <span className="topbar-save" title="Saved in this browser">
      <span className="topbar-save-text">Saved in this browser</span>
      <Icon.check size={18} />
    </span>
  );
}

/** Cover the panel with the photograph, scaled just enough that the roundel sits in its exact centre. */
function useCentredRoundel(box: React.RefObject<HTMLElement | null>, image: React.RefObject<HTMLImageElement | null>) {
  useLayoutEffect(() => {
    const el = box.current, im = image.current;
    if (!el || !im) return;
    const place = () => {
      const nw = im.naturalWidth, nh = im.naturalHeight, cw = el.clientWidth, ch = el.clientHeight;
      if (!nw || !nh || !cw || !ch) return;
      const { ix, iy } = ROUNDEL;
      const w = Math.max(cw, ch * nw / nh, cw / (2 * ix), cw / (2 * (1 - ix)), (ch / (2 * iy)) * nw / nh, (ch / (2 * (1 - iy))) * nw / nh);
      const h = w * nh / nw;
      Object.assign(im.style, { width: `${w}px`, height: `${h}px`, left: `${cw / 2 - w * ix}px`, top: `${ch / 2 - h * iy}px` });
    };
    place();
    im.addEventListener('load', place);
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => { im.removeEventListener('load', place); ro.disconnect(); };
  }, [box, image]);
}
