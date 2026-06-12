export type MovementType = 'income' | 'expense';

/** Categoria/tag, organizzabile in gerarchia tramite parentId. */
export interface Tag {
  id: string;
  name: string;
  parentId: string | null;
}

/** Movimento (entrata o uscita), eventualmente programmato per una data futura. */
export interface Movement {
  id: string;
  description: string;
  type: MovementType;
  /** Importo sempre positivo: il segno è dato da `type`. */
  amount: number;
  /** Data in formato ISO yyyy-MM-dd. */
  date: string;
  tagIds: string[];
  /** Movimento programmato (es. rata di un piano di ammortamento). */
  scheduled: boolean;
  /** Quota rimborso capitale, per le rate di un prestito. */
  principal?: number;
  /** Quota interessi, per le rate di un prestito. */
  interest?: number;
}

/** Budget previsto per un periodo (mese o intero anno) e una categoria (o tutte). */
export interface Budget {
  id: string;
  /** null = tutte le categorie. */
  tagId: string | null;
  year: number;
  /** 1-12, null = intero anno. */
  month: number | null;
  expectedExpense: number;
  expectedIncome: number;
}

/** Voce dello scadenzario: spesa futura con relativa scadenza. */
export interface Deadline {
  id: string;
  description: string;
  amount: number;
  dueDate: string;
  tagIds: string[];
  paid: boolean;
}

export function signedAmount(m: Movement): number {
  return m.type === 'income' ? m.amount : -m.amount;
}
