export interface NumberRules {
  min: number;
  max: number;
  /** Only whole numbers. */
  whole?: boolean;
  /** A blank field counts as zero. The field's label must say it is optional. */
  optional?: boolean;
}

export type ParsedNumber = { ok: true; value: number } | { ok: false; message: string };

const PLAIN = /^[+-]?(\d+\.?\d*|\.\d+)$/;
// Accepts 1,234,567 and the Indian 12,34,567. Refuses 1,5, which may mean 1.5.
const GROUPED = /^[+-]?\d{1,3}(,\d{2,3})*,\d{3}(\.\d*)?$/;

const show = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** Turns typed text into a number, or a message to show beside the field. */
export function parseNumber(raw: string, rules: NumberRules): ParsedNumber {
  const text = raw.trim().replace(/−/g, '-');
  if (text === '') {
    return rules.optional ? { ok: true, value: 0 } : { ok: false, message: 'Enter a number.' };
  }
  if (!PLAIN.test(text) && !GROUPED.test(text)) {
    return {
      ok: false,
      message: text.includes(',')
        ? 'Check the commas. Use a dot for decimals, like 1234.50.'
        : 'Use digits only, like 1234.50.',
    };
  }
  const value = Number(text.replaceAll(',', ''));
  if (value < rules.min || value > rules.max || !Number.isFinite(value)) {
    return {
      ok: false,
      message: `Enter a number from ${show(rules.min)} to ${show(rules.max)}.`,
    };
  }
  if (rules.whole && !Number.isInteger(value)) {
    return { ok: false, message: 'Enter a whole number.' };
  }
  return { ok: true, value };
}
