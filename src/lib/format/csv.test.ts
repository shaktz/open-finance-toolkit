import { expect, it } from 'vitest';
import { toCsv } from './csv';

it('quotes cells and disarms formulas', () => {
  expect(
    toCsv([
      ['Type', 'Name', 'Amount'],
      ['Asset', 'Home, "main"', -5.5],
      ['Asset', '=1+1', 2],
    ]),
  ).toBe(`Type,Name,Amount\r\nAsset,"Home, ""main""",-5.5\r\nAsset,'=1+1,2`);
});
