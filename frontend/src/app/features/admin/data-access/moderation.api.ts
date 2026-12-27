import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SKIP_ERROR_TOAST } from '../../../core/errors/error.interceptor';
import { Page } from '../../../core/http/page';
import { CurrentUser } from '../../../core/startup/startup.models';

export interface PendingComment {
  id: string;
  body: string;
  author: Pick<CurrentUser, 'id' | 'displayName' | 'avatarUrl'>;
  request: { id: string; title: string };
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class ModerationApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/comments`;

  /** Oldest first. The page shows its own error, with a retry. */
  listPending(page: number, pageSize: number): Observable<Page<PendingComment>> {
    return this.http.get<Page<PendingComment>>(`${this.url}/pending`, {
      params: { page, pageSize },
      context: new HttpContext().set(SKIP_ERROR_TOAST, true),
    });
  }

  /** Approves only the version that was read. The API refuses it if the author changed it. */
  approve({ id, updatedAt }: PendingComment): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/approval`, { updatedAt });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
