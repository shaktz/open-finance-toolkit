import { describe, expect, it } from 'vitest';
import { parseTable } from './parseTable';

describe('parseTable', () => {
  it('reads one value per line', () => {
    expect(parseTable('1.2\n-0.5%\n 3 \n').columns).toEqual([[1.2, -0.5, 3]]);
  });
  it('reads headers, dates, quotes and Windows line endings', () => {
    const table = parseTable('\uFEFFDate,"Fund A",Index\r\n2024-01,1.5,2\r\n2024-02,-1,0.5\r\n');
    expect(table).toEqual({
      names: ['Fund A', 'Index'],
      columns: [
        [1.5, -1],
        [2, 0.5],
      ],
      skipped: 0,
    });
  });
  it('does not mistake a first dated row for a header', () => {
    expect(parseTable('2024-01,1,2\n2024-02,3,4').columns).toEqual([
      [1, 3],
      [2, 4],
    ]);
  });
  it('skips rows with gaps in every column to keep them aligned', () => {
    const table = parseTable('1,2\n,3\n4,N/A\n5,6');
    expect(table.columns).toEqual([
      [1, 5],
      [2, 6],
    ]);
    expect(table.skipped).toBe(2);
  });
  it('reads tabs and semicolons', () => {
    expect(parseTable('1\t2\n3\t4').columns).toEqual([
      [1, 3],
      [2, 4],
    ]);
    expect(parseTable('A;B\n1;2').names).toEqual(['A', 'B']);
  });
  it('explains bad rows instead of guessing', () => {
    expect(() => parseTable('1,2\n3')).toThrow('Row 2');
    expect(() => parseTable('1\n2\nabc')).toThrow('not a number');
    expect(() => parseTable('  ')).toThrow('Enter some data');
    expect(() => parseTable('A,B')).toThrow('at least one row');
  });
});
