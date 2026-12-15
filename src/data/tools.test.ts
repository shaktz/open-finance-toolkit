import { describe, expect, it } from 'vitest';
import { toolModules } from '../app/toolModules';
import { pages } from './pages';
import { categories, toolPath, tools } from './tools';

describe('tool registry', () => {
  it('lists the 33 specified tools in order', () => {
    expect(tools.map((tool) => tool.id)).toEqual(Array.from({ length: 33 }, (_, i) => i + 1));
  });

  it('matches the category sizes in the specification', () => {
    const sizes = Object.keys(categories).map(
      (id) => tools.filter((tool) => tool.category === id).length,
    );
    expect(sizes).toEqual([4, 4, 5, 3, 9, 8]);
  });

  it('has unique, URL-safe routes', () => {
    const paths = tools.map(toolPath);
    expect(new Set(paths).size).toBe(tools.length);
    for (const path of paths) expect(path).toMatch(/^\/[a-z0-9]+(-[a-z0-9]+)*\/$/);
  });

  it('does not reuse a content page address', () => {
    const slugs = tools.map((tool) => tool.slug);
    for (const page of pages) expect(slugs).not.toContain(page.slug);
  });

  it('has a working page for exactly the tools marked available', () => {
    const available = tools.filter((tool) => tool.status === 'available').map((tool) => tool.slug);
    expect(Object.keys(toolModules).sort()).toEqual(available.sort());
  });

  it('has unique names, with a description and keywords for each', () => {
    expect(new Set(tools.map((tool) => tool.name)).size).toBe(tools.length);
    for (const tool of tools) {
      expect(tool.description).not.toBe('');
      expect(tool.keywords.length).toBeGreaterThan(0);
    }
  });
});
