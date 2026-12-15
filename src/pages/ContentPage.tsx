import type { ReactNode } from 'react';
import { usePageTitle } from '../app/usePageTitle';
import { ExternalLink } from '../components/layout/ExternalLink';
import { site } from '../config/site';
import { pages, type PageSlug } from '../data/pages';
import { salesTaxReviewed } from '../data/salesTaxRates';

const repository = (path: string, text: string) =>
  site.githubUrl ? <ExternalLink href={`${site.githubUrl}${path}`}>{text}</ExternalLink> : text;

const bodies: Record<PageSlug, ReactNode> = {
  about: (
    <>
      <p>
        These tools help with everyday money questions: what a loan really costs, how savings grow,
        or how much tax is inside a price. They are made by the person behind{' '}
        <a href={site.parentSite.url} className="link">
          {site.parentSite.name}
        </a>
        , a small Windows app that shows how much you can safely spend today.
      </p>
      <h2>What to expect</h2>
      <ul>
        <li>Every tool is free. There is no login, no paid level and no advertising.</li>
        <li>Each tool shows its formula, its assumptions and a worked example.</li>
        <li>
          Most tools work in any country. Those that depend on local rules say which they cover.
        </li>
      </ul>
      <p>The code is open source. {repository('', 'See it on GitHub')}</p>
    </>
  ),
  privacy: (
    <>
      <h2>What you type</h2>
      <p>
        The numbers you enter and the results are worked out inside your browser. This site does not
        send them anywhere, put them in web addresses or save them. They are gone when you close or
        refresh the page. The same is true for the names and details you type in the invoice maker
        and the bill splitter.
      </p>
      <p>
        There is no account, database, analytics, advertising, tracking or cookie set by these
        tools. Fonts and code are not loaded from other companies. The pages also tell your browser
        to block background connections made by the site’s own code.
      </p>
      <h2>Files</h2>
      <p>
        Some tools can open a CSV file or save one. Your browser reads and writes these files on
        your own device. They are never uploaded. Invoices are printed or saved as a PDF by your
        browser in the same way.
      </p>
      <h2>Your country</h2>
      <p>
        The site guesses a country from your browser’s time zone and language to pick a currency.
        This happens on your device and is not sent or saved.
      </p>
      <h2>What the web host can see</h2>
      <p>
        Like any website, the company hosting these pages may process technical details of each
        visit, such as your IP address, the page requested, your browser type and the time. It does
        so under its own policies. It does not receive the numbers you type.
      </p>
      <h2>Links to other sites</h2>
      <p>
        Links marked with ↗ leave this site. GitHub, Buy Me a Coffee and official sources have their
        own privacy policies.
      </p>
      <p>
        This page covers the free tools only. The {site.parentSite.name} app has{' '}
        <a href={`${site.parentSite.url}privacy.html`} className="link">
          its own privacy policy
        </a>
        .
      </p>
    </>
  ),
  methodology: (
    <>
      <h2>Calculations</h2>
      <ul>
        <li>Each tool’s page shows its formula, assumptions, limits and a worked example.</li>
        <li>Calculations keep full precision. Rounding happens when a result is shown.</li>
        <li>
          The sales tax tool is the exception. It rounds to 2 decimal places, so amount and tax add
          up exactly.
        </li>
        <li>
          Tests compare results with values worked out separately, and cover zero, extreme and
          invalid inputs.
        </li>
      </ul>
      <h2>Rates that change</h2>
      <p>
        Tax rates come from official government pages, which are listed on the tool with the date
        they were last checked. Sales tax rates were last checked on {salesTaxReviewed}. A tool that
        needs rates we could not confirm asks you to type them, or leaves that country out.
      </p>
      <p>
        {repository(
          '/blob/main/docs/FORMULAS_AND_ASSUMPTIONS.md',
          'Full formulas and test references',
        )}
      </p>
    </>
  ),
  contributing: (
    <>
      <p>
        Found a wrong result or an old rate? Please report it with the tool’s name, an example with
        made-up numbers, and what you expected. Do not include your real financial details, because
        reports are public.
      </p>
      <p>{repository('/issues', 'Report a problem on GitHub')}</p>
      <p>
        Want to change the code?{' '}
        {repository('/blob/main/docs/CONTRIBUTING.md', 'Read the guide first')}
      </p>
    </>
  ),
  disclaimer: (
    <>
      <p>
        These tools are for education and estimates. They are not financial, investment, tax,
        lending or legal advice, and they do not know your full situation.
      </p>
      <ul>
        <li>Results depend on the numbers and assumptions you enter.</li>
        <li>Projections are not forecasts. No return or outcome is guaranteed.</li>
        <li>Tax rules and rates change, and depend on the item, place and person.</li>
        <li>Your bank, lender or tax office may round or calculate differently.</li>
      </ul>
      <p>
        Check results yourself, and speak to a qualified professional before you borrow, invest,
        trade or file tax.
      </p>
    </>
  ),
};

export function ContentPage({ slug }: { slug: PageSlug }) {
  const title = pages.find((page) => page.slug === slug)?.title ?? '';
  usePageTitle(title);
  return (
    <article className="prose-block">
      <h1 className="text-4xl font-semibold">{title}</h1>
      {bodies[slug]}
    </article>
  );
}
