import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { Logo } from './Logo';
import hero2400 from '../assets/scenes/hero-2400.jpg';
import hero1280 from '../assets/scenes/hero-1280.jpg';

/**
 * The opening scene: Soteria, drawn from the 5th-century mosaic, in a Late Roman courtyard
 * where the people around her are on their phones. Ancient world, modern protection.
 * Shown in front of question 1 only. It's presentation: the CTA just scrolls to the form.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);

  const start = () => {
    const main = document.getElementById('main');
    main?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    main?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  return (
    <section ref={ref} className="hero" aria-labelledby="hero-title">
      <motion.div className="hero-media" style={reduce ? undefined : { scale, y }}>
        <motion.img
          src={hero1280}
          srcSet={`${hero1280} 1280w, ${hero2400} 2400w`}
          sizes="100vw"
          width={2400}
          height={1339}
          alt=""
          fetchPriority="high"
          decoding="async"
          initial={reduce ? false : { opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.6, ease: [0.2, 0.7, 0.2, 1] }}
        />
      </motion.div>
      <div className="hero-shade" aria-hidden="true" />

      <div className="hero-nav">
        <Logo className="hero-logo" size={40} />
        <span className="hero-nav-label">Business insurance</span>
      </div>

      <div className="hero-body">
        <motion.div
          className="hero-copy"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <p className="hero-eyebrow">Ancient world. <span className="hero-pill">Modern protection.</span></p>
          <h2 id="hero-title" className="hero-title">Protect what you’ve built.</h2>
          <p className="hero-lede">Thoughtful protection for the businesses that make a difference.</p>
        </motion.div>

        <motion.div
          className="hero-card"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.55, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <p className="hero-card-title">Business insurance for Willow Bakery</p>
          <ul className="hero-card-list">
            <li>Five short questions</li>
            <li>Your price before any card details</li>
            <li>Saved in this browser as you go</li>
          </ul>
          <button type="button" className="btn hero-cta" onClick={start}>
            Get a quote
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
