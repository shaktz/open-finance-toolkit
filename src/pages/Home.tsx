import { useId, useState } from 'react';
import { Link } from 'react-router';
import { usePageTitle } from '../app/usePageTitle';
import { CoffeeButton } from '../components/layout/CoffeeButton';
import { GoalFinder } from '../components/layout/GoalFinder';
import { ExternalLink } from '../components/layout/ExternalLink';
import { site } from '../config/site';
import { searchTools } from '../data/searchTools';
import { categories, toolPath, tools, type CategoryId, type Tool } from '../data/tools';

const filters = [
  ['all', 'All'],
  ...(Object.entries(categories) as [CategoryId, string][]),
] as const;

const available = tools.filter((tool) => tool.status === 'available').length;

function ToolList({ title, items }: { title: string; items: Tool[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((tool) =>
          tool.status === 'available' ? (
            <li
              key={tool.slug}
              className="relative rounded-lg border border-line bg-surface p-5 hover:border-forest"
            >
              <h3 className="font-semibold">
                <Link
                  to={toolPath(tool)}
                  className="text-forest underline-offset-3 after:absolute after:inset-0 hover:underline"
                >
                  {tool.name}
                </Link>
              </h3>
              <p className="mt-1 text-sm text-muted">{tool.description}</p>
            </li>
          ) : (
            <li key={tool.slug} className="rounded-lg border border-dashed border-field p-5">
              <h3 className="font-semibold">{tool.name}</h3>
              <p className="mt-1 text-sm text-muted">{tool.description}</p>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

export function Home() {
  usePageTitle('Free financial calculators');
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');
  const found = searchTools(query, category);

  return (
    <>
      <h1 className="max-w-3xl text-4xl font-semibold sm:text-5xl">
        {tools.length} practical financial tools. One simple website.
      </h1>
      <p className="mt-4 text-xl">{site.tagline}</p>
      <p className="mt-4 max-w-2xl text-muted">
        Free, with no login and no tracking. What you type stays in your browser.{' '}
        <Link to="/privacy/" className="link">
          How privacy works here
        </Link>
      </p>

      <GoalFinder />

      <div className="mt-12">
        <label htmlFor={searchId} className="font-semibold">
          Find a tool
        </label>
        <input
          id={searchId}
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try loan, VAT or invoice"
          className="mt-1 block min-h-12 w-full max-w-xl rounded-lg border border-field bg-surface px-4 text-lg placeholder:text-muted"
        />
        <div role="group" aria-label="Category" className="mt-4 flex flex-wrap gap-2">
          {filters.map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={category === id}
              onClick={() => setCategory(id)}
              className="min-h-11 rounded-full border border-field px-4 text-sm hover:bg-surface aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-white"
            >
              {name}
            </button>
          ))}
        </div>
        <p role="status" className="mt-4 text-sm text-muted">
          {found.length === 0
            ? 'No tools match. Try another word or choose All.'
            : `Showing ${found.length} of ${tools.length} tools.${available < tools.length ? ` ${available} are ready to use.` : ''}`}
        </p>
      </div>

      <ToolList
        title={available < tools.length ? 'Ready to use' : 'Tools'}
        items={found.filter((tool) => tool.status === 'available')}
      />
      <ToolList title="Coming later" items={found.filter((tool) => tool.status !== 'available')} />

      <div className="mt-14 grid gap-6 border-t border-line pt-10 sm:grid-cols-2">
        {site.portfolioTrackerUrl && (
          <section>
            <h2 className="text-2xl font-semibold">Portfolio tracker</h2>
            <p className="mt-2">
              A separate open-source project for portfolio analytics and risk management. It has its
              own setup and is not part of these tools.
            </p>
            <p className="mt-2">
              <ExternalLink href={site.portfolioTrackerUrl}>See the tracker on GitHub</ExternalLink>
            </p>
          </section>
        )}
        {site.buyMeACoffeeUrl && (
          <section>
            <h2 className="text-2xl font-semibold">Support is optional</h2>
            <p className="mt-2">
              Every tool is free and stays free. If one helped you, you can buy me a coffee. It
              unlocks nothing extra.
            </p>
            <p className="mt-2">
              <CoffeeButton />
            </p>
          </section>
        )}
      </div>
    </>
  );
}
