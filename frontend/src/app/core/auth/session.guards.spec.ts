import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { StartupStore } from '../startup/startup.store';
import { AuthService, SessionStatus } from './auth.service';
import { adminGuard, authGuard } from './session.guards';

@Component({ template: 'requests' })
class RequestsPage {}
@Component({ template: 'admin' })
class AdminPage {}
@Component({ template: 'denied' })
class DeniedPage {}
@Component({ template: 'sign-in failed' })
class SignInFailedPage {}

describe('session guards', () => {
  const auth = { status: signal<SessionStatus>('signed-in'), signIn: vi.fn() };
  const loadAdmin = vi.fn(() => [{ path: '', component: AdminPage }]);
  let markReady: () => void;

  const setUp = (status: SessionStatus, isAdmin: boolean) => {
    vi.clearAllMocks();
    auth.status.set(status);
    const startup = {
      data: signal({ user: { isAdmin } }),
      ready: new Promise<void>((resolve) => (markReady = resolve)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'sign-in-failed', component: SignInFailedPage },
          {
            path: '',
            canActivate: [authGuard],
            children: [
              { path: 'requests', component: RequestsPage },
              { path: 'admin', canMatch: [adminGuard], loadChildren: loadAdmin },
              { path: 'access-denied', component: DeniedPage },
            ],
          },
        ]),
        { provide: AuthService, useValue: auth },
        { provide: StartupStore, useValue: startup },
      ],
    });
  };

  const open = async (url: string) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url).catch(() => undefined);
    return harness.routeNativeElement?.textContent;
  };

  it('waits for the startup data', async () => {
    setUp('signed-in', false);
    let shown: string | null | undefined;
    const opening = open('/requests').then((text) => (shown = text));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(shown).toBeUndefined();

    markReady();
    await opening;
    expect(shown).toBe('requests');
  });

  it.each(['/requests?page=2', '/admin'])('signs in and returns to %s', async (url) => {
    setUp('signed-out', false);
    await open(url);
    expect(auth.signIn).toHaveBeenCalledWith(url);
    expect(loadAdmin).not.toHaveBeenCalled();
  });

  it.each(['/requests', '/admin'])('does not retry a failed sign-in by itself: %s', async (url) => {
    setUp('failed', false);
    expect(await open(url)).toBe('sign-in failed');
    expect(auth.signIn).not.toHaveBeenCalled();
  });

  it('opens the admin area for admins', async () => {
    setUp('signed-in', true);
    markReady();
    expect(await open('/admin')).toBe('admin');
  });

  it('never loads the admin code for other users', async () => {
    setUp('signed-in', false);
    markReady();
    expect(await open('/admin')).toBe('denied');
    expect(loadAdmin).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).not.toContain('admin');
  });
});
