import { Injectable, computed } from '@angular/core';
import { Movement, signedAmount } from '../models';
import { inPeriod } from '../utils';
import { CrudStore } from './crud-store';

@Injectable({ providedIn: 'root' })
export class MovementStore extends CrudStore<Movement> {
  protected readonly resource = 'movements';

  /** Movimenti ordinati per data decrescente. */
  readonly sorted = computed(() =>
    [...this.items()].sort((a, b) => b.date.localeCompare(a.date)),
  );

  /** Anni per cui esistono movimenti (per i selettori di periodo). */
  readonly years = computed(() => {
    const ys = new Set(this.items().map((m) => Number(m.date.slice(0, 4))));
    ys.add(new Date().getFullYear());
    return [...ys].sort((a, b) => b - a);
  });

  /**
   * Totali (entrate, uscite, saldo) per periodo, limitati alle categorie
   * indicate (incluse nei loro discendenti, calcolati dal chiamante).
   * tagIds null = tutte le categorie.
   */
  totals(year: number, month: number | null, tagIds: ReadonlySet<string> | null): {
    income: number;
    expense: number;
    balance: number;
  } {
    let income = 0;
    let expense = 0;
    for (const m of this.items()) {
      if (!inPeriod(m.date, year, month)) continue;
      if (tagIds && !m.tagIds.some((t) => tagIds.has(t))) continue;
      if (m.type === 'income') income += m.amount;
      else expense += m.amount;
    }
    return { income, expense, balance: income - expense };
  }

  usesTag(tagId: string): boolean {
    return this.items().some((m) => m.tagIds.includes(tagId));
  }
}

export { signedAmount };
