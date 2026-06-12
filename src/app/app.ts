import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { TagStore } from './stores/tag.store';
import { MovementStore } from './stores/movement.store';
import { BudgetStore } from './stores/budget.store';
import { DeadlineStore } from './stores/deadline.store';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly tagStore = inject(TagStore);
  private readonly movementStore = inject(MovementStore);
  private readonly budgetStore = inject(BudgetStore);
  private readonly deadlineStore = inject(DeadlineStore);

  protected readonly loadError = signal(false);

  protected readonly navItems = [
    { path: '/movimenti', icon: 'swap_vert', label: 'Movimenti' },
    { path: '/categorie', icon: 'sell', label: 'Categorie' },
    { path: '/budget', icon: 'account_balance_wallet', label: 'Budget' },
    { path: '/scadenzario', icon: 'event', label: 'Scadenzario' },
    { path: '/statistiche', icon: 'insights', label: 'Statistiche' },
  ];

  constructor() {
    this.loadAll();
  }

  protected async loadAll(): Promise<void> {
    this.loadError.set(false);
    try {
      await Promise.all([
        this.tagStore.load(),
        this.movementStore.load(),
        this.budgetStore.load(),
        this.deadlineStore.load(),
      ]);
    } catch {
      this.loadError.set(true);
    }
  }
}
