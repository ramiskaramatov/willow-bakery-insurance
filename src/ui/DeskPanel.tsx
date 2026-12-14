import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { State } from '../domain/store';
import { goHome, homeLocked } from '../domain/actions';
import { premisesLabel, tradeLabel } from '../domain/steps';
import { COVER, POLICY, gbp, longDate, policyEnd } from '../domain/fixtures';
import { Logo } from './Logo';
import { PriceBlock } from './Slip';
import { Icon } from './kit';

const IMAGE = `${import.meta.env.BASE_URL}mosaic/soteria-mosaic.jpg`;
/** The roundel in the photograph: the centre of the checkered ring (x, y as fractions of the image)
 *  and the ring's outer radius as a fraction of the image width, measured on the 2400×1600 file. */
const ROUNDEL = { ix: 0.485, iy: 0.458, r: 0.25 };
/** How far the roundel and card sit below the panel's middle, and how snugly the ring frames the card. */
const DROP = 18;
/** The photograph sits this much lower again, so the pale inner ring hides under the card's top edge. */
const IMG_DROP = 16;
const ZOOM_OUT = 0.94;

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
  const card = useRef<HTMLElement>(null);
  useCentredRoundel(art, img, card);

  const title = s.policy ? 'Your policy' : q ? 'Your quote' : 'Your cover so far';
  // The reference sits in the header (not a new row), so the card keeps the same size on every page.
  const status = s.policy ? `Active · ${POLICY.reference}`
    : voided ? 'Acceptance cancelled'
    : !q ? null
    : s.quoteStatus === 'stale' ? 'Price out of date'
    : s.quoteStatus === 'recalculating' ? 'Repricing'
    : s.accepted ? 'Accepted' : 'Quoted';

  const business = a.businessName.trim() ? `${a.businessName.trim()}${a.trade && a.trade !== 'other' ? ` · ${tradeLabel(a.trade)?.toLowerCase()}` : ''}` : null;
  const premises = a.premises ? `${premisesLabel(a.premises)}${a.town.trim() ? `, ${a.town.trim()}` : ''}` : null;
  const chose = a.coverPL || a.coverEquip;
  const canEditEmployees = !!q && !s.policy && (s.view === 'quote' || s.view === 'accept') && s.quoteStatus !== 'recalculating';
  const start = s.policy ? POLICY.start : a.startDate;
  const end = s.policy ? POLICY.end : a.startDate ? policyEnd(a.startDate) : '';

  type Row = { label: string; value: string | null; edit?: boolean };
  const groups: { title: string; rows: Row[] }[] = [
    { title: 'Business', rows: [
      { label: 'Name', value: business },
      { label: 'Premises', value: premises },
      { label: 'Equipment kept', value: a.equipmentOnSite === 'yes' ? 'On the premises' : a.equipmentOnSite === 'no' ? 'Somewhere else' : null },
    ] },
    { title: 'Cover', rows: [
      { label: 'Public liability', value: a.coverPL ? `Up to ${gbp(COVER.publicLiabilityLimit)}` : chose ? 'Not included' : null },
      { label: 'Equipment', value: a.coverEquip ? `${gbp(COVER.equipmentCover)}, ${gbp(COVER.equipmentExcess)} excess` : chose ? 'Not included' : null },
      { label: 'Not covered', value: chose ? COVER.exclusions.join(', ') : null },
    ] },
    { title: 'Policy', rows: [
      { label: 'Employees', value: a.employees.trim() || null, edit: canEditEmployees },
      { label: 'Starts', value: start ? longDate(start) : null },
      { label: 'Ends', value: end ? longDate(end) : null },
    ] },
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

      <section ref={card} className="desk-card" aria-labelledby="desk-card-title">
        <div className="desk-card-head">
          <h2 id="desk-card-title">{title}</h2>
          {status && <span className={`desk-status ${voided || s.quoteStatus === 'stale' ? 'is-warn' : ''}`}>{status}</span>}
        </div>
        {groups.map(g => (
          <div key={g.title} className="desk-group">
            <h3>{g.title}</h3>
            <dl className="desk-rows">
              {g.rows.map(r => (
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
          </div>
        ))}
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

/**
 * Cover the panel with the photograph so the roundel's centre is the panel's centre (where the card is
 * centred too), scaled up when needed so the whole card, corners included, sits inside the checkered ring.
 */
function useCentredRoundel(box: React.RefObject<HTMLElement | null>, image: React.RefObject<HTMLImageElement | null>, card: React.RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = box.current, im = image.current, cd = card.current;
    if (!el || !im) return;
    const place = () => {
      const nw = im.naturalWidth, nh = im.naturalHeight, cw = el.clientWidth, ch = el.clientHeight;
      if (!nw || !nh || !cw || !ch) return;
      const { ix, iy, r } = ROUNDEL;
      const shown = !!(cd && cd.offsetWidth);
      // The roundel and the card sit a little below the panel's middle, clear of the logo.
      const dy = shown ? DROP + IMG_DROP : 0, cy = ch / 2 + dy;
      const cover = Math.max(cw / (2 * ix), cw / (2 * (1 - ix)), (cy / iy) * nw / nh, ((ch - cy) / (1 - iy)) * nw / nh);
      // The ring frames the card: its radius about the card's half-diagonal, so a little more of the mosaic shows.
      const fit = shown ? (Math.hypot(cd!.offsetWidth / 2, cd!.offsetHeight / 2) * ZOOM_OUT) / r : 0;
      const w = Math.max(cover, fit);
      const h = w * nh / nw;
      Object.assign(im.style, { width: `${w}px`, height: `${h}px`, left: `${cw / 2 - w * ix}px`, top: `${cy - h * iy}px` });
    };
    place();
    im.addEventListener('load', place);
    const ro = new ResizeObserver(place);
    ro.observe(el);
    if (cd) ro.observe(cd);
    return () => { im.removeEventListener('load', place); ro.disconnect(); };
  }, [box, image, card]);
}
