import { Component, computed, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { Budget } from '../../models';
import { BudgetStore } from '../../stores/budget.store';
import { MovementStore } from '../../stores/movement.store';
import { TagStore } from '../../stores/tag.store';
import { periodLabel } from '../../utils';
import { BudgetDialog } from './budget-dialog';

interface BudgetRow {
  budget: Budget;
  periodLabel: string;
  categoryLabel: string;
  actualExpense: number;
  actualIncome: number;
  /** Percentuale di utilizzo delle uscite previste, limitata a 100 per la barra. */
  expensePct: number;
  overBudget: boolean;
}

@Component({
  selector: 'app-budgets-page',
  imports: [
    CurrencyPipe,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Budget</h1>
        <button matButton="filled" (click)="openDialog(null)">
          <mat-icon>add</mat-icon>
          Nuovo budget
        </button>
      </div>

      <p class="muted">
        Confronto tra spese/ricavi previsti ed effettivi per periodo e categoria
        (le sottocategorie sono incluse nel conteggio).
      </p>

      <table mat-table [dataSource]="rows()">
        <ng-container matColumnDef="period">
          <th mat-header-cell *matHeaderCellDef>Periodo</th>
          <td mat-cell *matCellDef="let r">{{ r.periodLabel }}</td>
        </ng-container>

        <ng-container matColumnDef="category">
          <th mat-header-cell *matHeaderCellDef>Categoria</th>
          <td mat-cell *matCellDef="let r">{{ r.categoryLabel }}</td>
        </ng-container>

        <ng-container matColumnDef="expense">
          <th mat-header-cell *matHeaderCellDef>Uscite (effettive / previste)</th>
          <td mat-cell *matCellDef="let r" class="col-progress">
            <div [class.over-budget]="r.overBudget">
              {{ r.actualExpense | currency: 'EUR' }} /
              {{ r.budget.expectedExpense | currency: 'EUR' }}
              @if (r.overBudget) {
                <mat-icon class="warn-icon" matTooltip="Budget superato!">warning</mat-icon>
              }
            </div>
            @if (r.budget.expectedExpense > 0) {
              <mat-progress-bar
                [mode]="'determinate'"
                [value]="r.expensePct"
                [color]="r.overBudget ? 'warn' : 'primary'"
              />
            }
          </td>
        </ng-container>

        <ng-container matColumnDef="income">
          <th mat-header-cell *matHeaderCellDef>Entrate (effettive / previste)</th>
          <td mat-cell *matCellDef="let r">
            {{ r.actualIncome | currency: 'EUR' }} /
            {{ r.budget.expectedIncome | currency: 'EUR' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let r" class="col-actions">
            <button matIconButton matTooltip="Modifica" (click)="openDialog(r.budget)">
              <mat-icon>edit</mat-icon>
            </button>
            <button matIconButton matTooltip="Elimina" (click)="remove(r.budget)">
              <mat-icon>delete</mat-icon>
            </button>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns"></tr>
        <tr class="mat-row" *matNoDataRow>
          <td class="mat-cell muted" [attr.colspan]="columns.length" style="padding: 16px">
            Nessun budget configurato.
          </td>
        </tr>
      </table>
    </div>
  `,
  styles: `
    .col-progress {
      min-width: 240px;
      padding-top: 8px;
      padding-bottom: 8px;
    }

    .over-budget {
      color: #c62828;
      font-weight: 500;
    }

    .warn-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      vertical-align: text-bottom;
    }

    .col-actions {
      white-space: nowrap;
      text-align: right;
    }
  `,
})
export class BudgetsPage {
  private readonly budgetStore = inject(BudgetStore);
  private readonly movementStore = inject(MovementStore);
  private readonly tagStore = inject(TagStore);
  private readonly dialog = inject(MatDialog);

  protected readonly columns = ['period', 'category', 'expense', 'income', 'actions'];

  protected readonly rows = computed<BudgetRow[]>(() =>
    this.budgetStore.sorted().map((budget) => {
      const tagSet = budget.tagId
        ? new Set(this.tagStore.descendantIds(budget.tagId))
        : null;
      const totals = this.movementStore.totals(budget.year, budget.month, tagSet);
      const overBudget =
        budget.expectedExpense > 0 && totals.expense > budget.expectedExpense;
      return {
        budget,
        periodLabel: periodLabel(budget.year, budget.month),
        categoryLabel: budget.tagId ? this.tagStore.path(budget.tagId) : 'Tutte le categorie',
        actualExpense: totals.expense,
        actualIncome: totals.income,
        expensePct:
          budget.expectedExpense > 0
            ? Math.min(100, (totals.expense / budget.expectedExpense) * 100)
            : 0,
        overBudget,
      };
    }),
  );

  protected openDialog(budget: Budget | null): void {
    this.dialog
      .open(BudgetDialog, { data: budget, width: '480px' })
      .afterClosed()
      .subscribe(async (result: Budget | undefined) => {
        if (!result) return;
        if (result.id) {
          await this.budgetStore.update(result);
        } else {
          const { id, ...rest } = result;
          await this.budgetStore.add(rest);
        }
      });
  }

  protected async remove(budget: Budget): Promise<void> {
    if (!confirm('Eliminare questo budget?')) return;
    await this.budgetStore.remove(budget.id);
  }
}
