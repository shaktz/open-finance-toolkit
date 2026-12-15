import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { NumberField, SelectField } from '../../components/calculator/fields';
import { DataTable, ResultNote, Split } from '../../components/calculator/results';
import { TextField, useRows } from '../../components/calculator/rows';
import type { ToolContent } from '../../components/calculator/types';
import { settleUp } from '../../lib/finance/sharing';
import { parseNumber } from '../../lib/validation/parseNumber';

interface Cost {
  id: number;
  name: string;
  amount: string;
  /** Ids of people. People not in the group any more are ignored. */
  payer: number;
  absent: readonly number[];
}

const MAX_COSTS = 100;
const rules = { label: 'Amount', initial: '', unit: 'money', min: 0, max: 1e10 } as const;

function Calculator() {
  const { money } = useRegion();
  const people = useRows({
    item: 'Person',
    text: { name: { label: 'Name' } },
    numbers: {},
    initial: [{ name: 'Asha' }, { name: 'Ben' }, { name: 'Chris' }],
    minimum: 2,
  });
  const [costs, setCosts] = useState<readonly Cost[]>([
    { id: 0, name: 'Hotel', amount: '300', payer: 0, absent: [] },
    { id: 1, name: 'Dinner', amount: '90', payer: 1, absent: [] },
    { id: 2, name: 'Museum', amount: '60', payer: 2, absent: [0] },
  ]);
  const update = (id: number, change: Partial<Cost>) =>
    setCosts((current) => current.map((cost) => (cost.id === id ? { ...cost, ...change } : cost)));

  const group = people.entries.map(({ id, values }, index) => ({
    id,
    name: values.name.trim() || `Person ${index + 1}`,
  }));
  const payerOf = (cost: Cost) =>
    Math.max(
      0,
      group.findIndex(({ id }) => id === cost.payer),
    );
  const parsed = costs.map((cost) => parseNumber(cost.amount, rules));
  const ready =
    people.read() && parsed.every(({ ok }) => ok) && costs.every(({ name }) => name.trim());
  const { result, error } = attempt(ready || null, () =>
    settleUp(
      group.length,
      costs.map((cost, index) => {
        const amount = parsed[index];
        return {
          amount: amount?.ok ? amount.value : 0,
          paidBy: payerOf(cost),
          sharedBy: group.flatMap(({ id }, person) => (cost.absent.includes(id) ? [] : [person])),
        };
      }),
    ),
  );
  const name = (person: number) => group[person]?.name ?? '';

  return (
    <>
      <Split
        inputs={
          <>
            <h2 className="text-2xl font-semibold">Who is sharing?</h2>
            {people.editor}
            <h2 className="text-2xl font-semibold">What was paid?</h2>
            {costs.map((cost, index) => {
              const check = parsed[index];
              return (
                <fieldset key={cost.id} className="rounded-lg border border-line p-4">
                  <legend className="px-1 text-sm text-muted">Cost {index + 1}</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                      column={{ label: 'What for' }}
                      value={cost.name}
                      onChange={(value) => update(cost.id, { name: value })}
                    />
                    <NumberField
                      definition={rules}
                      text={cost.amount}
                      error={check && !check.ok ? check.message : null}
                      onChange={(amount) => update(cost.id, { amount })}
                    />
                  </div>
                  <div className="mt-3 grid gap-3">
                    <SelectField
                      label="Paid by"
                      value={String(group[payerOf(cost)]?.id ?? 0)}
                      options={group.map((person) => ({
                        value: String(person.id),
                        label: person.name,
                      }))}
                      onChange={(value) => update(cost.id, { payer: Number(value) })}
                    />
                    <fieldset>
                      <legend className="font-semibold">Shared by</legend>
                      <div className="mt-1 flex flex-wrap gap-x-5">
                        {group.map((person) => (
                          <label key={person.id} className="flex min-h-11 items-center gap-2">
                            <input
                              type="checkbox"
                              className="size-5 accent-forest"
                              checked={!cost.absent.includes(person.id)}
                              onChange={(event) =>
                                update(cost.id, {
                                  absent: event.target.checked
                                    ? cost.absent.filter((id) => id !== person.id)
                                    : [...cost.absent, person.id],
                                })
                              }
                            />
                            <span className="wrap-anywhere">{person.name}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                  {costs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setCosts((current) => current.filter(({ id }) => id !== cost.id))
                      }
                      className="mt-3 min-h-11 text-sm text-error underline underline-offset-3"
                    >
                      Remove cost {index + 1}
                    </button>
                  )}
                </fieldset>
              );
            })}
            {costs.length < MAX_COSTS && (
              <button
                type="button"
                onClick={() =>
                  setCosts((current) => [
                    ...current,
                    {
                      id: Math.max(...current.map(({ id }) => id)) + 1,
                      name: '',
                      amount: '',
                      payer: group[0]?.id ?? 0,
                      absent: [],
                    },
                  ])
                }
                className="min-h-11 justify-self-start rounded-full border border-forest px-5 font-semibold text-forest hover:bg-surface"
              >
                Add cost
              </button>
            )}
          </>
        }
        results={
          <ResultNote label="Total spent" value={result && money(result.total)} error={error}>
            {result && (
              <>
                <h2 className="mt-4 border-t border-note-line pt-4 text-xl font-semibold">
                  Who pays whom
                </h2>
                {result.payments.length === 0 ? (
                  <p className="mt-1">Everyone is level. Nothing to pay.</p>
                ) : (
                  <ul className="mt-1">
                    {result.payments.map((payment) => (
                      <li
                        key={`${payment.from}-${payment.to}`}
                        className="flex flex-wrap justify-between gap-x-4 py-1"
                      >
                        <span className="wrap-anywhere">
                          {name(payment.from)} pays {name(payment.to)}
                        </span>
                        <span className="font-semibold tabular-nums">{money(payment.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </ResultNote>
        }
      />
      {result && (
        <DataTable
          summary="Show what each person paid and owes"
          headings={['Person', 'Paid', 'Fair share', 'Difference']}
          rows={result.people.map((person, index) => [
            `${index + 1}. ${name(index)}`,
            money(person.paid),
            money(person.share),
            money(person.paid - person.share),
          ])}
        />
      )}
    </>
  );
}

export default {
  Calculator,
  method: (
    <p>
      Each cost is divided equally between the people who share it. Difference = what a person paid
      − their fair share. Then the person who owes the most pays the person who is owed the most,
      again and again, until everyone is level.
    </p>
  ),
  assumptions: [
    'Add a tip, tax or delivery charge as its own cost, or include it in the amount.',
    'When an amount does not divide evenly, the first people on the list pay 0.01 more.',
    'All amounts are in one currency. Change other currencies first with the Currency Converter.',
    'The list of payments is short, but it is not always the shortest one possible.',
  ],
  example: (
    <p>
      Asha pays 300 for a hotel and Ben pays 90 for dinner, shared by all three. Chris pays 60 for a
      museum, shared by Ben and Chris. Asha’s share is 130, and Ben’s and Chris’s are 160 each.
      Chris pays Asha 100 and Ben pays Asha 70.
    </p>
  ),
} satisfies ToolContent;
