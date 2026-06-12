import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'movimenti' },
  {
    path: 'movimenti',
    loadComponent: () =>
      import('./features/movements/movements-page').then((m) => m.MovementsPage),
  },
  {
    path: 'categorie',
    loadComponent: () => import('./features/tags/tags-page').then((m) => m.TagsPage),
  },
  {
    path: 'budget',
    loadComponent: () =>
      import('./features/budgets/budgets-page').then((m) => m.BudgetsPage),
  },
  {
    path: 'scadenzario',
    loadComponent: () =>
      import('./features/deadlines/deadlines-page').then((m) => m.DeadlinesPage),
  },
  {
    path: 'statistiche',
    loadComponent: () =>
      import('./features/stats/stats-page').then((m) => m.StatsPage),
  },
  { path: '**', redirectTo: 'movimenti' },
];
