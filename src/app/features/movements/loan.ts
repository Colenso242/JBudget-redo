import { addMonths, round2, toIso } from '../../utils';

export interface LoanInput {
  description: string;
  principal: number;
  annualRatePct: number;
  installments: number;
  firstDueDate: Date;
  tagIds: string[];
}

export interface Installment {
  index: number;
  date: string;
  payment: number;
  principal: number;
  interest: number;
}

/**
 * Piano di ammortamento alla francese: rata costante, quota interessi
 * calcolata sul capitale residuo. L'ultima rata assorbe gli arrotondamenti.
 */
export function buildFrenchPlan(input: LoanInput): Installment[] {
  const { principal, annualRatePct, installments: n } = input;
  if (principal <= 0 || n <= 0 || annualRatePct < 0) return [];

  const i = annualRatePct / 100 / 12;
  const payment = i === 0 ? principal / n : (principal * i) / (1 - Math.pow(1 + i, -n));

  const plan: Installment[] = [];
  let remaining = principal;
  for (let k = 1; k <= n; k++) {
    const interest = round2(remaining * i);
    const principalShare = k === n ? round2(remaining) : round2(payment - interest);
    remaining = round2(remaining - principalShare);
    plan.push({
      index: k,
      date: toIso(addMonths(input.firstDueDate, k - 1)),
      payment: round2(principalShare + interest),
      principal: principalShare,
      interest,
    });
  }
  return plan;
}
