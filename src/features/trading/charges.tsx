import { useRegion } from '../../app/region';
import { createCalculator, type Output } from '../../components/calculator/createCalculator';
import { RegionNotice } from '../../components/calculator/RegionNotice';
import type { ToolContent } from '../../components/calculator/types';
import type { RegionId } from '../../config/regions';
import {
  india,
  tradingChargesReviewed,
  tradingSources,
  type Segment,
} from '../../data/tradingCharges';
import {
  genericCharges,
  indiaCharges,
  ukCharges,
  usCharges,
  type Brokerage,
  type ChargesResult,
} from '../../lib/finance/tradingCharges';

const price = (label: string, initial: string) => ({
  label,
  hint: 'Leave blank if you are only doing the other side.',
  initial,
  unit: 'money' as const,
  min: 0,
  max: 1e9,
  optional: true,
});

const tradeFields = {
  buy: price('Buy price per unit', '1000'),
  sell: price('Sell price per unit', '1100'),
  quantity: { label: 'Quantity', initial: '100', min: 0.000001, max: 1e9 },
  flat: {
    label: 'Brokerage per order',
    initial: '20',
    unit: 'money' as const,
    min: 0,
    max: 1e6,
  },
  percent: {
    label: 'Brokerage, as a share of value',
    initial: '0.1',
    unit: '%' as const,
    min: 0,
    max: 10,
  },
  cap: {
    label: 'Most you pay per order',
    initial: '',
    unit: 'money' as const,
    min: 0,
    max: 1e6,
    optional: true,
  },
  other: {
    label: 'Other fixed charges',
    hint: 'Anything else on your bill, such as a depository (DP) charge.',
    initial: '',
    unit: 'money' as const,
    min: 0,
    max: 1e9,
    optional: true,
  },
};

const brokerChoice = (initial: Brokerage['type']) => ({
  label: 'How your broker charges',
  hint: 'This differs by broker. Check your own plan.',
  initial,
  options: [
    { value: 'none', label: 'No brokerage' },
    { value: 'flat', label: 'Fixed per order' },
    { value: 'percent', label: 'Percentage' },
  ],
});

const brokerFields = (type: string | undefined) =>
  type === 'flat' ? (['flat'] as const) : type === 'percent' ? (['percent', 'cap'] as const) : [];

const readTrade = (v: { buy: number; sell: number; quantity: number }) => ({
  buyPrice: v.buy,
  sellPrice: v.sell,
  quantity: v.quantity,
});

const readBroker = (
  type: string,
  v: { flat: number; percent: number; cap: number },
): Brokerage => ({
  type: type as Brokerage['type'],
  rate: type === 'flat' ? v.flat : v.percent,
  cap: v.cap,
});

function output(
  result: ChargesResult,
  { money, percent }: ReturnType<typeof useRegion>,
  note: string,
): Output {
  const turnover = result.buyValue + result.sellValue;
  const bothSides = result.buyValue > 0 && result.sellValue > 0;
  return {
    label: 'Total charges',
    value: money(result.charges),
    rows: [
      ...result.lines
        .filter((line) => line.amount > 0)
        .map((line) => ({ label: line.label, value: money(line.amount) })),
      {
        label: 'Charges as a share of value traded',
        value: percent((result.charges / turnover) * 100, 3),
      },
      ...(bothSides
        ? [
            {
              label: 'Profit or loss before charges',
              value: money(result.sellValue - result.buyValue),
            },
            { label: 'Profit or loss after charges', value: money(result.netProfit) },
          ]
        : []),
    ],
    note,
  };
}

const exchange = (initial: number) => ({
  label: 'Exchange charge',
  hint: 'Filled in with the NSE rate. Type your exchange’s rate if it is different.',
  initial: String(initial),
  unit: '%' as const,
  min: 0,
  max: 1,
});

const India = createCalculator({
  fields: {
    ...tradeFields,
    cashExchange: exchange(india.segments.delivery.nse),
    futuresExchange: exchange(india.segments.futures.nse),
    optionsExchange: exchange(india.segments.options.nse),
  },
  choices: {
    segment: {
      label: 'What are you trading?',
      hint: 'For options, use the premium as the price.',
      initial: 'delivery',
      select: true,
      options: [
        { value: 'delivery', label: 'Shares, delivery' },
        { value: 'intraday', label: 'Shares, intraday' },
        { value: 'futures', label: 'Equity futures' },
        { value: 'options', label: 'Equity options' },
      ],
    },
    broker: brokerChoice('flat'),
  },
  show: ({ segment, broker }) => [
    'segment',
    'buy',
    'sell',
    'quantity',
    'broker',
    ...brokerFields(broker),
    segment === 'futures'
      ? 'futuresExchange'
      : segment === 'options'
        ? 'optionsExchange'
        : 'cashExchange',
    'other',
  ],
  calculate: (v, { segment, broker }, format) =>
    output(
      indiaCharges(
        readTrade(v),
        segment as Segment,
        readBroker(broker, v),
        // Only the field on screen has a value.
        v.cashExchange + v.futuresExchange + v.optionsExchange,
        v.other,
      ),
      format,
      'Contract notes round some taxes to the nearest rupee, so yours may differ slightly. Tax on your gains is separate.',
    ),
});

const UnitedStates = createCalculator({
  fields: { ...tradeFields, flat: { ...tradeFields.flat, label: 'Commission per order' } },
  choices: {
    broker: brokerChoice('none'),
    date: {
      label: 'When do you sell?',
      hint: 'FINRA’s activity fee is paused until the end of 2026.',
      initial: new Date().getFullYear() > 2026 ? '2027' : '2026',
      options: [
        { value: '2026', label: 'By 31 December 2026' },
        { value: '2027', label: 'From 1 January 2027' },
      ],
    },
  },
  show: ({ broker }) => [
    'buy',
    'sell',
    'quantity',
    'date',
    'broker',
    ...brokerFields(broker),
    'other',
  ],
  calculate: (v, { broker, date }, format) =>
    output(
      usCharges(readTrade(v), readBroker(broker, v), date === '2027', v.other),
      format,
      'For US-listed shares. Options, exchange routing fees and tax on your gains are not included.',
    ),
});

const UnitedKingdom = createCalculator({
  fields: {
    ...tradeFields,
    flat: { ...tradeFields.flat, label: 'Dealing fee per order', initial: '5' },
  },
  choices: {
    company: {
      label: 'What are you buying?',
      hint: 'Some UK-listed investments are exempt from Stamp Duty Reserve Tax.',
      initial: 'uk',
      select: true,
      options: [
        { value: 'uk', label: 'Shares in a UK company, bought electronically' },
        { value: 'exempt', label: 'Exempt or foreign shares and funds' },
      ],
    },
    broker: brokerChoice('flat'),
  },
  show: ({ broker }) => [
    'company',
    'buy',
    'sell',
    'quantity',
    'broker',
    ...brokerFields(broker),
    'other',
  ],
  calculate: (v, { company, broker }, format) =>
    output(
      ukCharges(readTrade(v), readBroker(broker, v), company === 'uk', v.other),
      format,
      'Currency conversion fees, platform fees and tax on your gains are not included.',
    ),
});

const Elsewhere = createCalculator({
  fields: {
    ...tradeFields,
    buyTax: { label: 'Tax on buying', initial: '', unit: '%', min: 0, max: 20, optional: true },
    sellTax: { label: 'Tax on selling', initial: '', unit: '%', min: 0, max: 20, optional: true },
  },
  choices: { broker: brokerChoice('flat') },
  show: ({ broker }) => [
    'buy',
    'sell',
    'quantity',
    'broker',
    ...brokerFields(broker),
    'buyTax',
    'sellTax',
    'other',
  ],
  calculate: (v, { broker }, format) =>
    output(
      genericCharges(readTrade(v), readBroker(broker, v), v.buyTax, v.sellTax, v.other),
      format,
      'We have no checked charges for this country, so only the fees and taxes you type are counted.',
    ),
});

const forms: Partial<Record<RegionId, () => React.ReactNode>> = {
  IN: India,
  US: UnitedStates,
  GB: UnitedKingdom,
};

function Calculator() {
  const { region } = useRegion();
  const Form = forms[region] ?? Elsewhere;
  return (
    <>
      <RegionNotice />
      <Form key={region} />
    </>
  );
}

export default {
  Calculator,
  method: (
    <ul>
      <li>
        <strong>India:</strong> STT is 0.1% on both sides for delivery. On the sale only, it is
        0.025% for intraday, 0.05% for futures and 0.15% of the premium for options. Stamp duty is
        paid on the purchase: 0.015% for delivery, 0.003% for intraday and options, and 0.002% for
        futures. The SEBI fee is ₹10 per crore. GST is 18% of brokerage, exchange charges and the
        SEBI fee.
      </li>
      <li>
        <strong>United States:</strong> on sales only, an SEC fee of $20.60 per million dollars, and
        a FINRA fee of $0.000195 a share, up to $9.79, from January 2027.
      </li>
      <li>
        <strong>United Kingdom:</strong> Stamp Duty Reserve Tax of 0.5% on buying UK shares, and a
        PTM levy of £1.50 on each trade above £10,000.
      </li>
      <li>
        <strong>Other countries:</strong> only the fees and taxes you type.
      </li>
    </ul>
  ),
  assumptions: [
    'Brokerage is different for every broker and plan, so you enter your own. The figure shown first is only an example.',
    'Each side is one order. Several orders can mean several brokerage charges.',
    'The Indian exchange rate filled in is for NSE equity and equity derivatives. Options exercised at expiry, currency and commodity trades are not covered.',
    'Rates change often. Compare with a recent contract note before relying on the result.',
  ],
  example: (
    <p>
      India, delivery, no brokerage: buying 100 shares at ₹1,000 and selling at ₹1,100 has STT of
      ₹210, exchange charges of ₹6.45, a SEBI fee of ₹0.21, GST of ₹1.20 and stamp duty of ₹15. The
      total is ₹232.86, leaving a profit of ₹9,767.14.
    </p>
  ),
  sources: tradingSources,
  sourcesReviewed: tradingChargesReviewed,
} satisfies ToolContent;
