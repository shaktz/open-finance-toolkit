import type { useRegion } from '../../app/region';
import type { Output } from '../../components/calculator/createCalculator';
import { DataTable } from '../../components/calculator/results';
import type { TaxResult } from '../../lib/finance/incomeTax';

type Format = ReturnType<typeof useRegion>;

export function BandTable({ result, format }: { result: TaxResult; format: Format }) {
  return (
    <DataTable
      summary="Show tax for each band"
      headings={['Taxable income', 'Rate', 'Tax']}
      rows={result.bands.map((band) => [
        band.upTo === null
          ? `Above ${format.money(band.from, 0)}`
          : `${format.money(band.from, 0)} to ${format.money(band.upTo, 0)}`,
        format.percent(band.percent),
        format.money(band.tax),
      ])}
    />
  );
}

export function taxOutput(result: TaxResult, income: number, format: Format): Output {
  return {
    label: 'Income tax for the year',
    value: format.money(result.tax),
    rows: [
      { label: 'Taxable income', value: format.money(result.taxableIncome) },
      ...result.lines
        .filter((line) => Math.abs(line.amount) >= 0.005)
        .map((line) => ({ label: line.label, value: format.money(line.amount) })),
      { label: 'Left after income tax', value: format.money(income - result.tax) },
      {
        label: 'Tax as a share of income',
        value: format.percent(income === 0 ? 0 : (result.tax / income) * 100),
      },
    ],
    below: <BandTable result={result} format={format} />,
  };
}

const option = (value: string, label: string) => ({ value, label });

export const choices = {
  regime: {
    label: 'Tax regime',
    initial: 'new',
    options: [option('new', 'New (default)'), option('old', 'Old')],
  },
  age: {
    label: 'Your age during the tax year',
    initial: 'under60',
    options: [
      option('under60', 'Under 60'),
      option('from60', '60 to 79'),
      option('from80', '80 or over'),
    ],
  },
  status: {
    label: 'Filing status',
    initial: 'single',
    select: true,
    options: [
      option('single', 'Single'),
      option('joint', 'Married filing jointly'),
      option('separate', 'Married filing separately'),
      option('head', 'Head of household'),
    ],
  },
  ukRegion: {
    label: 'Where you live',
    initial: 'rest',
    options: [option('rest', 'England, Wales or Northern Ireland'), option('scotland', 'Scotland')],
  },
};

export const yearly = (label: string, initial: string, hint?: string) => ({
  label,
  initial,
  unit: 'money' as const,
  min: 0,
  max: 1e12,
  ...(hint ? { hint } : {}),
});

export const optionalYearly = (label: string, hint?: string) => ({
  ...yearly(label, '', hint),
  optional: true,
});
