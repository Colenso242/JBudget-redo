import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { MovementStore } from '../../stores/movement.store';
import { TagStore } from '../../stores/tag.store';
import { MONTH_NAMES, inPeriod, periodLabel } from '../../utils';

const PALETTE = [
  '#42a5f5', '#ef5350', '#66bb6a', '#ffa726', '#ab47bc',
  '#26c6da', '#ec407a', '#9ccc65', '#ff7043', '#7e57c2',
  '#78909c', '#d4e157',
];

@Component({
  selector: 'app-stats-page',
  imports: [FormsModule, MatCardModule, MatFormFieldModule, MatSelectModule, BaseChartDirective],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Statistiche</h1>
      </div>

      <div class="form-row">
        <mat-form-field appearance="outline">
          <mat-label>Periodo</mat-label>
          <mat-select [ngModel]="yearA()" (ngModelChange)="yearA.set($event)">
            @for (y of movementStore.years(); track y) {
              <mat-option [value]="y">{{ y }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Mese</mat-label>
          <mat-select [ngModel]="monthA()" (ngModelChange)="monthA.set($event)">
            <mat-option [value]="null">Intero anno</mat-option>
            @for (name of monthNames; track $index) {
              <mat-option [value]="$index + 1">{{ name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <span class="muted vs">confronta con</span>

        <mat-form-field appearance="outline">
          <mat-label>Periodo di confronto</mat-label>
          <mat-select [ngModel]="yearB()" (ngModelChange)="yearB.set($event)">
            @for (y of movementStore.years(); track y) {
              <mat-option [value]="y">{{ y }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Mese di confronto</mat-label>
          <mat-select [ngModel]="monthB()" (ngModelChange)="monthB.set($event)">
            <mat-option [value]="null">Intero anno</mat-option>
            @for (name of monthNames; track $index) {
              <mat-option [value]="$index + 1">{{ name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>

      <div class="charts-grid">
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>Uscite per categoria — {{ labelA() }}</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <div class="chart-box">
              <canvas baseChart type="doughnut" [data]="pieData()" [options]="pieOptions"></canvas>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>Confronto uscite: {{ labelA() }} vs {{ labelB() }}</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <div class="chart-box">
              <canvas baseChart type="bar" [data]="compareData()" [options]="barOptions"></canvas>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card appearance="outlined" class="span-2">
          <mat-card-header>
            <mat-card-title>Andamento mensile {{ yearA() }}</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <div class="chart-box">
              <canvas baseChart type="line" [data]="trendData()" [options]="lineOptions"></canvas>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `,
  styles: `
    .vs {
      align-self: center;
    }

    .charts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
      gap: 16px;
    }

    .span-2 {
      grid-column: 1 / -1;
    }

    .chart-box {
      position: relative;
      height: 320px;
    }
  `,
})
export class StatsPage {
  protected readonly movementStore = inject(MovementStore);
  private readonly tagStore = inject(TagStore);

  protected readonly monthNames = MONTH_NAMES;

  protected readonly yearA = signal(new Date().getFullYear());
  protected readonly monthA = signal<number | null>(null);
  protected readonly yearB = signal(new Date().getFullYear() - 1);
  protected readonly monthB = signal<number | null>(null);

  protected readonly labelA = computed(() => periodLabel(this.yearA(), this.monthA()));
  protected readonly labelB = computed(() => periodLabel(this.yearB(), this.monthB()));

  protected readonly pieOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'right' } },
  };

  protected readonly barOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
  };

  protected readonly lineOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
  };

  /**
   * Uscite del periodo aggregate per categoria radice (le sottocategorie
   * confluiscono nella radice; i movimenti senza tag in "Senza categoria").
   */
  private expensesByRootCategory(year: number, month: number | null): Map<string, number> {
    const result = new Map<string, number>();
    const rootSets = this.tagStore
      .roots()
      .map((root) => ({ name: root.name, ids: new Set(this.tagStore.descendantIds(root.id)) }));

    for (const m of this.movementStore.items()) {
      if (m.type !== 'expense' || !inPeriod(m.date, year, month)) continue;
      let matched = false;
      for (const root of rootSets) {
        if (m.tagIds.some((t) => root.ids.has(t))) {
          result.set(root.name, (result.get(root.name) ?? 0) + m.amount);
          matched = true;
        }
      }
      if (!matched) {
        result.set('Senza categoria', (result.get('Senza categoria') ?? 0) + m.amount);
      }
    }
    return result;
  }

  protected readonly pieData = computed<ChartData<'doughnut'>>(() => {
    const byCategory = this.expensesByRootCategory(this.yearA(), this.monthA());
    return {
      labels: [...byCategory.keys()],
      datasets: [{ data: [...byCategory.values()], backgroundColor: PALETTE }],
    };
  });

  protected readonly compareData = computed<ChartData<'bar'>>(() => {
    const a = this.expensesByRootCategory(this.yearA(), this.monthA());
    const b = this.expensesByRootCategory(this.yearB(), this.monthB());
    const labels = [...new Set([...a.keys(), ...b.keys()])].sort();
    return {
      labels,
      datasets: [
        {
          label: this.labelA(),
          data: labels.map((l) => a.get(l) ?? 0),
          backgroundColor: PALETTE[0],
        },
        {
          label: this.labelB(),
          data: labels.map((l) => b.get(l) ?? 0),
          backgroundColor: PALETTE[1],
        },
      ],
    };
  });

  protected readonly trendData = computed<ChartData<'line'>>(() => {
    const year = this.yearA();
    const income = Array(12).fill(0);
    const expense = Array(12).fill(0);
    for (const m of this.movementStore.items()) {
      if (Number(m.date.slice(0, 4)) !== year) continue;
      const month = Number(m.date.slice(5, 7)) - 1;
      if (m.type === 'income') income[month] += m.amount;
      else expense[month] += m.amount;
    }
    const balance = income.map((v, i) => v - expense[i]);
    return {
      labels: MONTH_NAMES.map((name) => name.slice(0, 3)),
      datasets: [
        { label: 'Entrate', data: income, borderColor: '#2e7d32', backgroundColor: '#2e7d32' },
        { label: 'Uscite', data: expense, borderColor: '#c62828', backgroundColor: '#c62828' },
        { label: 'Saldo', data: balance, borderColor: '#1565c0', backgroundColor: '#1565c0' },
      ],
    };
  });
}
