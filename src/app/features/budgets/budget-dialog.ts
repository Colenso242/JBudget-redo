import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { Budget } from '../../models';
import { TagStore } from '../../stores/tag.store';
import { MONTH_NAMES } from '../../utils';

@Component({
  selector: 'app-budget-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Modifica budget' : 'Nuovo budget' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Categoria</mat-label>
          <mat-select formControlName="tagId">
            <mat-option [value]="null">Tutte le categorie</mat-option>
            @for (node of tagStore.flat(); track node.tag.id) {
              <mat-option [value]="node.tag.id">
                <span [style.padding-left.px]="node.depth * 16">{{ node.tag.name }}</span>
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Anno</mat-label>
            <input matInput type="number" min="2000" max="2100" formControlName="year" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Mese</mat-label>
            <mat-select formControlName="month">
              <mat-option [value]="null">Intero anno</mat-option>
              @for (name of monthNames; track $index) {
                <mat-option [value]="$index + 1">{{ name }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Uscite previste</mat-label>
            <input matInput type="number" min="0" step="0.01" formControlName="expectedExpense" />
            <span matTextSuffix>€</span>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Entrate previste</mat-label>
            <input matInput type="number" min="0" step="0.01" formControlName="expectedIncome" />
            <span matTextSuffix>€</span>
          </mat-form-field>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton mat-dialog-close>Annulla</button>
      <button matButton="filled" [disabled]="form.invalid" (click)="save()">Salva</button>
    </mat-dialog-actions>
  `,
})
export class BudgetDialog {
  protected readonly data = inject<Budget | null>(MAT_DIALOG_DATA);
  protected readonly tagStore = inject(TagStore);
  private readonly dialogRef = inject(MatDialogRef<BudgetDialog>);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly monthNames = MONTH_NAMES;

  protected readonly form = this.fb.group({
    tagId: [this.data?.tagId ?? null],
    year: [
      this.data?.year ?? new Date().getFullYear(),
      [Validators.required, Validators.min(2000), Validators.max(2100)],
    ],
    month: [this.data?.month ?? null],
    expectedExpense: [this.data?.expectedExpense ?? 0, [Validators.required, Validators.min(0)]],
    expectedIncome: [this.data?.expectedIncome ?? 0, [Validators.required, Validators.min(0)]],
  });

  protected save(): void {
    const v = this.form.getRawValue();
    const budget: Budget = { id: this.data?.id ?? '', ...v };
    this.dialogRef.close(budget);
  }
}
