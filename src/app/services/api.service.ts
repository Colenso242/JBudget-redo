import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/**
 * Accesso CRUD generico al backend REST (json-server).
 * Ogni risorsa è una collezione di entità identificate da `id` stringa.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000';

  list<T>(resource: string): Promise<T[]> {
    return firstValueFrom(this.http.get<T[]>(`${this.baseUrl}/${resource}`));
  }

  /** L'id viene assegnato dal server e restituito nell'entità creata. */
  create<T extends { id: string }>(resource: string, item: Omit<T, 'id'>): Promise<T> {
    return firstValueFrom(this.http.post<T>(`${this.baseUrl}/${resource}`, item));
  }

  update<T extends { id: string }>(resource: string, item: T): Promise<T> {
    return firstValueFrom(this.http.put<T>(`${this.baseUrl}/${resource}/${item.id}`, item));
  }

  remove(resource: string, id: string): Promise<unknown> {
    return firstValueFrom(this.http.delete(`${this.baseUrl}/${resource}/${id}`));
  }
}
