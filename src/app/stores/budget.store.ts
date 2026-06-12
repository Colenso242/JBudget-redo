import { Injectable, computed } from '@angular/core';
import { Budget } from '../models';
import { CrudStore } from './crud-store';

@Injectable({ providedIn: 'root' })
export class BudgetStore extends CrudStore<Budget> {
  protected readonly resource = 'budgets';

  /** Budget ordinati per periodo (più recenti prima, annuali prima dei mensili). */
  readonly sorted = computed(() =>
    [...this.items()].sort(
      (a, b) => b.year - a.year || (a.month ?? 0) - (b.month ?? 0),
    ),
  );

  usesTag(tagId: string): boolean {
    return this.items().some((b) => b.tagId === tagId);
  }
}
