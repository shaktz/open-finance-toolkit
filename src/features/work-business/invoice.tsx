import { useId, useState, type ReactNode } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { NumberField } from '../../components/calculator/fields';
import { TextField, useRows } from '../../components/calculator/rows';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import type { RegionId } from '../../config/regions';
import { regions } from '../../config/regions';
import { invoiceTotals } from '../../lib/finance/business';

const taxNames: Record<RegionId, string> = {
  IN: 'GST',
  US: 'Sales tax',
  GB: 'VAT',
  CA: 'GST/HST',
  AU: 'GST',
  EU: 'VAT',
  OTHER: 'Tax',
};

/** A date as yyyy-mm-dd on the user's own calendar. */
function isoDate(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const part = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}`;
}

const showDate = (iso: string, region: RegionId) => {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(region === 'OTHER' ? 'en-GB' : regions[region].locale, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(date);
};

const initialText = {
  number: 'INV-001',
  seller: 'Your business name',
  sellerDetails: 'Address\nEmail or phone\nTax number, if you have one',
  client: 'Client name',
  clientDetails: 'Client address\nClient tax number, if needed',
  notes: 'Bank details or payment link\nThank you for your business.',
};

type TextKey = keyof typeof initialText;

function Lines({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      <textarea
        id={id}
        rows={4}
        maxLength={600}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-1 block w-full rounded-lg border border-field bg-surface px-3 py-2"
      />
    </div>
  );
}

function Party({ title, name, details }: { title: string; name: string; details: string }) {
  return (
    <div>
      <p className="text-sm text-muted">{title}</p>
      <p className="font-semibold wrap-anywhere">{name}</p>
      <p className="text-sm wrap-anywhere whitespace-pre-line">{details}</p>
    </div>
  );
}

const Amount = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex justify-between gap-6 py-1">
    <dt>{label}</dt>
    <dd className="tabular-nums">{children}</dd>
  </div>
);

function Calculator() {
  const { region, money, number, percent } = useRegion();
  const [text, setText] = useState(initialText);
  const [issued, setIssued] = useState(() => isoDate(0));
  const [due, setDue] = useState(() => isoDate(14));
  const set = (key: TextKey) => (value: string) =>
    setText((current) => ({ ...current, [key]: value }));
  const fields = useFields({
    discount: {
      label: 'Discount on everything',
      initial: '',
      unit: '%',
      min: 0,
      max: 100,
      optional: true,
    },
  });
  const items = useRows({
    item: 'Item',
    text: { name: { label: 'Description' } },
    numbers: {
      quantity: { label: 'Quantity or hours', min: 0, max: 1e7 },
      price: { label: 'Price each, before tax', unit: 'money', min: 0, max: 1e10 },
      tax: { label: 'Tax rate', unit: '%', min: 0, max: 100, optional: true },
    },
    initial: [
      { name: 'Design work', quantity: '10', price: '80', tax: '' },
      { name: 'Website setup', quantity: '1', price: '200', tax: '' },
    ],
  });

  const rows = items.read();
  const values = fields.read('discount');
  const named = text.number.trim() && text.seller.trim() && text.client.trim();
  const dates = showDate(issued, region) && showDate(due, region);
  const { result, error } = attempt(
    rows && values && named && dates ? { rows, values } : null,
    (input) => {
      const lines = input.rows.map((row) => ({
        name: row.name,
        quantity: row.quantity ?? 0,
        price: row.price ?? 0,
        taxPercent: row.tax ?? 0,
      }));
      return { lines, ...invoiceTotals(lines, input.values.discount) };
    },
  );
  const taxName = taxNames[region];
  const hasTax = result !== null && result.taxes.length > 0;

  const print = () => {
    // Browsers use the page title as the suggested file name.
    const title = document.title;
    document.title = `Invoice ${text.number.trim()}`;
    window.print();
    document.title = title;
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <div className="grid gap-5">
        <h2 className="text-2xl font-semibold">Invoice details</h2>
        <TextField
          column={{ label: 'Invoice number' }}
          value={text.number}
          onChange={set('number')}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            column={{ label: 'Invoice date', type: 'date' }}
            value={issued}
            onChange={setIssued}
          />
          <TextField column={{ label: 'Pay by', type: 'date' }} value={due} onChange={setDue} />
        </div>
        <TextField column={{ label: 'From' }} value={text.seller} onChange={set('seller')} />
        <Lines
          label="Your details"
          hint="Address, contact and tax number."
          value={text.sellerDetails}
          onChange={set('sellerDetails')}
        />
        <TextField column={{ label: 'Bill to' }} value={text.client} onChange={set('client')} />
        <Lines label="Client details" value={text.clientDetails} onChange={set('clientDetails')} />
        <h2 className="text-2xl font-semibold">Items</h2>
        {items.editor}
        <NumberField {...fields.field('discount')} />
        <Lines label="How to pay, and notes" value={text.notes} onChange={set('notes')} />
      </div>

      <div className="lg:sticky lg:top-6">
        <div aria-live="polite">
          {result ? (
            <p className="text-xl">
              Total to pay: <strong className="tabular-nums">{money(result.total)}</strong>
            </p>
          ) : (
            <p className="rounded-lg border border-note-line bg-note p-6 font-semibold">
              {error ?? 'Fix the marked fields to see the invoice.'}
            </p>
          )}
        </div>
        {result && (
          <>
            <button
              type="button"
              onClick={print}
              className="mt-4 min-h-11 rounded-full bg-forest px-6 font-semibold text-white hover:underline"
            >
              Print or save as PDF
            </button>
            <p className="mt-2 text-sm text-muted">
              In the window that opens, choose “Save as PDF” as the printer. Nothing is uploaded.
            </p>
            <section
              aria-label="Invoice preview"
              className="print-sheet mt-5 border border-line bg-surface p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <p className="font-serif text-3xl font-semibold">Invoice</p>
                <dl className="text-sm">
                  <Amount label="Number">{text.number}</Amount>
                  <Amount label="Date">{showDate(issued, region)}</Amount>
                  <Amount label="Pay by">{showDate(due, region)}</Amount>
                </dl>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-6">
                <Party title="From" name={text.seller} details={text.sellerDetails} />
                <Party title="Bill to" name={text.client} details={text.clientDetails} />
              </div>
              <table className="mt-6 w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-right">
                    <th scope="col" className="py-2 text-left">
                      Item
                    </th>
                    <th scope="col" className="px-2 py-2">
                      Qty
                    </th>
                    <th scope="col" className="px-2 py-2">
                      Price
                    </th>
                    {hasTax && (
                      <th scope="col" className="px-2 py-2">
                        {taxName}
                      </th>
                    )}
                    <th scope="col" className="py-2">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.lines.map((line, index) => (
                    <tr key={index} className="border-b border-line text-right tabular-nums">
                      <td className="py-2 text-left wrap-anywhere">{line.name}</td>
                      <td className="px-2 py-2">{number(line.quantity)}</td>
                      <td className="px-2 py-2">{money(line.price)}</td>
                      {hasTax && <td className="px-2 py-2">{percent(line.taxPercent)}</td>}
                      <td className="py-2">{money(result.amounts[index] ?? 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <dl className="mt-4 ml-auto max-w-xs text-sm">
                {(hasTax || result.discount > 0) && (
                  <Amount label="Subtotal">{money(result.subtotal)}</Amount>
                )}
                {result.discount > 0 && <Amount label="Discount">{money(-result.discount)}</Amount>}
                {result.taxes.map((item) => (
                  <Amount
                    key={item.ratePercent}
                    label={`${taxName} ${percent(item.ratePercent)} on ${money(item.base)}`}
                  >
                    {money(item.tax)}
                  </Amount>
                ))}
                <div className="mt-1 flex justify-between gap-6 border-t border-ink pt-2 text-lg font-semibold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{money(result.total)}</dd>
                </div>
              </dl>
              {text.notes.trim() && (
                <p className="mt-6 border-t border-line pt-4 text-sm wrap-anywhere whitespace-pre-line">
                  {text.notes}
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default {
  Calculator,
  method: (
    <p>
      Amount = quantity × price. The discount is taken off each amount, and then tax is worked out
      once for each tax rate. Every step is rounded to 0.01, so the lines add up to the total.
    </p>
  ),
  assumptions: [
    'Change the country at the top of the page to change the currency and the name of the tax.',
    'Many countries have rules for tax invoices, such as your tax number, item codes or a split into CGST and SGST in India. Check what yours needs.',
    'Only charge VAT, GST or sales tax if you are registered to do so.',
    'This is not e-invoicing software and does not send anything to a tax office.',
    'Nothing is remembered when you leave the page. Save the PDF, and keep your own list of invoice numbers.',
  ],
  example: (
    <p>
      10 hours at 80 and one item at 200 come to 1,000. With a 10% discount and 18% tax, the total
      is 900 + 162 = 1,062.
    </p>
  ),
} satisfies ToolContent;
