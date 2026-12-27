import { environment } from '../../../../environments/environment';
import { StartupData } from '../../../core/startup/startup.models';
import { openPage } from '../../../testing/open-page';
import { requestRoutes } from '../requests.routes';

export const apiUrl = `${environment.apiUrl}/requests`;

/** Opens a page of this feature for a signed-in user, with a fake API. */
export const openRequests = (path: string, startup: Partial<StartupData> = {}) =>
  openPage([{ path: 'requests', children: requestRoutes }], path, startup);
