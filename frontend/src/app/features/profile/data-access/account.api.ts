import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AccountApi {
  private readonly http = inject(HttpClient);

  /** Permanent. Requests and comments stay, without a name. */
  remove(): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/users/me`);
  }
}
