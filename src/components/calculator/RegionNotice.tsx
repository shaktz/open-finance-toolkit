import { useRegion } from '../../app/region';
import { regions } from '../../config/regions';

/** Says which country's rules are in use and how to change them. */
export function RegionNotice({ detail }: { detail?: string }) {
  const { region } = useRegion();
  return (
    <p className="mb-6 border-l-4 border-forest pl-4">
      Showing <strong>{regions[region].name}</strong>
      {detail ? `: ${detail}` : ''}. Change the country at the top of the page.
    </p>
  );
}

export function NotCovered({ tool }: { tool: string }) {
  return (
    <p className="rounded-lg border border-note-line bg-note p-6">
      {tool} covers India, the United States, the United Kingdom, Canada and Australia. Choose one
      of them at the top of the page.
    </p>
  );
}
