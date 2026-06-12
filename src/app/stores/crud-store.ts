import { inject, signal } from '@angular/core';
import { ApiService } from '../services/api.service';

/**
 * Store generico basato su signal: mantiene in memoria la collezione,
 * sincronizzandola con il backend REST ad ogni operazione.
 */
export abstract class CrudStore<T extends { id: string }> {
  protected readonly api = inject(ApiService);
  protected abstract readonly resource: string;

  protected readonly _items = signal<T[]>([]);
  readonly items = this._items.asReadonly();

  async load(): Promise<void> {
    this._items.set(await this.api.list<T>(this.resource));
  }

  async add(item: Omit<T, 'id'>): Promise<T> {
    const created = await this.api.create<T>(this.resource, item);
    this._items.update((list) => [...list, created]);
    return created;
  }

  async addMany(items: Omit<T, 'id'>[]): Promise<void> {
    for (const item of items) {
      await this.add(item);
    }
  }

  async update(item: T): Promise<void> {
    await this.api.update(this.resource, item);
    this._items.update((list) => list.map((x) => (x.id === item.id ? item : x)));
  }

  async remove(id: string): Promise<void> {
    await this.api.remove(this.resource, id);
    this._items.update((list) => list.filter((x) => x.id !== id));
  }
}
