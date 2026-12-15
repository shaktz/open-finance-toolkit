import { MAX_AMOUNT, requireRange } from './numbers';

export interface SharedExpense {
  amount: number;
  /** Position of the payer in the list of people. */
  paidBy: number;
  sharedBy: readonly number[];
}

/**
 * Splits each expense equally and finds payments that settle every debt.
 * Works in whole cents. When an amount does not divide evenly, the first people pay 0.01 more.
 */
export function settleUp(people: number, expenses: readonly SharedExpense[]) {
  const paid = Array<number>(people).fill(0);
  const share = Array<number>(people).fill(0);
  for (const { amount, paidBy, sharedBy } of expenses) {
    requireRange('Amount', amount, 0, MAX_AMOUNT / 100);
    if (sharedBy.length === 0) throw new RangeError('Choose at least one person for each cost.');
    const cents = Math.round(Number((amount * 100).toPrecision(15)));
    const each = Math.floor(cents / sharedBy.length);
    const left = cents - each * sharedBy.length;
    paid[paidBy] = (paid[paidBy] ?? 0) + cents;
    sharedBy.forEach((person, index) => {
      share[person] = (share[person] ?? 0) + each + (index < left ? 1 : 0);
    });
  }

  const balance = paid.map((cents, person) => cents - (share[person] ?? 0));
  const open = balance.map((cents, person) => ({ person, cents }));
  const payments: { from: number; to: number; amount: number }[] = [];
  for (;;) {
    open.sort((a, b) => a.cents - b.cents || a.person - b.person);
    const debtor = open[0];
    const creditor = open.at(-1);
    if (!debtor || !creditor || debtor.cents >= 0) break;
    const cents = Math.min(-debtor.cents, creditor.cents);
    payments.push({ from: debtor.person, to: creditor.person, amount: cents / 100 });
    debtor.cents += cents;
    creditor.cents -= cents;
  }
  return {
    total: paid.reduce((sum, cents) => sum + cents, 0) / 100,
    people: paid.map((cents, person) => ({
      paid: cents / 100,
      share: (share[person] ?? 0) / 100,
    })),
    payments,
  };
}
