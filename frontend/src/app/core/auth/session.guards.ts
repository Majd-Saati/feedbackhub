import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, GuardResult, RedirectCommand, Router } from '@angular/router';
import { StartupStore } from '../startup/startup.store';
import { AuthService } from './auth.service';

export const SIGN_IN_FAILED_PATH = '/sign-in-failed';
export const ACCESS_DENIED_PATH = '/access-denied';

// Guards only improve the experience. The API checks every permission itself.

/** Lets signed-in users pass, once the startup data is loaded. */
export const authGuard: CanActivateFn = () => requireSession();

/** Runs before the admin code is downloaded, so other users never receive it. */
export const adminGuard: CanMatchFn = async () => {
  const router = inject(Router);
  const startup = inject(StartupStore);
  const session = await requireSession();
  if (session !== true) return session;
  return startup.data()?.user.isAdmin ? true : showInstead(router, ACCESS_DENIED_PATH);
};

async function requireSession(): Promise<GuardResult> {
  const auth = inject(AuthService);
  const router = inject(Router);
  const startup = inject(StartupStore);

  // Trying again by itself could send the user back and forth to Keycloak forever.
  if (auth.status() === 'failed') return showInstead(router, SIGN_IN_FAILED_PATH);
  if (auth.status() === 'signed-out') {
    await auth.signIn(router.currentNavigation()?.extractedUrl.toString() ?? '/');
    return false;
  }
  await startup.ready;
  return true;
}

/** Keeps the requested address, so reloading or signing in tries it again. */
function showInstead(router: Router, path: string): RedirectCommand {
  return new RedirectCommand(router.parseUrl(path), { skipLocationChange: true });
}
