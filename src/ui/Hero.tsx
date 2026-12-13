import { useEffect, useRef, useState } from 'react';
import { Logo } from './Logo';

/**
 * The opening scene, in front of question 1: a 10-second film of Soteria in a Late Roman
 * courtyard. She extends her arm and opens her palm, and the offer arrives in her hand.
 *
 * The panel and its button are in the page from the first frame (keyboard and screen readers
 * never wait); only its fade waits for the gesture. Reduced motion, or a browser that blocks
 * autoplay, gets the film's last frame as a still with the panel already in place.
 * Presentation only: Get a quote takes you to the existing first question.
 */

const BASE = import.meta.env.BASE_URL;
const VIDEO = `${BASE}videos/soteria-hero.mp4`;
const POSTER = `${BASE}videos/soteria-hero-poster.jpg`;
const STILL = `${BASE}videos/soteria-hero-still.jpg`;
/** Her palm is open at about 4.4 s. */
const PALM_OPEN = 4.4;

const prefersStill = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function Hero() {
  const video = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(prefersStill);
  const [presented, setPresented] = useState(still);

  useEffect(() => {
    const v = video.current;
    if (still || !v) return;
    v.muted = true;
    const onTime = () => { if (v.currentTime >= PALM_OPEN) setPresented(true); };
    // If the film stalls or never starts, don't hold the panel back for long.
    const fallback = window.setTimeout(() => setPresented(true), (PALM_OPEN + 2.5) * 1000);
    v.addEventListener('timeupdate', onTime);
    v.play()?.catch(() => { setStill(true); setPresented(true); });
    return () => { window.clearTimeout(fallback); v.removeEventListener('timeupdate', onTime); };
  }, [still]);

  const start = () => {
    const main = document.getElementById('main');
    main?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    main?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-media">
        {still ? (
          <img src={STILL} width={1280} height={720} alt="" decoding="async" />
        ) : (
          <video ref={video} muted playsInline autoPlay preload="auto" poster={POSTER} width={1280} height={720} aria-hidden="true" tabIndex={-1} disablePictureInPicture>
            <source src={VIDEO} type="video/mp4" />
          </video>
        )}
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-nav">
          <Logo className="hero-logo" size={40} />
        </div>
      </div>

      <div className={`hero-panel${presented ? ' is-presented' : ''}`}>
        <p className="hero-eyebrow">Business insurance</p>
        <h2 id="hero-title" className="hero-title">Protection for the work you do.</h2>
        <p className="hero-text">Whether you’re an independent consultant, run a creative studio, manage a local shop or lead a growing team, Soteria helps you explore insurance cover for your business.</p>
        <p className="hero-time">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M8 4.75V8l2.25 1.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Get your tailored quote in around five minutes.
        </p>
        <button type="button" className="btn btn-primary hero-cta" onClick={start}>
          Get a quote <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
