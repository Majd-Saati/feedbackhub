import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Category, Status, Taxonomy } from '../../../core/startup/startup.models';

/** Categories and statuses follow the same rules. Only statuses have a color and a default. */
export type TaxonomyKind = keyof Taxonomy;
export type TaxonomyItem = Category & Partial<Pick<Status, 'color' | 'isDefault'>>;
export type TaxonomyInput = Pick<TaxonomyItem, 'name' | 'color'>;
export type TaxonomyChanges = Partial<TaxonomyInput & Pick<TaxonomyItem, 'isActive'>>;

@Injectable({ providedIn: 'root' })
export class TaxonomyApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin`;

  create(kind: TaxonomyKind, input: TaxonomyInput): Observable<TaxonomyItem> {
    return this.http.post<TaxonomyItem>(`${this.url}/${kind}`, input);
  }

  update(kind: TaxonomyKind, id: string, changes: TaxonomyChanges): Observable<TaxonomyItem> {
    return this.http.patch<TaxonomyItem>(`${this.url}/${kind}/${id}`, changes);
  }

  remove(kind: TaxonomyKind, id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${kind}/${id}`);
  }

  /** Every ID, including the retired ones, in the new order. */
  reorder(kind: TaxonomyKind, ids: string[]): Observable<TaxonomyItem[]> {
    return this.http.put<TaxonomyItem[]>(`${this.url}/${kind}/order`, { ids });
  }

  makeDefault(statusId: string): Observable<TaxonomyItem> {
    return this.http.put<TaxonomyItem>(`${this.url}/statuses/${statusId}/default`, null);
  }
}
