import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { AuthService, SessionStatus } from './core/auth/auth.service';
import { StartupStore } from './core/startup/startup.store';
import { ThemeService } from './core/theme/theme.service';

describe('App', () => {
  const auth = { status: signal<SessionStatus>('signed-out'), signIn: vi.fn(), signOut: vi.fn() };

  const showWith = async (status: SessionStatus) => {
    auth.status.set(status);
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: auth },
        {
          provide: StartupStore,
          useValue: { data: signal({ user: { displayName: 'Demo User' } }) },
        },
        { provide: ThemeService, useValue: { isDark: signal(false) } },
      ],
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('button')!;
  };

  it.each<[SessionStatus, string]>([
    ['signed-out', 'Sign in'],
    ['failed', 'Sign in'],
    ['expired', 'Sign in again'],
    ['signed-in', 'Sign out'],
  ])('offers the right action when %s', async (status, label) => {
    expect((await showWith(status)).textContent).toBe(label);
  });

  it('returns to the current page after sign-in', async () => {
    (await showWith('signed-out')).click();
    expect(auth.signIn).toHaveBeenCalledWith('/');
  });
});
