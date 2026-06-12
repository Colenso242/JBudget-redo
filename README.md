# JBudget — Bilancio familiare

Applicazione Angular + TypeScript per la gestione del budget familiare:

- **Movimenti**: inserimento e consultazione di entrate/uscite con tag/categorie
  gerarchiche, movimenti programmati e caricamento di piani di ammortamento
  (rate suddivise in quota capitale e interessi, metodo francese).
- **Categorie**: gestione gerarchica dei tag (sottocategorie illimitate).
- **Budget**: spese e ricavi previsti per periodo (mese o anno) e per categoria,
  con confronto rispetto ai movimenti effettivi.
- **Scadenzario**: spese future con scadenza; il pagamento genera automaticamente
  il movimento corrispondente.
- **Statistiche**: uscite per categoria, confronto tra periodi e andamento
  mensile del bilancio (Chart.js).

## Architettura

- Angular 22 standalone components, state management con **signal store services**
  (`src/app/stores/`), UI **Angular Material**, grafici **ng2-charts/Chart.js**.
- Persistenza su backend REST mock (**json-server**, file `db.json`) tramite
  `ApiService` (`src/app/services/api.service.ts`).

## Avvio

```bash
npm install
npm run dev    # avvia json-server (porta 3000) + dev server Angular (porta 4200)
```

Poi apri `http://localhost:4200/`. In alternativa, avvia i due processi
separatamente con `npm run api` e `npm start`.

---

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.0.1.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
