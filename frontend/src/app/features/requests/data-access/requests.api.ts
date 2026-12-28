import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Page } from '../../../core/http/page';
import { SKIP_ERROR_TOAST } from '../../../core/errors/error.interceptor';
import {
  RequestDetails,
  RequestInput,
  RequestListQuery,
  RequestScope,
  RequestSummary,
  TriageChanges,
  TriagedRequest,
  VoteResult,
} from './request.models';

/** For loading a page, which shows its own error with a retry. */
const shownByPage = () => new HttpContext().set(SKIP_ERROR_TOAST, true);

@Injectable({ providedIn: 'root' })
export class RequestsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/requests`;
  private readonly ownUrl = `${environment.apiUrl}/users/me/requests`;
  private readonly adminUrl = `${environment.apiUrl}/admin/requests`;

  list(
    scope: RequestScope,
    { sort, page, pageSize, ...filters }: RequestListQuery,
  ): Observable<Page<RequestSummary>> {
    const { search, categoryId, statusId } = filters;
    // The API knows from the token whose requests are "own".
    return this.http.get<Page<RequestSummary>>(scope === 'own' ? this.ownUrl : this.url, {
      params: {
        ...(search && { search }),
        ...(categoryId && { categoryId }),
        ...(statusId && { statusId }),
        sort,
        page,
        pageSize,
      },
      context: shownByPage(),
    });
  }

  get(id: string): Observable<RequestDetails> {
    return this.http.get<RequestDetails>(this.urlOf(id), { context: shownByPage() });
  }

  create(input: RequestInput): Observable<RequestDetails> {
    return this.http.post<RequestDetails>(this.url, input);
  }

  update(id: string, input: RequestInput): Observable<RequestDetails> {
    return this.http.patch<RequestDetails>(this.urlOf(id), input);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(this.urlOf(id));
  }

  vote(id: string): Observable<VoteResult> {
    return this.http.put<VoteResult>(`${this.urlOf(id)}/vote`, null);
  }

  withdrawVote(id: string): Observable<VoteResult> {
    return this.http.delete<VoteResult>(`${this.urlOf(id)}/vote`);
  }

  /** For admins. */
  triage(id: string, changes: TriageChanges): Observable<TriagedRequest> {
    return this.http.patch<TriagedRequest>(`${this.adminUrl}/${id}`, changes);
  }

  /** For admins, who can delete the requests of others. */
  removeAny(id: string): Observable<void> {
    return this.http.delete<void>(`${this.adminUrl}/${id}`);
  }

  /** The ID can come from the address, so it must not change the path. */
  private urlOf(id: string): string {
    return `${this.url}/${encodeURIComponent(id)}`;
  }
}
