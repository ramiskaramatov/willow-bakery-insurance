import raw from '../assets/corgi-logo.svg?raw';

export function Logo({ className = '', title = 'Corgi' }: { className?: string; title?: string }) {
  const svg = raw.replace('<svg ', `<svg role="img" aria-label="${title}" `);
  return <span className={`logo ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
