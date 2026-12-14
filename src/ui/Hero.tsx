import { useEffect, useRef, useState } from 'react';
import { Portrait, Wordmark } from './Logo';

/**
 * The landing film. Scrolling plays it: down brings Soteria's arm out until her palm is open,
 * up takes it back. Once her hand is out, the offer appears beside it, set straight onto the
 * film over a soft dark falloff, with a light outlined button.
 *
 * The words and the button are in the page from the start (screen readers and keyboard users
 * never wait; focusing the button reveals it). Reduced motion gets the film's last frame as a
 * still with the offer showing. Get a quote hands over to the existing first question.
 */

const BASE = import.meta.env.BASE_URL;
const VIDEO = `${BASE}videos/soteria-hero.mp4`;
const POSTER = `${BASE}videos/soteria-hero-poster.jpg`;
const STILL = `${BASE}videos/soteria-hero-still.jpg`;

/** Share of the scroll that plays the film; the rest holds on the open hand while the offer settles. */
const FILM_END = 0.82;
const OFFER_FROM = 0.7;

const prefersStill = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function Hero({ onStart }: { onStart: () => void }) {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [still] = useState(prefersStill);

  useEffect(() => {
    const el = section.current, v = video.current;
    if (still || !el || !v) return;
    v.muted = true;
    v.pause();
    let raf = 0, want = 0, shown = -1;

    const frame = () => {
      raf = 0;
      const range = el.offsetHeight - window.innerHeight;
      const p = range > 0 ? clamp(-el.getBoundingClientRect().top / range) : 1;
      // Seek towards the target, but don't queue a new seek while one is still running.
      if (v.duration) {
        want = clamp(p / FILM_END) * (v.duration - 0.05);
        if (!v.seeking && Math.abs(v.currentTime - want) > 1 / 48) v.currentTime = want;
      }
      const offer = clamp((p - OFFER_FROM) / (1 - OFFER_FROM - 0.06));
      if (Math.abs(offer - shown) > 0.002) {
        el.style.setProperty('--offer', offer.toFixed(3));
        el.style.setProperty('--cue', clamp(1 - p / 0.06).toFixed(3));
        shown = offer;
      }
    };
    const tick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const onSeeked = () => { if (v.duration && Math.abs(v.currentTime - want) > 1 / 48) tick(); };

    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    v.addEventListener('loadedmetadata', tick);
    v.addEventListener('seeked', onSeeked);
    tick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', tick);
      window.removeEventListener('resize', tick);
      v.removeEventListener('loadedmetadata', tick);
      v.removeEventListener('seeked', onSeeked);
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
            <img src={STILL} width={1280} height={720} alt="" decoding="async" />
          ) : (
            <video ref={video} muted playsInline preload="auto" poster={POSTER} width={1280} height={720} aria-hidden="true" tabIndex={-1} disablePictureInPicture>
              <source src={VIDEO} type="video/mp4" />
            </video>
          )}
          <div className="hero-falloff" aria-hidden="true" />
        </div>

        <header className="hero-nav">
          <span className="hero-brand" role="img" aria-label="Soteria. Protect. Preserve. Prosper.">
            <Portrait size={34} />
            <span className="hero-brand-words">
              <Wordmark />
              <span className="hero-motto">Protect. Preserve. Prosper.</span>
            </span>
          </span>
        </header>

        <div className="hero-offer">
          <h1 id="hero-title" className="hero-title">Business insurance</h1>
          <p className="hero-text">Every business has its own story. Whether you’re running a creative studio, owning a bakery shop or working independently, the right insurance can help protect your business against unexpected costs, leaving you free to focus on what you do best.</p>
          <p className="hero-time">Get a tailored quote that fits your business’ needs in minutes.</p>
          <button type="button" className="hero-cta" onClick={start}>
            Get a quote
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h9.5M7.5 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>

        {!still && (
          <div className="hero-cue" aria-hidden="true"><span>Scroll</span><span className="hero-cue-line" /></div>
        )}

        <div className="hero-about">
          <p>Soteria was the ancient Greek spirit of safety, deliverance and preservation.</p>
          <details className="hero-credits">
            <summary>Image credits</summary>
            <p>Portrait: the Soteria mosaic, Hatay Archaeology Museum, from a photo by{' '}
              <a href="https://commons.wikimedia.org/wiki/File:Antakya_Archaeology_Museum_Soteria_mosaic_in_2019_04.jpg">Dosseman</a>,{' '}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, cropped and resized. The film is a generated illustration.</p>
          </details>
        </div>
      </div>
    </section>
  );
}
