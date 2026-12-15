import { parseNumber } from './parseNumber';

export interface ParsedTable {
  /** Column names, from the first row or made up. */
  names: string[];
  columns: number[][];
  /** Rows left out because a value was blank. */
  skipped: number;
}

const splitRow = (line: string): string[] => {
  const separator = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
  return line.split(separator).map((cell) => cell.trim().replace(/^"(.*)"$/, '$1'));
};

const isBlank = (cell: string) => cell === '' || /^(n\/?a|nan|null|-)$/i.test(cell);

const toNumber = (cell: string): number | null => {
  const parsed = parseNumber(cell.replace(/%$/, ''), { min: -1e15, max: 1e15 });
  return parsed.ok ? parsed.value : null;
};

/**
 * Reads pasted text or a CSV file. A first column of dates or labels is ignored.
 * A row with any blank value is skipped for every column, so the columns stay aligned.
 */
export function parseTable(text: string): ParsedTable {
  const rows = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map(splitRow);
  if (rows.length === 0) throw new RangeError('Enter some data.');
  if (rows.length > 20_000) throw new RangeError('Use 20,000 rows or fewer.');

  const first = rows[0] ?? [];
  // A label in the first column alone does not make a header: it may be a date.
  const headerCells = first.length === 1 ? first : first.slice(1);
  const hasHeader = headerCells.some((cell) => !isBlank(cell) && toNumber(cell) === null);
  const body = hasHeader ? rows.slice(1) : rows;
  if (body.length === 0) throw new RangeError('Enter at least one row of numbers.');
  const hasLabels = body.some((row) => {
    const cell = row[0] ?? '';
    return row.length > 1 && !isBlank(cell) && toNumber(cell) === null;
  });
  const start = hasLabels ? 1 : 0;
  const width = (body[0]?.length ?? 0) - start;

  const columns: number[][] = Array.from({ length: width }, () => []);
  let skipped = 0;
  body.forEach((row, index) => {
    const line = index + (hasHeader ? 2 : 1);
    if (row.length - start !== width) {
      throw new RangeError(`Row ${line} has a different number of columns.`);
    }
    const cells = row.slice(start);
    if (cells.some(isBlank)) {
      skipped++;
      return;
    }
    cells.forEach((cell, column) => {
      const value = toNumber(cell);
      if (value === null)
        throw new RangeError(`Row ${line} has "${cell.slice(0, 20)}", which is not a number.`);
      columns[column]?.push(value);
    });
  });
  return {
    names: columns.map((_, i) => (hasHeader ? first[i + start] : '') || `Series ${i + 1}`),
    columns,
    skipped,
  };
}
