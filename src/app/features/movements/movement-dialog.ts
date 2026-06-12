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
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatRadioModule } from '@angular/material/radio';
import { Movement, MovementType } from '../../models';
import { TagStore } from '../../stores/tag.store';
import { toIso } from '../../utils';

/** Risultato del dialog: movimento da creare (id vuoto) o aggiornare. */
@Component({
  selector: 'app-movement-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatCheckboxModule,
    MatButtonModule,
    MatRadioModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Modifica movimento' : 'Nuovo movimento' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-radio-group formControlName="type" class="form-row">
          <mat-radio-button value="expense">Uscita</mat-radio-button>
          <mat-radio-button value="income">Entrata</mat-radio-button>
        </mat-radio-group>

        <mat-form-field appearance="outline">
          <mat-label>Descrizione</mat-label>
          <input matInput formControlName="description" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Importo</mat-label>
          <input matInput type="number" min="0.01" step="0.01" formControlName="amount" />
          <span matTextSuffix>€</span>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Data</mat-label>
          <input matInput [matDatepicker]="picker" formControlName="date" />
          <mat-datepicker-toggle matIconSuffix [for]="picker" />
          <mat-datepicker #picker />
        </mat-form-field>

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

        <mat-checkbox formControlName="scheduled">
          Movimento programmato (futuro)
        </mat-checkbox>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton mat-dialog-close>Annulla</button>
      <button matButton="filled" [disabled]="form.invalid" (click)="save()">Salva</button>
    </mat-dialog-actions>
  `,
})
export class MovementDialog {
  protected readonly data = inject<Movement | null>(MAT_DIALOG_DATA);
  protected readonly tagStore = inject(TagStore);
  private readonly dialogRef = inject(MatDialogRef<MovementDialog>);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    type: ['expense' as MovementType, Validators.required],
    description: ['', Validators.required],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    date: [new Date(), Validators.required],
    tagIds: [[] as string[]],
    scheduled: [false],
  });

  constructor() {
    if (this.data) {
      this.form.patchValue({ ...this.data, date: new Date(this.data.date) });
    }
  }

  protected save(): void {
    const v = this.form.getRawValue();
    const movement: Movement = {
      id: this.data?.id ?? '',
      type: v.type,
      description: v.description.trim(),
      amount: v.amount!,
      date: toIso(v.date),
      tagIds: v.tagIds,
      scheduled: v.scheduled,
      principal: this.data?.principal,
      interest: this.data?.interest,
    };
    this.dialogRef.close(movement);
  }
}
