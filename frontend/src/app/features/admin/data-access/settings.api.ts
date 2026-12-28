import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SKIP_ERROR_TOAST } from '../../../core/errors/error.interceptor';
import { Preferences } from '../../../core/startup/startup.models';

export type RegistrationPolicy = 'OPEN' | 'INVITE_ONLY' | 'RESTRICTED_DOMAINS';

/** The names are the ones that the API uses. */
export interface Settings {
  'registration.policy': RegistrationPolicy;
  'registration.allowedDomains': string[];
  'comments.requireApproval': boolean;
  /** Requests one user can submit within 24 hours. */
  'submissions.dailyLimit': number;
  'features.voting': boolean;
  /** For people who have not chosen their own. */
  'preferences.theme': Preferences['theme'];
  'preferences.language': Preferences['language'];
  'preferences.defaultSort': Preferences['defaultSort'];
  'preferences.notifyOnComment': boolean;
  'preferences.notifyOnVote': boolean;
  'preferences.notifyOnStatusChange': boolean;
  'preferences.notifyOnAccountDeletion': boolean;
}

@Injectable({ providedIn: 'root' })
export class SettingsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/settings`;

  /** The page shows its own error, with a retry. */
  get(): Observable<Settings> {
    return this.http.get<Settings>(this.url, {
      context: new HttpContext().set(SKIP_ERROR_TOAST, true),
    });
  }

  update(changes: Partial<Settings>): Observable<Settings> {
    return this.http.patch<Settings>(this.url, changes);
  }
}
