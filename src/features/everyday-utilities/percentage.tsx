import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { NumberField, SelectField } from '../../components/calculator/fields';
import { ResultNote, Split } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import {
  originalBeforeChange,
  percentChange,
  percentOf,
  whatPercent,
  wholeFromPart,
} from '../../lib/finance/percentage';

const limits = { min: -1e12, max: 1e12 };
const percentLimits = { min: -1e6, max: 1e6 };

type Operation = {
  label: string;
  a: string;
  b: string;
  /** Whether each input is a percentage. */
  units: readonly [boolean, boolean];
  result: string;
  percentResult: boolean;
  calculate: (a: number, b: number) => number;
};

const operations = {
  of: {
    label: 'Find a percentage of a number',
    a: 'Percentage',
    b: 'Number',
    units: [true, false],
    result: 'Result',
    percentResult: false,
    calculate: percentOf,
  },
  change: {
    label: 'Percentage increase or decrease',
    a: 'Starting value',
    b: 'New value',
    units: [false, false],
    result: 'Change',
    percentResult: true,
    calculate: percentChange,
  },
  share: {
    label: 'One number as a percentage of another',
    a: 'Part',
    b: 'Whole',
    units: [false, false],
    result: 'The part is this much of the whole',
    percentResult: true,
    calculate: whatPercent,
  },
  whole: {
    label: 'Find the whole from a percentage',
    a: 'Known part',
    b: 'Percentage it represents',
    units: [false, true],
    result: 'Whole',
    percentResult: false,
    calculate: wholeFromPart,
  },
  original: {
    label: 'Find the value before a change',
    a: 'Value after the change',
    b: 'Change (negative for a decrease)',
    units: [false, true],
    result: 'Value before the change',
    percentResult: false,
    calculate: originalBeforeChange,
  },
} satisfies Record<string, Operation>;

type OperationId = keyof typeof operations;

const options = (Object.keys(operations) as OperationId[]).map((value) => ({
  value,
  label: operations[value].label,
}));

function OperationInputs({ operation }: { operation: Operation }) {
  const { number, percent } = useRegion();
  const definition = (index: 0 | 1, label: string, initial: string) => ({
    label,
    initial,
    ...(operation.units[index] ? { unit: '%' as const, ...percentLimits } : limits),
  });
  const fields = useFields({
    a: definition(0, operation.a, operation.units[0] ? '15' : '1200'),
    b: definition(1, operation.b, operation.units[1] ? '20' : '1500'),
  });
  const { result, error } = attempt(fields.read('a', 'b'), ({ a, b }) => operation.calculate(a, b));
  const direction =
    operation.calculate === percentChange && result !== null && result !== 0
      ? result > 0
        ? ' increase'
        : ' decrease'
      : '';
  const value =
    result === null
      ? null
      : operation.percentResult
        ? percent(direction ? Math.abs(result) : result, 4) + direction
        : number(result);

  return (
    <Split
      inputs={
        <>
          <NumberField {...fields.field('a')} />
          <NumberField {...fields.field('b')} />
        </>
      }
      results={<ResultNote label={operation.result} value={value} error={error} />}
    />
  );
}

function Calculator() {
  const [id, setId] = useState<OperationId>('of');
  return (
    <div className="grid gap-5">
      <SelectField
        label="What do you want to work out?"
        value={id}
        options={options}
        onChange={setId}
      />
      <OperationInputs key={id} operation={operations[id]} />
    </div>
  );
}

export default {
  Calculator,
  method: (
    <ul>
      <li>Percentage of a number: number × percentage ÷ 100</li>
      <li>Increase or decrease: (new − start) ÷ |start| × 100</li>
      <li>Part as a percentage: part ÷ whole × 100</li>
      <li>Whole from a percentage: part × 100 ÷ percentage</li>
      <li>Value before a change: final value × 100 ÷ (100 + change)</li>
    </ul>
  ),
  assumptions: [
    'Results are rounded to 4 decimal places for display only.',
    'For a negative starting value, the change is measured against its size, so moving up is always an increase.',
    'A change from zero has no percentage, because nothing can be divided by zero.',
  ],
  example: (
    <p>
      A price rises by 20% to 1,200. The price before was 1,200 × 100 ÷ 120 = 1,000. Taking 20% off
      1,200 gives 960, which is a common mistake.
    </p>
  ),
} satisfies ToolContent;
