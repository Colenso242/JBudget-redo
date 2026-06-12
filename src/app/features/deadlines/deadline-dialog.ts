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
import { MatButtonModule } from '@angular/material/button';
import { Deadline } from '../../models';
import { TagStore } from '../../stores/tag.store';
import { toIso } from '../../utils';

@Component({
  selector: 'app-deadline-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Modifica scadenza' : 'Nuova scadenza' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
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
          <mat-label>Scadenza</mat-label>
          <input matInput [matDatepicker]="picker" formControlName="dueDate" />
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
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton mat-dialog-close>Annulla</button>
      <button matButton="filled" [disabled]="form.invalid" (click)="save()">Salva</button>
    </mat-dialog-actions>
  `,
})
export class DeadlineDialog {
  protected readonly data = inject<Deadline | null>(MAT_DIALOG_DATA);
  protected readonly tagStore = inject(TagStore);
  private readonly dialogRef = inject(MatDialogRef<DeadlineDialog>);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    description: [this.data?.description ?? '', Validators.required],
    amount: [this.data?.amount ?? null, [Validators.required, Validators.min(0.01)]],
    dueDate: [this.data ? new Date(this.data.dueDate) : new Date(), Validators.required],
    tagIds: [this.data?.tagIds ?? []],
  });

  protected save(): void {
    const v = this.form.getRawValue();
    const deadline: Deadline = {
      id: this.data?.id ?? '',
      description: v.description.trim(),
      amount: v.amount!,
      dueDate: toIso(v.dueDate),
      tagIds: v.tagIds,
      paid: this.data?.paid ?? false,
    };
    this.dialogRef.close(deadline);
  }
}
