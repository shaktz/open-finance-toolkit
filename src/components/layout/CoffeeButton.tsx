import { site } from '../../config/site';

/** A plain link: no script, image or tracking comes from Buy Me a Coffee. */
export function CoffeeButton({ shortOnPhone = false }: { shortOnPhone?: boolean }) {
  if (!site.buyMeACoffeeUrl) return null;
  return (
    <a
      href={site.buyMeACoffeeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink bg-note px-4 text-sm font-semibold whitespace-nowrap text-ink hover:underline"
    >
      <span aria-hidden="true">☕</span>
      <span>
        <span className={shortOnPhone ? 'max-sm:sr-only' : undefined}>Buy me a </span>
        <span className={shortOnPhone ? 'max-sm:capitalize' : undefined}>coffee</span>{' '}
        <span aria-hidden="true">↗</span>
      </span>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
