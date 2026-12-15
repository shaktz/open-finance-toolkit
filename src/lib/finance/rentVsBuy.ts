import { monthlyRate } from './growth';
import { levelPayment } from './loan';
import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

export interface RentVsBuyInput {
  monthlyRent: number;
  rentIncreasePercent: number;
  price: number;
  downPayment: number;
  buyingCostPercent: number;
  loanRatePercent: number;
  loanYears: number;
  /** Maintenance, insurance and property tax as a share of the home's value each year. */
  ownerCostPercent: number;
  homeGrowthPercent: number;
  sellingCostPercent: number;
  returnPercent: number;
  years: number;
}

/**
 * Month-by-month comparison. Both people spend the same amount each month: whoever has the
 * cheaper month invests the difference. The renter also invests the buyer's upfront cash.
 */
export function rentVsBuy(input: RentVsBuyInput) {
  requireRange('Rent', input.monthlyRent, 0, MAX_AMOUNT);
  requireRange('Price', input.price, 0.01, MAX_AMOUNT);
  requireRange('Down payment', input.downPayment, 0, input.price);
  requireWholeNumber('Loan years', input.loanYears, 1, 50);
  requireWholeNumber('Years', input.years, 1, 50);
  for (const percent of [
    input.rentIncreasePercent,
    input.buyingCostPercent,
    input.loanRatePercent,
    input.ownerCostPercent,
    input.homeGrowthPercent,
    input.sellingCostPercent,
    input.returnPercent,
  ]) {
    requireRange('Percentage', percent, -20, 100);
  }

  const loan = input.price - input.downPayment;
  const loanRate = input.loanRatePercent / 1200;
  const payment = loan === 0 ? 0 : levelPayment(loan, loanRate, input.loanYears * 12);
  const growth = 1 + monthlyRate(input.returnPercent, 1);
  const homeGrowth = (1 + input.homeGrowthPercent / 100) ** (1 / 12);
  const upfront = input.downPayment + (input.price * input.buyingCostPercent) / 100;

  let balance = loan;
  let home = input.price;
  let rent = input.monthlyRent;
  let renterInvested = upfront;
  let buyerInvested = 0;
  let rentPaid = 0;
  let ownerPaid = upfront;
  const years: { year: number; buyer: number; renter: number }[] = [];

  for (let month = 1; month <= input.years * 12; month++) {
    const interest = balance * loanRate;
    const loanPayment = balance > 0 ? Math.min(payment, balance + interest) : 0;
    balance = Math.max(0, balance + interest - loanPayment);
    if (balance < loan * 1e-9) balance = 0;
    const ownerCost = loanPayment + (home * input.ownerCostPercent) / 1200;

    renterInvested = renterInvested * growth + Math.max(0, ownerCost - rent);
    buyerInvested = buyerInvested * growth + Math.max(0, rent - ownerCost);
    rentPaid += rent;
    ownerPaid += ownerCost;
    home *= homeGrowth;

    if (month % 12 === 0) {
      rent *= 1 + input.rentIncreasePercent / 100;
      const sale = home * (1 - input.sellingCostPercent / 100);
      years.push({
        year: month / 12,
        buyer: sale - balance + buyerInvested,
        renter: renterInvested,
      });
    }
  }
  const last = years.at(-1) ?? { buyer: 0, renter: 0 };
  return {
    loanPayment: payment,
    upfront,
    homeValue: home,
    loanLeft: balance,
    rentPaid,
    ownerPaid,
    buyer: last.buyer,
    renter: last.renter,
    years,
  };
}
