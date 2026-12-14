import wordmark from '../assets/brand/wordmark.svg?raw';
import wordmarkCaps from '../assets/brand/wordmark-caps.svg?raw';
import bust from '../assets/brand/bust-112.jpg';

/**
 * The Soteria mark: the woman from the 5th-century Soteria mosaic (Hatay Archaeology Museum),
 * cropped from Dosseman's 2019 photograph (CC BY-SA 4.0) and never redrawn, beside the
 * Marcellus wordmark, set as outlines so no font loads for it.
 */
export function Portrait({ size = 40, className = '' }: { size?: number; className?: string }) {
  return <img className={`portrait ${className}`} src={bust} width={size} height={size} alt="" decoding="async" />;
}

export function Wordmark({ caps = false, className = '' }: { caps?: boolean; className?: string }) {
  return <span className={`wordmark ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: caps ? wordmarkCaps : wordmark }} />;
}

/** The lock-up: portrait, wordmark and motto, one size everywhere. */
export function Logo({ className = '', motto = true }: { className?: string; motto?: boolean }) {
  return (
    <span className={`logo ${className}`} role="img" aria-label={motto ? 'Soteria. Protect. Preserve. Prosper.' : 'Soteria'}>
      <Portrait size={34} />
      <span className="logo-words">
        <Wordmark />
        {motto && <span className="logo-motto">Protect. Preserve. Prosper.</span>}
      </span>
    </span>
  );
}
