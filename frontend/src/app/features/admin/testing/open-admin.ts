import { StartupData } from '../../../core/startup/startup.models';
import { openPage } from '../../../testing/open-page';
import { startupData } from '../../../testing/startup-data';
import { adminRoutes } from '../admin.routes';

/** Opens an admin page for a signed-in admin, with a fake API. */
export const openAdmin = (path: string, startup: Partial<StartupData> = {}) =>
  openPage([{ path: 'admin', children: adminRoutes }], path, {
    user: { ...startupData.user, isAdmin: true },
    ...startup,
  });
