import { expect, it } from 'vitest';
import { findGoal, goals } from './goals';

it('every goal has a unique id and a few different, finished tools', () => {
  expect(new Set(goals.map((goal) => goal.id)).size).toBe(goals.length);
  for (const goal of goals) {
    const slugs = goal.steps.map(({ tool }) => tool.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.length).toBeGreaterThan(1);
    for (const { tool } of goal.steps) expect(tool.status).toBe('available');
  }
  expect(findGoal('home')?.name).toBe('Buy a home');
  expect(findGoal(undefined)).toBeUndefined();
});
