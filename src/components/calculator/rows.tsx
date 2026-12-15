import { useId, useState } from 'react';
import { dayNumber } from '../../lib/finance/returns';
import { parseNumber } from '../../lib/validation/parseNumber';
import { NumberField } from './fields';
import type { FieldDefinition } from './useFields';

interface TextColumn {
  label: string;
  type?: 'text' | 'date';
}

interface RowsConfig<T extends string, N extends string> {
  /** What one row is called, such as "Debt". */
  item: string;
  text: Record<T, TextColumn>;
  numbers: Record<N, Omit<FieldDefinition, 'initial'>>;
  initial: readonly Record<NoInfer<T | N>, string>[];
  minimum?: number;
}

/** Blank optional numbers are null, so a missing value is never confused with zero. */
export type Row<T extends string, N extends string> = Record<T, string> & Record<N, number | null>;

const MAX_ROWS = 100;

function textError(column: TextColumn, value: string): string | null {
  if (column.type === 'date') return dayNumber(value) === null ? 'Enter a full date.' : null;
  return value.trim() === '' ? 'Enter a name.' : null;
}

/** An editable list of rows. `read` returns null while any row has a mistake. */
export function useRows<T extends string, N extends string>(config: RowsConfig<T, N>) {
  const [rows, setRows] = useState(() =>
    config.initial.map((values, id) => ({ id, values: { ...values } as Record<T | N, string> })),
  );
  const textKeys = Object.keys(config.text) as T[];
  const numberKeys = Object.keys(config.numbers) as N[];

  const update = (id: number, key: T | N, value: string) =>
    setRows((current) =>
      current.map((row) =>
        row.id === id ? { ...row, values: { ...row.values, [key]: value } } : row,
      ),
    );
  const add = () =>
    setRows((current) => [
      ...current,
      {
        id: Math.max(-1, ...current.map((row) => row.id)) + 1,
        values: Object.fromEntries([...textKeys, ...numberKeys].map((key) => [key, ''])) as Record<
          T | N,
          string
        >,
      },
    ]);
  const remove = (id: number) => setRows((current) => current.filter((row) => row.id !== id));

  const read = (): Row<T, N>[] | null => {
    const result: Row<T, N>[] = [];
    for (const { values } of rows) {
      const row: Record<string, string | number | null> = {};
      for (const key of textKeys) {
        if (textError(config.text[key], values[key])) return null;
        row[key] = values[key].trim();
      }
      for (const key of numberKeys) {
        const parsed = parseNumber(values[key], config.numbers[key]);
        if (!parsed.ok) return null;
        row[key] = values[key].trim() === '' ? null : parsed.value;
      }
      result.push(row as Row<T, N>);
    }
    return result;
  };

  const minimum = config.minimum ?? 1;
  const editor = (
    <div className="grid gap-4">
      {rows.map((row, index) => (
        <fieldset key={row.id} className="rounded-lg border border-line p-4">
          <legend className="px-1 text-sm text-muted">
            {config.item} {index + 1}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {textKeys.map((key) => (
              <TextField
                key={key}
                column={config.text[key]}
                value={row.values[key]}
                onChange={(value) => update(row.id, key, value)}
              />
            ))}
            {numberKeys.map((key) => {
              const parsed = parseNumber(row.values[key], config.numbers[key]);
              return (
                <NumberField
                  key={key}
                  definition={{ ...config.numbers[key], initial: '' }}
                  text={row.values[key]}
                  error={parsed.ok ? null : parsed.message}
                  onChange={(value) => update(row.id, key, value)}
                />
              );
            })}
          </div>
          {rows.length > minimum && (
            <button
              type="button"
              onClick={() => remove(row.id)}
              className="mt-3 min-h-11 text-sm text-error underline underline-offset-3"
            >
              Remove {config.item.toLowerCase()} {index + 1}
            </button>
          )}
        </fieldset>
      ))}
      {rows.length < MAX_ROWS && (
        <button
          type="button"
          onClick={add}
          className="min-h-11 justify-self-start rounded-full border border-forest px-5 font-semibold text-forest hover:bg-surface"
        >
          Add {config.item.toLowerCase()}
        </button>
      )}
    </div>
  );
  return { editor, read, entries: rows };
}

export function TextField({
  column,
  value,
  onChange,
}: {
  column: TextColumn;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const error = textError(column, value);
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {column.label}
      </label>
      <input
        id={id}
        type={column.type ?? 'text'}
        autoComplete="off"
        maxLength={60}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error !== null}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mt-1 min-h-11 w-full min-w-0 rounded-lg border bg-surface px-3 text-lg ${error ? 'border-error' : 'border-field'}`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-error">
          {error}
        </p>
      )}
    </div>
  );
}
