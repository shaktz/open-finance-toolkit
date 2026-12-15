import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { findGoal, goals } from '../../data/goals';
import { toolPath } from '../../data/tools';

/**
 * The choice is kept after # in the address, so Back returns to it. Browsers never send that part
 * to the web host.
 */
export function GoalFinder() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const chosen = findGoal(hash.slice(1));
  const steps = useRef<HTMLDivElement>(null);
  const tapped = useRef(false);

  // On a phone the steps open below the last button, so bring them into view after a tap.
  useEffect(() => {
    if (tapped.current) steps.current?.scrollIntoView({ block: 'nearest' });
    tapped.current = false;
  }, [chosen]);

  return (
    <section className="mt-10">
      <h2 id="goal-heading" className="text-2xl font-semibold">
        What do you need help with?
      </h2>
      <div role="group" aria-labelledby="goal-heading" className="mt-4 flex flex-wrap gap-2">
        {goals.map((goal) => (
          <button
            key={goal.id}
            type="button"
            aria-pressed={goal === chosen}
            onClick={() => {
              tapped.current = true;
              void navigate({ hash: goal === chosen ? '' : goal.id }, { replace: true });
            }}
            className="min-h-11 rounded-full border border-field bg-surface px-4 text-sm hover:border-forest aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-white"
          >
            {goal.name}
          </button>
        ))}
      </div>
      <div ref={steps} aria-live="polite" className="scroll-my-4">
        {chosen && (
          <div className="mt-5 rounded-lg border border-note-line bg-note p-6">
            <h3 className="font-serif text-xl font-semibold">{chosen.name}: use these in order</h3>
            <ol className="mt-3 grid gap-3">
              {chosen.steps.map(({ tool, question }, index) => (
                <li key={tool.slug} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p>{question}</p>
                    <Link
                      to={toolPath(tool)}
                      state={{ goal: chosen.id }}
                      className="link font-semibold"
                    >
                      {tool.name}
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}

/** On a tool page opened from a goal, shows the step and links to the next one. */
export function GoalProgress({ slug }: { slug: string }) {
  const state = useLocation().state as { goal?: unknown } | null;
  const goal = findGoal(state?.goal);
  const step = goal ? goal.steps.findIndex(({ tool }) => tool.slug === slug) : -1;
  if (!goal || step < 0) return null;
  const next = goal.steps[step + 1];
  return (
    <nav
      aria-label="Your steps"
      className="mt-6 rounded-lg border border-note-line bg-note px-5 py-3"
    >
      <p>
        <Link to={{ pathname: '/', hash: goal.id }} className="link font-semibold">
          {goal.name}
        </Link>
        : step {step + 1} of {goal.steps.length}
      </p>
      {next ? (
        <p>
          Next: {next.question}{' '}
          <Link to={toolPath(next.tool)} state={{ goal: goal.id }} className="link font-semibold">
            {next.tool.name}
          </Link>
        </p>
      ) : (
        <p>This is the last step.</p>
      )}
    </nav>
  );
}
