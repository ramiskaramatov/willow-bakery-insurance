import { useEffect, useRef, useState } from 'react';
import { Logo } from './Logo';
import { createMosaic, type Mosaic } from './mosaic';

/**
 * The landing mosaic. On arrival the real Soteria mosaic comes in as thousands of small,
 * uneven tesserae, glinting like cut glass; scrolling lays them into the finished floor,
 * and scrolling back lifts them again. Once the floor is laid, the offer appears beside her.
 *
 * The words and the button are in the page from the start (screen readers and keyboard users
 * never wait; focusing the button reveals it). Reduced motion, or no WebGL, gets the finished
 * mosaic as a still with the offer showing. Get a quote hands over to the first question.
 */

const IMAGE = `${import.meta.env.BASE_URL}mosaic/soteria-mosaic.jpg`;

/** Share of the scroll that lays the floor; the rest holds on the finished mosaic while the offer settles. */
const LAY_END = 0.82;
const OFFER_FROM = 0.7;
const INTRO_MS = 2600;
/** The roundel in the photograph (x, y as fractions of the image). */
const ROUNDEL = { ix: 0.478, iy: 0.4 };

const prefersStill = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function Hero({ onStart }: { onStart: () => void }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [still, setStill] = useState(prefersStill);

  useEffect(() => {
    const el = section.current, cv = canvas.current;
    if (still || !el || !cv) return;
    let raf = 0, mosaic: Mosaic | null = null, t0 = 0, intro = 0, assemble = 0, shown = -1, cueShown = -1, gone = false;

    // On a wide screen she sits to the right of the words; on a narrow one, centred above them.
    const focus = () => window.innerWidth > 900 ? { ...ROUNDEL, x: 0.64, y: 0.5, zoom: 1.22 } : { ...ROUNDEL, x: 0.5, y: 0.47, zoom: 1.1 };

    const frame = (now: number) => {
      raf = 0;
      const range = el.offsetHeight - window.innerHeight;
      const p = range > 0 ? clamp(-el.getBoundingClientRect().top / range) : 1;
      assemble = clamp(p / LAY_END);
      if (mosaic) {
        if (!t0) t0 = now;
        intro = clamp((now - t0) / INTRO_MS);
        mosaic.draw(1 - Math.pow(1 - intro, 3), assemble);
        if (intro < 1) tick();
      }
      const offer = clamp((p - OFFER_FROM) / (1 - OFFER_FROM - 0.06));
      const cue = clamp(1 - p / 0.06);
      if (Math.abs(offer - shown) > 0.002 || Math.abs(cue - cueShown) > 0.002) {
        el.style.setProperty('--offer', offer.toFixed(3));
        el.style.setProperty('--cue', cue.toFixed(3));
        shown = offer; cueShown = cue;
      }
    };
    const tick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const img = new Image();
    img.decoding = 'async';
    img.src = IMAGE;
    img.decode().then(() => {
      if (gone) return;
      mosaic = createMosaic(cv, img, focus);
      if (!mosaic) setStill(true); else tick();
    }, () => { if (!gone) setStill(true); });

    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', tick);
      window.removeEventListener('resize', tick);
      mosaic?.dispose();
    };
  }, [still]);

  const start = () => {
    window.scrollTo({ top: 0 });
    onStart();
  };

  return (
    <section ref={section} className={`hero${still ? ' is-still' : ''}`} aria-labelledby="hero-title">
      <div className="hero-frame">
        <div className="hero-media">
          {still ? (
            <img src={IMAGE} width={2400} height={1600} alt="" decoding="async" />
          ) : (
            <canvas ref={canvas} aria-hidden="true" />
          )}
          <div className="hero-falloff" aria-hidden="true" />
        </div>

        <header className="hero-nav">
          <Logo className="hero-logo" />
        </header>

        <div className="hero-offer">
          <h1 id="hero-title" className="hero-title">Business insurance</h1>
          <p className="hero-text">Every business has its own story. Whether you’re running a creative studio, owning a bakery shop or working independently, the right insurance can help protect your business against unexpected costs, leaving you free to focus on your work.</p>
          <p className="hero-time">Get a tailored quote that fits your business’ needs in minutes.</p>
          <button type="button" className="hero-cta" onClick={start}>
            Get a quote
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h9.5M7.5 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>

        {!still && (
          <div className="hero-cue" aria-hidden="true"><span className="hero-cue-mouse"><span className="hero-cue-dot" /></span><span>Scroll to begin</span></div>
        )}

        <div className="hero-about">
          <p>Soteria was the ancient Greek spirit of safety, deliverance and preservation.</p>
        </div>
      </div>
    </section>
  );
}
