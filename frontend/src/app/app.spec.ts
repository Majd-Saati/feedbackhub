import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { AuthService, SessionStatus } from './core/auth/auth.service';
import { StartupStore } from './core/startup/startup.store';
import { ThemeService } from './core/theme/theme.service';

describe('App', () => {
  const auth = { status: signal<SessionStatus>('signed-in'), signIn: vi.fn() };
  const startup = { data: signal<object | undefined>({}), failure: signal(undefined) };

  const show = async (status: SessionStatus, data: object | undefined) => {
    auth.status.set(status);
    startup.data.set(data);
    // The toaster is deferred, so its component is compiled asynchronously.
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: StartupStore, useValue: startup },
        { provide: ThemeService, useValue: { isDark: signal(false) } },
        { provide: Location, useValue: { path: () => '/requests?page=2' } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  it('shows the startup screen until the data is loaded', async () => {
    expect((await show('signed-in', undefined)).querySelector('app-startup-screen')).not.toBeNull();
  });

  it('shows only the page once the data is loaded', async () => {
    const element = await show('signed-in', {});
    expect(element.querySelector('app-startup-screen')).toBeNull();
    expect(element.querySelector('[role=alert]')).toBeNull();
  });

  it('offers to sign in again when the session ended, and returns to the same page', async () => {
    const element = await show('expired', {});
    expect(element.querySelector('[role=alert]')?.textContent).toContain('session has ended');
    element.querySelector('button')!.click();
    expect(auth.signIn).toHaveBeenCalledWith('/requests?page=2');
  });
});
