import type { ReactNode } from 'react';

export function Split({ inputs, results }: { inputs: ReactNode; results: ReactNode }) {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <div className="grid gap-5">{inputs}</div>
      <div aria-live="polite" className="lg:sticky lg:top-6">
        {results}
      </div>
    </div>
  );
}

interface ResultNoteProps {
  label: string;
  /** Null while the inputs are incomplete. */
  value: string | null;
  error?: string | null;
  rows?: readonly { label: string; value: string }[];
  children?: ReactNode;
}

/** The main answer, styled like Meedhimoney's sticky note. */
export function ResultNote({ label, value, error, rows = [], children }: ResultNoteProps) {
  return (
    <div className="rounded-lg border border-note-line bg-note p-6 shadow-sm">
      {value === null ? (
        <p className="font-semibold">{error ?? 'Fix the marked fields to see the result.'}</p>
      ) : (
        <>
          <p>{label}</p>
          <p className="font-serif text-4xl font-semibold tabular-nums wrap-anywhere">{value}</p>
          {rows.length > 0 && (
            <dl className="mt-4 border-t border-note-line">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-wrap justify-between gap-x-4 border-b border-note-line py-2 last:border-0 last:pb-0"
                >
                  <dt>{row.label}</dt>
                  <dd className="font-semibold tabular-nums">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {children}
        </>
      )}
    </div>
  );
}

interface DataTableProps {
  summary: string;
  headings: readonly string[];
  rows: readonly (readonly string[])[];
}

export function DataTable({ summary, headings, rows }: DataTableProps) {
  return (
    <details className="mt-6">
      <summary className="cursor-pointer font-semibold text-forest">{summary}</summary>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label={summary}>
        <table className="w-full text-right text-sm tabular-nums">
          <thead>
            <tr className="border-b border-field">
              {headings.map((heading) => (
                <th key={heading} scope="col" className="px-2 py-2 first:pl-0 first:text-left">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([first, ...rest]) => (
              <tr key={first} className="border-b border-line">
                <th scope="row" className="py-2 pr-2 text-left font-normal whitespace-nowrap">
                  {first}
                </th>
                {rest.map((cell, index) => (
                  <td key={index} className="px-2 py-2 whitespace-nowrap">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
