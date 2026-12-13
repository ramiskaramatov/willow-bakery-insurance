import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { useRef } from 'react';
import { Logo } from './Logo';
import hero2400 from '../assets/scenes/hero-2400.jpg';
import hero1280 from '../assets/scenes/hero-1280.jpg';

/**
 * The opening scene: Soteria's face, drawn from the 5th-century mosaic, filling the screen.
 * The section is tall and its frame is pinned, so scrolling plays a short sequence: the camera
 * pushes in on her, three lines hand over to each other, and the quote card arrives last.
 * The pointer adds a little depth. With reduced motion it's one still frame with everything shown.
 * It's presentation only: the CTA scrolls to question 1.
 */

const ease = [0.2, 0.7, 0.2, 1] as const;

/** Opacity, lift and blur for one beat of the sequence: in over [a, b], held, out over [c, d]. */
function useBeat(p: MotionValue<number>, at: number[], o: number[], lift: number[], blur: number[]) {
  const opacity = useTransform(p, at, o);
  const y = useTransform(p, at, lift);
  const b = useTransform(p, at, blur);
  const filter = useTransform(b, v => `blur(${v}px)`);
  return { opacity, y, filter };
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  // The camera: a slow push-in towards her eyes as you scroll.
  const scale = useTransform(p, [0, 1], [1.02, 1.22]);
  const shade = useTransform(p, [0, 0.7, 1], [0.35, 0.55, 0.75]);
  const cue = useTransform(p, [0, 0.08], [1, 0]);

  // Depth from the pointer: the image drifts one way, the words the other, on a soft spring.
  const mx = useMotionValue(0), my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 }), sy = useSpring(my, { stiffness: 60, damping: 20 });
  const imgX = useTransform(sx, v => v * -18), imgY = useTransform(sy, v => v * -12);
  const txtX = useTransform(sx, v => v * 8), txtY = useTransform(sy, v => v * 6);
  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== 'mouse') return;
    mx.set(e.clientX / window.innerWidth - 0.5);
    my.set(e.clientY / window.innerHeight - 0.5);
  };

  // First beat is on screen from the start; the last one stays.
  const b1 = useBeat(p, [0, 0.22, 0.32], [1, 1, 0], [0, 0, -24], [0, 0, 6]);
  const b2 = useBeat(p, [0.3, 0.4, 0.52, 0.62], [0, 1, 1, 0], [24, 0, 0, -24], [6, 0, 0, 6]);
  const b3 = useBeat(p, [0.6, 0.72], [0, 1], [24, 0], [6, 0]);

  const start = () => {
    const main = document.getElementById('main');
    main?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    main?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  const still = !!reduce;

  return (
    <section ref={ref} className={`hero${still ? ' is-still' : ''}`} aria-labelledby="hero-title" onPointerMove={onMove}>
      <div className="hero-frame">
        <motion.div className="hero-media" style={still ? undefined : { scale, x: imgX, y: imgY }}>
          <motion.img
            src={hero1280}
            srcSet={`${hero1280} 1280w, ${hero2400} 2400w`}
            sizes="100vw"
            width={2400}
            height={1339}
            alt=""
            fetchPriority="high"
            decoding="async"
            initial={still ? false : { opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 2.4, ease }}
          />
        </motion.div>
        <motion.div className="hero-shade" aria-hidden="true" style={still ? undefined : { opacity: shade }} />
        <div className="hero-grain" aria-hidden="true" />

        <div className="hero-nav">
          <Logo className="hero-logo" size={40} />
          <span className="hero-nav-label">Business insurance</span>
        </div>

        <motion.div className="hero-stage" style={still ? undefined : { x: txtX, y: txtY }}>
          <motion.div className="hero-beat" style={still ? undefined : b1}>
            <p className="hero-eyebrow">Ancient world. <span className="hero-pill">Modern protection.</span></p>
            <h2 id="hero-title" className="hero-title">Protect what you’ve built.</h2>
          </motion.div>

          <motion.div className="hero-beat" style={still ? undefined : b2}>
            <p className="hero-statement">Soteria was the ancient Greek spirit of <span className="hero-pill">safety</span> and preservation.</p>
          </motion.div>

          <motion.div className="hero-beat hero-beat-last" style={still ? undefined : b3}>
            <p className="hero-statement hero-statement-sm">Thoughtful protection for the businesses that make a <span className="hero-pill">difference</span>.</p>
            <div className="hero-card">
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
            </div>
          </motion.div>
        </motion.div>

        {!still && (
          <motion.div className="hero-cue" aria-hidden="true" style={{ opacity: cue }}>
            <span>Scroll</span><span className="hero-cue-line" />
          </motion.div>
        )}
      </div>
    </section>
  );
}
