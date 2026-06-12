import { Injectable, computed } from '@angular/core';
import { Tag } from '../models';
import { CrudStore } from './crud-store';

export interface TagNode {
  tag: Tag;
  depth: number;
}

@Injectable({ providedIn: 'root' })
export class TagStore extends CrudStore<Tag> {
  protected readonly resource = 'tags';

  readonly byId = computed(() => new Map(this.items().map((t) => [t.id, t])));
  readonly roots = computed(() => this.children(null));

  /** Albero appiattito in ordine di visita, con profondità per l'indentazione. */
  readonly flat = computed<TagNode[]>(() => {
    const out: TagNode[] = [];
    const walk = (parentId: string | null, depth: number) => {
      for (const tag of this.children(parentId)) {
        out.push({ tag, depth });
        walk(tag.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  });

  children(parentId: string | null): Tag[] {
    return this.items()
      .filter((t) => t.parentId === parentId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Id del tag e di tutti i suoi discendenti (per aggregazioni gerarchiche). */
  descendantIds(id: string): string[] {
    const out = [id];
    for (const child of this.items().filter((t) => t.parentId === id)) {
      out.push(...this.descendantIds(child.id));
    }
    return out;
  }

  /** Percorso completo, es. "Casa > Utenze". */
  path(id: string): string {
    const parts: string[] = [];
    let current = this.byId().get(id);
    while (current) {
      parts.unshift(current.name);
      current = current.parentId ? this.byId().get(current.parentId) : undefined;
    }
    return parts.join(' > ');
  }

  name(id: string): string {
    return this.byId().get(id)?.name ?? '?';
  }
}
