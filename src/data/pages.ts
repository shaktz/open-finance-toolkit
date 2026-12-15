/** Content pages, used for routes, navigation and the pre-built HTML files. */
export const pages = [
  {
    slug: 'about',
    title: 'About',
    description: 'Why these free financial tools exist and who makes them.',
  },
  {
    slug: 'privacy',
    title: 'Privacy',
    description: 'What happens to the numbers you type: they stay in your browser.',
  },
  {
    slug: 'methodology',
    title: 'Methodology',
    description: 'How the calculators work, how they are tested and how rates are checked.',
  },
  {
    slug: 'contributing',
    title: 'Contributing',
    description: 'How to report a problem or improve these open-source tools.',
  },
  {
    slug: 'disclaimer',
    title: 'Disclaimer',
    description: 'What these estimates can and cannot be used for.',
  },
] as const;

export type PageSlug = (typeof pages)[number]['slug'];
