import { expect, it } from 'vitest';
import { searchTools } from './searchTools';

it('finds tools by name, keyword and category', () => {
  expect(searchTools('', 'all')).toHaveLength(45);
  expect(searchTools('  VAT ', 'all').map((tool) => tool.id)).toContain(18);
  expect(searchTools('home loan', 'personal-finance').map((tool) => tool.id)).toEqual([2, 34, 35]);
  expect(searchTools('gst', 'trading')).toEqual([]);
  expect(searchTools('zzz', 'all')).toEqual([]);
});
