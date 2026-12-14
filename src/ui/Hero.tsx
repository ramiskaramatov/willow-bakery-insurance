import { useEffect, useRef, useState } from 'react';
import { Logo } from './Logo';
import { createGlassMosaic, type GlassMosaic } from './glassMosaic';

/**
 * The landing mosaic. The real Soteria mosaic stands whole from the start, printed on 30 thick
 * glass pieces. The cursor tilts and shakes it, the piece beneath lifts, and a soft gold glow
 * follows the pointer. Get a quote shatters the glass over the first question, already on its
 * ivory page underneath, so the break itself is the way in.
 *
 * The words and the button are plain page content from the start. Reduced motion, or no WebGL,
 * gets the mosaic as a still photograph and goes straight to the questions.
 */

const IMAGE = `${import.meta.env.BASE_URL}mosaic/soteria-mosaic.jpg`;
/** The roundel and her face in the photograph (fractions of the image). */
const ROUNDEL = { ix: 0.478, iy: 0.4, faceIy: 0.35 };
/** Where the roundel sits on the page: right of the words on a wide screen, centred on a narrow one. */
const focus = () => window.innerWidth > 900 ? { ...ROUNDEL, x: 0.66, y: 0.5, zoom: 1.4 } : { ...ROUNDEL, x: 0.5, y: 0.5, zoom: 1.15 };

const prefersStill = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function Hero({ onStart, onDone }: { onStart: () => void; onDone: () => void }) {
  const frameEl = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const slab = useRef<HTMLDivElement>(null);
  const glass = useRef<GlassMosaic | null>(null);
  const [still, setStill] = useState(prefersStill);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const h = host.current, sl = slab.current;
    if (still || !h || !sl) return;
    let gone = false;
    const img = new Image();
    img.decoding = 'async';
    img.src = IMAGE;
    img.decode().then(() => {
      if (gone) return;
      glass.current = createGlassMosaic(h, sl, img, focus, false);
      if (!glass.current) setStill(true);
    }, () => { if (!gone) setStill(true); });
    return () => { gone = true; glass.current?.dispose(); glass.current = null; };
  }, [still]);

  // The glow that follows the cursor over the whole landing.
  useEffect(() => {
    const el = frameEl.current;
    if (!el || still) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--gx', `${e.clientX - r.left}px`);
      el.style.setProperty('--gy', `${e.clientY - r.top}px`);
    };
    el.addEventListener('pointermove', move, { passive: true });
    return () => el.removeEventListener('pointermove', move);
  }, [still]);

  const start = async () => {
    if (leaving) return;
    setLeaving(true);
    // The first question goes in underneath at once, so the pieces fly away over it.
    window.scrollTo({ top: 0 });
    onStart();
    if (glass.current) await glass.current.shatter();
    onDone();
  };

  return (
    <section className={`hero${still ? ' is-still' : ''}${leaving ? ' is-leaving' : ''}`} aria-labelledby="hero-title" inert={leaving || undefined} aria-hidden={leaving || undefined}>
      <div ref={frameEl} className="hero-frame">
        <div ref={host} className="hero-media" />
        <div className="hero-falloff" aria-hidden="true" />
        {!still && <div className="hero-glow" aria-hidden="true" />}

        <header className="hero-nav">
          <Logo className="hero-logo" />
        </header>

        <div ref={slab} className="hero-slab" aria-hidden="true">
          {still && <img src={IMAGE} width={2400} height={1600} alt="" decoding="async" />}
        </div>

        <div className="hero-offer">
          <h1 id="hero-title" className="hero-title">Business insurance</h1>
          <p className="hero-text">Every business has its story. Our job is to protect your legacy. Whether you’re building something new, running a family business or growing an established company, we safeguard what you’ve built against unexpected costs. So you can focus on the work that matters.</p>
          <p className="hero-time">Get a tailored quote that fits your business’ needs in minutes.</p>
          <button type="button" className="hero-cta" onClick={start} aria-disabled={leaving || undefined}>
            Get a quote
            <svg width="19" height="14" viewBox="0 0 19 14" aria-hidden="true"><path d="M1 7h15.5M12.5 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>

        <div className="hero-about">
          <p>Soteria was the ancient Greek spirit of safety, deliverance and preservation.</p>
        </div>
      </div>
    </section>
  );
}
