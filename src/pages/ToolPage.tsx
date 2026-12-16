import { lazy, Suspense, useState, type ComponentType } from 'react';
import { Link, useParams } from 'react-router';
import { toolModules } from '../app/toolModules';
import { usePageTitle } from '../app/usePageTitle';
import type { ToolContent } from '../components/calculator/types';
import { CoffeeButton } from '../components/layout/CoffeeButton';
import { GoalProgress } from '../components/layout/GoalFinder';
import { ExternalLink } from '../components/layout/ExternalLink';
import { site } from '../config/site';
import { categories, toolPageTitle, tools, type Tool } from '../data/tools';
import { NotFound } from './NotFound';

function ToolBody({ content }: { content: ToolContent }) {
  const { Calculator, method, assumptions, example, sources, sourcesReviewed } = content;
  // A new key rebuilds the calculator, which restores every example value.
  const [version, setVersion] = useState(0);
  return (
    <>
      <div className="mt-8">
        <Calculator key={version} />
        <button
          type="button"
          onClick={() => setVersion(version + 1)}
          className="mt-6 min-h-11 rounded-full border border-ink px-5 font-semibold hover:bg-surface"
        >
          Reset to example
        </button>
        {site.app && (
          <p className="mt-8 max-w-2xl rounded-lg border border-line bg-surface p-4">
            {site.app.question}{' '}
            <a href={site.app.url} className="link font-semibold">
              Try {site.app.name}
            </a>
            , {site.app.offer}.
          </p>
        )}
        {site.buyMeACoffeeUrl && (
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            <p>Did this help? The tools are free, and support is optional.</p>
            <CoffeeButton />
          </div>
        )}
      </div>
      <div className="prose-block mt-12 border-t border-line">
        <h2>How it is worked out</h2>
        <div>{method}</div>
        <h2>Worked example</h2>
        {example}
        <h2>Assumptions and limits</h2>
        <ul>
          {assumptions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        {sources && sources.length > 0 && (
          <>
            <h2>Sources</h2>
            <ul>
              {sources.map((source) => (
                <li key={source.url}>
                  <ExternalLink href={source.url}>{source.title}</ExternalLink>
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted">Last checked {sourcesReviewed}.</p>
          </>
        )}
        <p className="mt-8 rounded-lg border border-line bg-surface p-4 text-sm">
          This is an estimate for education, not personal financial advice. It depends on the
          numbers and assumptions above.{' '}
          <Link to="/disclaimer/" className="link">
            Read the disclaimer
          </Link>
        </p>
      </div>
    </>
  );
}

/** Created once per tool, so React does not reload a tool on every render. */
const toolBodies: Record<string, ComponentType> = Object.fromEntries(
  Object.entries(toolModules).map(([slug, load]) => [
    slug,
    lazy(async () => {
      const { default: content } = await load();
      return { default: () => <ToolBody content={content} /> };
    }),
  ]),
);

function ToolView({ tool }: { tool: Tool }) {
  usePageTitle(tool.name, toolPageTitle(tool));
  const Body = toolBodies[tool.slug];
  return (
    <>
      <p className="text-sm text-muted">
        <Link to="/" className="link">
          All tools
        </Link>{' '}
        / {categories[tool.category]}
      </p>
      <h1 className="mt-3 text-4xl font-semibold">{tool.name}</h1>
      <p className="mt-3 max-w-2xl text-lg">{tool.description}</p>
      <GoalProgress slug={tool.slug} />
      {tool.status === 'available' && Body ? (
        <Suspense fallback={<p className="mt-8">Loading the calculator…</p>}>
          <Body />
        </Suspense>
      ) : (
        <p className="mt-8 rounded-lg border border-dashed border-field p-6">
          This tool is not ready yet.{' '}
          <Link to="/" className="link">
            See the tools you can use now
          </Link>
        </p>
      )}
    </>
  );
}

export function ToolPage() {
  const { slug } = useParams();
  const tool = tools.find((item) => item.slug === slug);
  return tool ? <ToolView tool={tool} /> : <NotFound />;
}
