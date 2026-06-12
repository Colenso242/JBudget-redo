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
import { Tag } from '../../models';
import { TagStore } from '../../stores/tag.store';

export interface TagDialogData {
  /** Tag da modificare, null per crearne uno nuovo. */
  tag: Tag | null;
  /** Categoria padre preselezionata (per "aggiungi sottocategoria"). */
  parentId: string | null;
}

@Component({
  selector: 'app-tag-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.tag ? 'Modifica categoria' : 'Nuova categoria' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Categoria padre</mat-label>
          <mat-select formControlName="parentId">
            <mat-option [value]="null">Nessuna (categoria principale)</mat-option>
            @for (node of parentOptions; track node.tag.id) {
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
export class TagDialog {
  protected readonly data = inject<TagDialogData>(MAT_DIALOG_DATA);
  private readonly tagStore = inject(TagStore);
  private readonly dialogRef = inject(MatDialogRef<TagDialog>);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Esclude il tag stesso e i suoi discendenti per evitare cicli. */
  protected readonly parentOptions = this.tagStore.flat().filter((node) => {
    if (!this.data.tag) return true;
    return !this.tagStore.descendantIds(this.data.tag.id).includes(node.tag.id);
  });

  protected readonly form = this.fb.group({
    name: [this.data.tag?.name ?? '', Validators.required],
    parentId: [this.data.tag?.parentId ?? this.data.parentId],
  });

  protected save(): void {
    const v = this.form.getRawValue();
    const tag: Tag = {
      id: this.data.tag?.id ?? '',
      name: v.name.trim(),
      parentId: v.parentId,
    };
    this.dialogRef.close(tag);
  }
}
