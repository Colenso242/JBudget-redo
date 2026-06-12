import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Tag } from '../../models';
import { TagStore } from '../../stores/tag.store';
import { MovementStore } from '../../stores/movement.store';
import { BudgetStore } from '../../stores/budget.store';
import { DeadlineStore } from '../../stores/deadline.store';
import { TagDialog, TagDialogData } from './tag-dialog';

@Component({
  selector: 'app-tags-page',
  imports: [MatButtonModule, MatIconModule, MatListModule, MatTooltipModule],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Categorie</h1>
        <button matButton="filled" (click)="openDialog(null, null)">
          <mat-icon>add</mat-icon>
          Nuova categoria
        </button>
      </div>

      <p class="muted">
        Le categorie possono essere organizzate gerarchicamente e usate per
        classificare movimenti, budget e scadenze.
      </p>

      <mat-list>
        @for (node of tagStore.flat(); track node.tag.id) {
          <mat-list-item class="tag-row">
            <div class="tag-line" [style.padding-left.px]="node.depth * 28">
              <mat-icon class="tag-icon">{{ node.depth === 0 ? 'sell' : 'subdirectory_arrow_right' }}</mat-icon>
              <span class="tag-name">{{ node.tag.name }}</span>
              <span class="muted">{{ usageLabel(node.tag.id) }}</span>
              <span class="spacer"></span>
              <button matIconButton matTooltip="Aggiungi sottocategoria"
                      (click)="openDialog(null, node.tag.id)">
                <mat-icon>add</mat-icon>
              </button>
              <button matIconButton matTooltip="Modifica" (click)="openDialog(node.tag, null)">
                <mat-icon>edit</mat-icon>
              </button>
              <button matIconButton matTooltip="Elimina" (click)="remove(node.tag)">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          </mat-list-item>
        } @empty {
          <p class="muted">Nessuna categoria presente.</p>
        }
      </mat-list>
    </div>
  `,
  styles: `
    .tag-line {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
    }

    .tag-icon {
      color: var(--mat-sys-on-surface-variant);
    }

    .tag-name {
      font-weight: 500;
    }

    .spacer {
      flex: 1;
    }
  `,
})
export class TagsPage {
  protected readonly tagStore = inject(TagStore);
  private readonly movementStore = inject(MovementStore);
  private readonly budgetStore = inject(BudgetStore);
  private readonly deadlineStore = inject(DeadlineStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  private readonly movementCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const m of this.movementStore.items()) {
      for (const t of m.tagIds) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return counts;
  });

  protected usageLabel(tagId: string): string {
    const n = this.movementCounts().get(tagId) ?? 0;
    return n === 0 ? '' : n === 1 ? '1 movimento' : `${n} movimenti`;
  }

  protected openDialog(tag: Tag | null, parentId: string | null): void {
    const data: TagDialogData = { tag, parentId };
    this.dialog
      .open(TagDialog, { data, width: '420px' })
      .afterClosed()
      .subscribe(async (result: Tag | undefined) => {
        if (!result) return;
        if (result.id) {
          await this.tagStore.update(result);
        } else {
          const { id, ...rest } = result;
          await this.tagStore.add(rest);
        }
      });
  }

  protected async remove(tag: Tag): Promise<void> {
    if (this.tagStore.children(tag.id).length > 0) {
      this.snackBar.open('Elimina prima le sottocategorie.', 'OK', { duration: 4000 });
      return;
    }
    if (
      this.movementStore.usesTag(tag.id) ||
      this.budgetStore.usesTag(tag.id) ||
      this.deadlineStore.usesTag(tag.id)
    ) {
      this.snackBar.open(
        'Categoria in uso da movimenti, budget o scadenze: impossibile eliminarla.',
        'OK',
        { duration: 5000 },
      );
      return;
    }
    if (!confirm(`Eliminare la categoria "${tag.name}"?`)) return;
    await this.tagStore.remove(tag.id);
  }
}
