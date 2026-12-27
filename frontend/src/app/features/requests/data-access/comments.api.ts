import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Page } from '../../../core/http/page';
import { SKIP_ERROR_TOAST } from '../../../core/errors/error.interceptor';
import { Comment } from './request.models';

@Injectable({ providedIn: 'root' })
export class CommentsApi {
  private readonly http = inject(HttpClient);

  /** Oldest first. The first page shows its own error, with a retry. */
  list(requestId: string, page: number): Observable<Page<Comment>> {
    return this.http.get<Page<Comment>>(listUrl(requestId), {
      params: { page },
      context: new HttpContext().set(SKIP_ERROR_TOAST, page === 1),
    });
  }

  create(requestId: string, body: string): Observable<Comment> {
    return this.http.post<Comment>(listUrl(requestId), { body });
  }

  update(id: string, body: string): Observable<Comment> {
    return this.http.patch<Comment>(commentUrl(id), { body });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(commentUrl(id));
  }

  /** For admins, who can delete the comments of others. */
  removeAny(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/admin/comments/${id}`);
  }
}

function listUrl(requestId: string): string {
  return `${environment.apiUrl}/requests/${encodeURIComponent(requestId)}/comments`;
}

function commentUrl(id: string): string {
  return `${environment.apiUrl}/comments/${id}`;
}
