import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SKIP_ERROR_TOAST } from '../../../core/errors/error.interceptor';
import { Page } from '../../../core/http/page';

export interface Invitation {
  id: string;
  email: string;
  createdAt: string;
  /** Null until the person signs in for the first time. */
  acceptedAt: string | null;
}

@Injectable({ providedIn: 'root' })
export class InvitationsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/invitations`;

  /** Newest first. The page shows its own error, with a retry. */
  list(page: number, pageSize: number): Observable<Page<Invitation>> {
    return this.http.get<Page<Invitation>>(this.url, {
      params: { page, pageSize },
      context: new HttpContext().set(SKIP_ERROR_TOAST, true),
    });
  }

  create(email: string): Observable<Invitation> {
    return this.http.post<Invitation>(this.url, { email });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
