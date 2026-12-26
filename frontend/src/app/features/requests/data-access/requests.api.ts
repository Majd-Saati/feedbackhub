import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SKIP_ERROR_TOAST } from '../../../core/errors/error.interceptor';
import { Page, RequestListQuery, RequestSummary } from './request.models';

/** For loading a page, which shows its own error with a retry. */
const shownByPage = () => new HttpContext().set(SKIP_ERROR_TOAST, true);

@Injectable({ providedIn: 'root' })
export class RequestsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/requests`;

  list({ sort, page, ...filters }: RequestListQuery): Observable<Page<RequestSummary>> {
    const { search, categoryId, statusId } = filters;
    return this.http.get<Page<RequestSummary>>(this.url, {
      params: {
        ...(search && { search }),
        ...(categoryId && { categoryId }),
        ...(statusId && { statusId }),
        sort,
        page,
      },
      context: shownByPage(),
    });
  }
}
