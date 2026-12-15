import { Component, type ReactNode } from 'react';

/** Keeps a fault in one tool from breaking the rest of the site. Nothing is reported anywhere. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="rounded-lg border border-error bg-surface p-6">
        <p className="font-semibold">This page did not load properly.</p>
        <p>Refresh the page to try again. The other tools still work.</p>
      </div>
    );
  }
}
