import { categories, tools, type CategoryId, type Tool } from './tools';

/** Finds tools where every typed word appears in the name, keywords, category or description. */
export function searchTools(query: string, category: CategoryId | 'all'): Tool[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return tools.filter((tool) => {
    if (category !== 'all' && tool.category !== category) return false;
    const text = [tool.name, ...tool.keywords, categories[tool.category], tool.description]
      .join(' ')
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
