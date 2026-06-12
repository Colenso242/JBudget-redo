import { Component, computed, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatButtonModule } from '@angular/material/button';
import { TagStore } from '../../stores/tag.store';
import { buildFrenchPlan, Installment, LoanInput } from './loan';

export interface LoanDialogResult {
  input: LoanInput;
  plan: Installment[];
}

@Component({
  selector: 'app-loan-dialog',
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Carica piano di ammortamento</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Descrizione prestito</mat-label>
          <input matInput formControlName="description" placeholder="Es. Mutuo auto" />
        </mat-form-field>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Capitale finanziato</mat-label>
            <input matInput type="number" min="1" formControlName="principal" />
            <span matTextSuffix>€</span>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Tasso annuo</mat-label>
            <input matInput type="number" min="0" step="0.01" formControlName="annualRatePct" />
            <span matTextSuffix>%</span>
          </mat-form-field>
        </div>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Numero rate (mensili)</mat-label>
            <input matInput type="number" min="1" max="480" formControlName="installments" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Prima scadenza</mat-label>
            <input matInput [matDatepicker]="picker" formControlName="firstDueDate" />
            <mat-datepicker-toggle matIconSuffix [for]="picker" />
            <mat-datepicker #picker />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Categorie</mat-label>
          <mat-select formControlName="tagIds" multiple>
            @for (node of tagStore.flat(); track node.tag.id) {
              <mat-option [value]="node.tag.id">
                <span [style.padding-left.px]="node.depth * 16">{{ node.tag.name }}</span>
              </mat-option>
            }
          </mat-select>
        </mat-form-field>
      </form>

      @if (plan().length > 0) {
        <p class="muted">
          Rata mensile: <strong>{{ plan()[0].payment | currency: 'EUR' }}</strong>
          — totale interessi: <strong>{{ totalInterest() | currency: 'EUR' }}</strong>
        </p>
        <div class="plan-preview">
          <table>
            <thead>
              <tr>
                <th>Rata</th>
                <th>Scadenza</th>
                <th>Quota capitale</th>
                <th>Interessi</th>
                <th>Importo</th>
              </tr>
            </thead>
            <tbody>
              @for (inst of plan(); track inst.index) {
                <tr>
                  <td>{{ inst.index }}</td>
                  <td>{{ inst.date | date: 'dd/MM/yyyy' }}</td>
                  <td>{{ inst.principal | currency: 'EUR' }}</td>
                  <td>{{ inst.interest | currency: 'EUR' }}</td>
                  <td>{{ inst.payment | currency: 'EUR' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton mat-dialog-close>Annulla</button>
      <button
        matButton="filled"
        [disabled]="form.invalid || plan().length === 0"
        (click)="confirm()"
      >
        Carica {{ plan().length }} rate
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .plan-preview {
      max-height: 240px;
      overflow-y: auto;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 8px;

      table {
        width: 100%;
        border-collapse: collapse;
        font: var(--mat-sys-body-small);
      }

      th, td {
        text-align: right;
        padding: 4px 10px;
      }

      th:first-child, td:first-child,
      th:nth-child(2), td:nth-child(2) {
        text-align: left;
      }

      thead th {
        position: sticky;
        top: 0;
        background: var(--mat-sys-surface-container);
      }
    }
  `,
})
export class LoanDialog {
  protected readonly tagStore = inject(TagStore);
  private readonly dialogRef = inject(MatDialogRef<LoanDialog>);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    description: ['', Validators.required],
    principal: [null as number | null, [Validators.required, Validators.min(1)]],
    annualRatePct: [null as number | null, [Validators.required, Validators.min(0)]],
    installments: [
      null as number | null,
      [Validators.required, Validators.min(1), Validators.max(480)],
    ],
    firstDueDate: [new Date(), Validators.required],
    tagIds: [[] as string[]],
  });

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly plan = computed<Installment[]>(() => {
    this.formValue();
    if (this.form.invalid) return [];
    return buildFrenchPlan(this.loanInput());
  });

  protected readonly totalInterest = computed(() =>
    this.plan().reduce((sum, inst) => sum + inst.interest, 0),
  );

  private loanInput(): LoanInput {
    const v = this.form.getRawValue();
    return {
      description: v.description.trim(),
      principal: v.principal ?? 0,
      annualRatePct: v.annualRatePct ?? 0,
      installments: v.installments ?? 0,
      firstDueDate: v.firstDueDate,
      tagIds: v.tagIds,
    };
  }

  protected confirm(): void {
    const result: LoanDialogResult = { input: this.loanInput(), plan: this.plan() };
    this.dialogRef.close(result);
  }
}
