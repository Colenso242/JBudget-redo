import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Deadline } from '../../models';
import { DeadlineStore } from '../../stores/deadline.store';
import { MovementStore } from '../../stores/movement.store';
import { TagStore } from '../../stores/tag.store';
import { todayIso, toIso } from '../../utils';
import { DeadlineDialog } from './deadline-dialog';

type DeadlineStatus = 'paid' | 'overdue' | 'soon' | 'future';

const STATUS_LABELS: Record<DeadlineStatus, string> = {
  paid: 'Pagata',
  overdue: 'Scaduta',
  soon: 'In scadenza',
  future: 'Futura',
};

@Component({
  selector: 'app-deadlines-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatTooltipModule,
    MatSlideToggleModule,
  ],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Scadenzario</h1>
        <mat-slide-toggle [checked]="showPaid()" (change)="showPaid.set($event.checked)">
          Mostra pagate
        </mat-slide-toggle>
        <button matButton="filled" (click)="openDialog(null)">
          <mat-icon>add</mat-icon>
          Nuova scadenza
        </button>
      </div>

      <table mat-table [dataSource]="visible()">
        <ng-container matColumnDef="dueDate">
          <th mat-header-cell *matHeaderCellDef>Scadenza</th>
          <td mat-cell *matCellDef="let d">{{ d.dueDate | date: 'dd/MM/yyyy' }}</td>
        </ng-container>

        <ng-container matColumnDef="description">
          <th mat-header-cell *matHeaderCellDef>Descrizione</th>
          <td mat-cell *matCellDef="let d">{{ d.description }}</td>
        </ng-container>

        <ng-container matColumnDef="tags">
          <th mat-header-cell *matHeaderCellDef>Categorie</th>
          <td mat-cell *matCellDef="let d">
            <mat-chip-set>
              @for (tagId of d.tagIds; track tagId) {
                <mat-chip [matTooltip]="tagStore.path(tagId)">
                  {{ tagStore.name(tagId) }}
                </mat-chip>
              }
            </mat-chip-set>
          </td>
        </ng-container>

        <ng-container matColumnDef="amount">
          <th mat-header-cell *matHeaderCellDef class="col-amount">Importo</th>
          <td mat-cell *matCellDef="let d" class="col-amount">
            {{ d.amount | currency: 'EUR' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Stato</th>
          <td mat-cell *matCellDef="let d">
            <span class="status-chip" [class]="'status-' + status(d)">
              {{ statusLabel(d) }}
            </span>
          </td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let d" class="col-actions">
            @if (!d.paid) {
              <button matIconButton matTooltip="Segna come pagata (crea il movimento)"
                      (click)="markPaid(d)">
                <mat-icon>task_alt</mat-icon>
              </button>
            }
            <button matIconButton matTooltip="Modifica" (click)="openDialog(d)">
              <mat-icon>edit</mat-icon>
            </button>
            <button matIconButton matTooltip="Elimina" (click)="remove(d)">
              <mat-icon>delete</mat-icon>
            </button>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns"></tr>
        <tr class="mat-row" *matNoDataRow>
          <td class="mat-cell muted" [attr.colspan]="columns.length" style="padding: 16px">
            Nessuna scadenza da mostrare.
          </td>
        </tr>
      </table>
    </div>
  `,
  styles: `
    .col-amount {
      text-align: right;
    }

    .col-actions {
      white-space: nowrap;
      text-align: right;
    }

    .status-chip {
      padding: 3px 10px;
      border-radius: 12px;
      font: var(--mat-sys-label-medium);
      white-space: nowrap;
    }

    .status-paid {
      background: #e8f5e9;
      color: #2e7d32;
    }

    .status-overdue {
      background: #ffebee;
      color: #c62828;
    }

    .status-soon {
      background: #fff8e1;
      color: #b26a00;
    }

    .status-future {
      background: var(--mat-sys-surface-container);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class DeadlinesPage {
  private readonly deadlineStore = inject(DeadlineStore);
  private readonly movementStore = inject(MovementStore);
  protected readonly tagStore = inject(TagStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns = ['dueDate', 'description', 'tags', 'amount', 'status', 'actions'];
  protected readonly showPaid = signal(false);

  protected readonly visible = computed(() =>
    this.deadlineStore.sorted().filter((d) => this.showPaid() || !d.paid),
  );

  protected status(d: Deadline): DeadlineStatus {
    if (d.paid) return 'paid';
    const today = todayIso();
    if (d.dueDate < today) return 'overdue';
    const inSevenDays = toIso(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
    return d.dueDate <= inSevenDays ? 'soon' : 'future';
  }

  protected statusLabel(d: Deadline): string {
    return STATUS_LABELS[this.status(d)];
  }

  protected openDialog(deadline: Deadline | null): void {
    this.dialog
      .open(DeadlineDialog, { data: deadline, width: '480px' })
      .afterClosed()
      .subscribe(async (result: Deadline | undefined) => {
        if (!result) return;
        if (result.id) {
          await this.deadlineStore.update(result);
        } else {
          const { id, ...rest } = result;
          await this.deadlineStore.add(rest);
        }
      });
  }

  /** Registra il pagamento: crea l'uscita corrispondente e marca la scadenza. */
  protected async markPaid(deadline: Deadline): Promise<void> {
    await this.movementStore.add({
      description: deadline.description,
      type: 'expense',
      amount: deadline.amount,
      date: todayIso(),
      tagIds: deadline.tagIds,
      scheduled: false,
    });
    await this.deadlineStore.update({ ...deadline, paid: true });
    this.snackBar.open('Scadenza pagata: movimento registrato.', 'OK', { duration: 4000 });
  }

  protected async remove(deadline: Deadline): Promise<void> {
    if (!confirm(`Eliminare la scadenza "${deadline.description}"?`)) return;
    await this.deadlineStore.remove(deadline.id);
  }
}
