import { Injectable, computed } from '@angular/core';
import { Deadline } from '../models';
import { CrudStore } from './crud-store';

@Injectable({ providedIn: 'root' })
export class DeadlineStore extends CrudStore<Deadline> {
  protected readonly resource = 'deadlines';

  /** Scadenze ordinate per data crescente (le più urgenti prima). */
  readonly sorted = computed(() =>
    [...this.items()].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
  );

  usesTag(tagId: string): boolean {
    return this.items().some((d) => d.tagIds.includes(tagId));
  }
}
