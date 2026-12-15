import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useRegion } from '../../app/region';
import { regionIds, regions, type RegionId } from '../../config/regions';
import { site } from '../../config/site';
import { pages } from '../../data/pages';
import { CoffeeButton } from './CoffeeButton';
import { ErrorBoundary } from './ErrorBoundary';
import { ExternalLink } from './ExternalLink';

function RegionPicker() {
  const { region, setRegion } = useRegion();
  return (
    <label className="flex items-center gap-2 text-sm">
      Country
      <select
        value={region}
        onChange={(event) => setRegion(event.target.value as RegionId)}
        className="min-h-11 max-w-44 rounded-lg border border-field bg-surface px-2 text-base"
      >
        {regionIds.map((id) => (
          <option key={id} value={id}>
            {regions[id].name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  // After a link is followed, start at the top and tell screen readers about the new page.
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:gap-x-6 border-b border-line py-4">
        <p className="font-serif text-lg">
          <a href={site.parentSite.url} className="font-semibold hover:underline">
            {site.parentSite.name}
          </a>
          <span aria-hidden="true" className="px-2 text-muted">
            /
          </span>
          <Link to="/" className="font-semibold text-forest hover:underline">
            Free Tools
          </Link>
        </p>
        <div className="sm:ml-auto">
          <CoffeeButton shortOnPhone />
        </div>
        <RegionPicker />
      </header>
      <main id="main" ref={main} tabIndex={-1} className="grow py-10 outline-none sm:py-14">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <footer className="border-t border-line py-8 text-sm">
        <nav aria-label="Site" className="flex flex-wrap gap-x-5 gap-y-2">
          {pages.map((page) => (
            <Link key={page.slug} to={`/${page.slug}/`} className="link">
              {page.title}
            </Link>
          ))}
          {site.githubUrl && (
            <ExternalLink href={site.githubUrl}>Source code on GitHub</ExternalLink>
          )}
          {site.buyMeACoffeeUrl && (
            <ExternalLink href={site.buyMeACoffeeUrl}>Buy me a coffee</ExternalLink>
          )}
        </nav>
        <p className="mt-4 max-w-2xl text-muted">
          Estimates for education, not financial, tax or legal advice. Check important decisions
          with a qualified professional.
        </p>
      </footer>
    </div>
  );
}
