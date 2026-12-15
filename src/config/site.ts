/** Owner-supplied settings. `null` means not supplied yet: never invent a URL. */
interface SiteConfig {
  name: string;
  tagline: string;
  /** Where the site is published. `base` must start and end with a slash. */
  origin: string;
  base: string;
  parentSite: { name: string; url: string };
  githubUrl: string | null;
  portfolioTrackerUrl: string | null;
  buyMeACoffeeUrl: string | null;
}

export const site: SiteConfig = {
  name: 'Meedhimoney Free Tools',
  tagline: 'Your finances. Your data. Your control.',
  origin: 'https://meedhimoney.com',
  base: '/tools/',
  parentSite: { name: 'Meedhimoney', url: 'https://meedhimoney.com/' },
  githubUrl: 'https://github.com/shaktz/open-finance-toolkit',
  portfolioTrackerUrl: 'https://github.com/shaktz/portfolio-tracker-dashboard',
  buyMeACoffeeUrl: 'https://buymeacoffee.com/shaktz',
};
