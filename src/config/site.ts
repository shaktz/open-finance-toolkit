/** Owner-supplied settings. `null` means not supplied yet: never invent a URL. */
interface SiteConfig {
  name: string;
  tagline: string;
  /** Where the site is published. `base` must start and end with a slash. */
  origin: string;
  base: string;
  parentSite: { name: string; url: string };
  /** The owner's own app, mentioned under each result. */
  app: { question: string; name: string; url: string; offer: string } | null;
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
  app: {
    question: 'Want to know what is safe to spend today?',
    name: 'Meedhimoney for Windows',
    url: 'https://meedhimoney.com/',
    offer: 'free for 30 days',
  },
  githubUrl: 'https://github.com/shaktz/open-finance-toolkit',
  portfolioTrackerUrl: 'https://github.com/shaktz/portfolio-tracker-dashboard',
  buyMeACoffeeUrl: 'https://buymeacoffee.com/shaktz',
};
