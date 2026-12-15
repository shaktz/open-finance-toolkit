import type { ReactNode } from 'react';

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} rel="noreferrer" className="link">
      {children}
      <span aria-hidden="true"> ↗</span>
      <span className="sr-only"> (leaves this site)</span>
    </a>
  );
}
