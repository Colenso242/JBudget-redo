import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Movement, MovementType } from '../../models';
import { MovementStore } from '../../stores/movement.store';
import { TagStore } from '../../stores/tag.store';
import { toIso, todayIso } from '../../utils';
import { MovementDialog } from './movement-dialog';
import { LoanDialog, LoanDialogResult } from './loan-dialog';

@Component({
  selector: 'app-movements-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    FormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatChipsModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Movimenti</h1>
        <button matButton="outlined" (click)="openLoanDialog()">
          <mat-icon>request_quote</mat-icon>
          Piano ammortamento
        </button>
        <button matButton="filled" (click)="openDialog(null)">
          <mat-icon>add</mat-icon>
          Nuovo movimento
        </button>
      </div>

      <div class="form-row">
        <mat-form-field appearance="outline">
          <mat-label>Cerca</mat-label>
          <input matInput [ngModel]="search()" (ngModelChange)="search.set($event)" />
          <mat-icon matIconSuffix>search</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Categoria</mat-label>
          <mat-select [ngModel]="tagFilter()" (ngModelChange)="tagFilter.set($event)">
            <mat-option [value]="null">Tutte</mat-option>
            @for (node of tagStore.flat(); track node.tag.id) {
              <mat-option [value]="node.tag.id">
                <span [style.padding-left.px]="node.depth * 16">{{ node.tag.name }}</span>
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Tipo</mat-label>
          <mat-select [ngModel]="typeFilter()" (ngModelChange)="typeFilter.set($event)">
            <mat-option value="all">Tutti</mat-option>
            <mat-option value="income">Entrate</mat-option>
            <mat-option value="expense">Uscite</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Dal</mat-label>
          <input
            matInput
            [matDatepicker]="fromPicker"
            [ngModel]="from()"
            (ngModelChange)="from.set($event)"
          />
          <mat-datepicker-toggle matIconSuffix [for]="fromPicker" />
          <mat-datepicker #fromPicker />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Al</mat-label>
          <input
            matInput
            [matDatepicker]="toPicker"
            [ngModel]="to()"
            (ngModelChange)="to.set($event)"
          />
          <mat-datepicker-toggle matIconSuffix [for]="toPicker" />
          <mat-datepicker #toPicker />
        </mat-form-field>
      </div>

      <div class="totals">
        <span>Entrate: <strong class="amount-income">{{ totals().income | currency: 'EUR' }}</strong></span>
        <span>Uscite: <strong class="amount-expense">{{ totals().expense | currency: 'EUR' }}</strong></span>
        <span>
          Saldo:
          <strong [class]="totals().balance >= 0 ? 'amount-income' : 'amount-expense'">
            {{ totals().balance | currency: 'EUR' }}
          </strong>
        </span>
      </div>

      <table mat-table [dataSource]="filtered()">
        <ng-container matColumnDef="date">
          <th mat-header-cell *matHeaderCellDef>Data</th>
          <td mat-cell *matCellDef="let m">
            {{ m.date | date: 'dd/MM/yyyy' }}
            @if (m.scheduled) {
              <mat-icon class="scheduled-icon" matTooltip="Movimento programmato">schedule</mat-icon>
            }
          </td>
        </ng-container>

        <ng-container matColumnDef="description">
          <th mat-header-cell *matHeaderCellDef>Descrizione</th>
          <td mat-cell *matCellDef="let m">
            {{ m.description }}
            @if (m.principal != null) {
              <div class="muted">
                Quota capitale {{ m.principal | currency: 'EUR' }} ·
                Interessi {{ m.interest | currency: 'EUR' }}
              </div>
            }
          </td>
        </ng-container>

        <ng-container matColumnDef="tags">
          <th mat-header-cell *matHeaderCellDef>Categorie</th>
          <td mat-cell *matCellDef="let m">
            <mat-chip-set>
              @for (tagId of m.tagIds; track tagId) {
                <mat-chip [matTooltip]="tagStore.path(tagId)">
                  {{ tagStore.name(tagId) }}
                </mat-chip>
              }
            </mat-chip-set>
          </td>
        </ng-container>

        <ng-container matColumnDef="amount">
          <th mat-header-cell *matHeaderCellDef class="col-amount">Importo</th>
          <td mat-cell *matCellDef="let m" class="col-amount">
            <span [class]="m.type === 'income' ? 'amount-income' : 'amount-expense'">
              {{ (m.type === 'income' ? m.amount : -m.amount) | currency: 'EUR' }}
            </span>
          </td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let m" class="col-actions">
            <button matIconButton matTooltip="Modifica" (click)="openDialog(m)">
              <mat-icon>edit</mat-icon>
            </button>
            <button matIconButton matTooltip="Elimina" (click)="remove(m)">
              <mat-icon>delete</mat-icon>
            </button>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns"></tr>
        <tr class="mat-row" *matNoDataRow>
          <td class="mat-cell muted" [attr.colspan]="columns.length" style="padding: 16px">
            Nessun movimento trovato.
          </td>
        </tr>
      </table>
    </div>
  `,
  styles: `
    .totals {
      display: flex;
      gap: 24px;
      padding: 8px 4px;
    }

    .scheduled-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      vertical-align: text-bottom;
      color: var(--mat-sys-on-surface-variant);
    }

    .col-amount {
      text-align: right;
    }

    .col-actions {
      white-space: nowrap;
      text-align: right;
    }
  `,
})
export class MovementsPage {
  protected readonly movementStore = inject(MovementStore);
  protected readonly tagStore = inject(TagStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns = ['date', 'description', 'tags', 'amount', 'actions'];

  protected readonly search = signal('');
  protected readonly tagFilter = signal<string | null>(null);
  protected readonly typeFilter = signal<'all' | MovementType>('all');
  protected readonly from = signal<Date | null>(null);
  protected readonly to = signal<Date | null>(null);

  protected readonly filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    const tagId = this.tagFilter();
    const tagSet = tagId ? new Set(this.tagStore.descendantIds(tagId)) : null;
    const type = this.typeFilter();
    const fromIso = this.from() ? toIso(this.from()!) : null;
    const toIsoDate = this.to() ? toIso(this.to()!) : null;

    return this.movementStore.sorted().filter((m) => {
      if (text && !m.description.toLowerCase().includes(text)) return false;
      if (tagSet && !m.tagIds.some((t) => tagSet.has(t))) return false;
      if (type !== 'all' && m.type !== type) return false;
      if (fromIso && m.date < fromIso) return false;
      if (toIsoDate && m.date > toIsoDate) return false;
      return true;
    });
  });

  protected readonly totals = computed(() => {
    let income = 0;
    let expense = 0;
    for (const m of this.filtered()) {
      if (m.type === 'income') income += m.amount;
      else expense += m.amount;
    }
    return { income, expense, balance: income - expense };
  });

  protected openDialog(movement: Movement | null): void {
    this.dialog
      .open(MovementDialog, { data: movement, width: '480px' })
      .afterClosed()
      .subscribe(async (result: Movement | undefined) => {
        if (!result) return;
        if (result.id) {
          await this.movementStore.update(result);
        } else {
          const { id, ...rest } = result;
          await this.movementStore.add(rest);
        }
      });
  }

  protected openLoanDialog(): void {
    this.dialog
      .open(LoanDialog, { width: '560px' })
      .afterClosed()
      .subscribe(async (result: LoanDialogResult | undefined) => {
        if (!result) return;
        const today = todayIso();
        const n = result.plan.length;
        await this.movementStore.addMany(
          result.plan.map((inst) => ({
            description: `${result.input.description} – rata ${inst.index}/${n}`,
            type: 'expense' as const,
            amount: inst.payment,
            date: inst.date,
            tagIds: result.input.tagIds,
            scheduled: inst.date > today,
            principal: inst.principal,
            interest: inst.interest,
          })),
        );
        this.snackBar.open(`Caricate ${n} rate del piano di ammortamento.`, 'OK', {
          duration: 4000,
        });
      });
  }

  protected async remove(movement: Movement): Promise<void> {
    if (!confirm(`Eliminare il movimento "${movement.description}"?`)) return;
    await this.movementStore.remove(movement.id);
  }
}
