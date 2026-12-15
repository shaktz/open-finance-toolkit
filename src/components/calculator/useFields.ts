import { useState } from 'react';
import { parseNumber, type NumberRules } from '../../lib/validation/parseNumber';

export interface FieldDefinition extends NumberRules {
  label: string;
  /** Example value shown at first. */
  initial: string;
  hint?: string;
  unit?: 'money' | '%' | 'years' | 'months';
}

/**
 * Holds the typed text for a set of number fields.
 * `values` is null while any field in use is invalid, so no result can be shown from bad input.
 */
export function useFields<K extends string>(definitions: Record<K, FieldDefinition>) {
  const keys = Object.keys(definitions) as K[];
  const [text, setText] = useState(
    () =>
      Object.fromEntries(keys.map((key) => [key, definitions[key].initial])) as Record<K, string>,
  );

  return {
    /** Props for one NumberField. */
    field: (key: K) => {
      const parsed = parseNumber(text[key], definitions[key]);
      return {
        definition: definitions[key],
        text: text[key],
        error: parsed.ok ? null : parsed.message,
        onChange: (value: string) => setText((current) => ({ ...current, [key]: value })),
      };
    },
    set: (key: K, value: string) => setText((current) => ({ ...current, [key]: value })),
    /** Reads only the fields on screen. */
    read: <U extends K>(...used: U[]): Record<U, number> | null => {
      const result = {} as Record<U, number>;
      for (const key of used) {
        const parsed = parseNumber(text[key], definitions[key]);
        if (!parsed.ok) return null;
        result[key] = parsed.value;
      }
      return result;
    },
  };
}
