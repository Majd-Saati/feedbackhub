import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth/auth.service';
import { StartupScreen } from './startup-screen';
import { StartupFailure, StartupStore } from './startup.store';

describe('StartupScreen', () => {
  const startup = {
    failure: signal<StartupFailure | undefined>(undefined),
    isLoading: signal(true),
    load: vi.fn(),
  };

  const show = async (failure: StartupFailure | undefined, isLoading: boolean) => {
    startup.failure.set(failure);
    startup.isLoading.set(isLoading);
    TestBed.configureTestingModule({
      providers: [
        { provide: StartupStore, useValue: startup },
        { provide: AuthService, useValue: { signOut: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(StartupScreen);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = [...element.querySelectorAll('button')];
    return { element, buttons, labels: buttons.map((button) => button.textContent.trim()) };
  };

  it('announces that the app is loading', async () => {
    const { element, labels } = await show(undefined, true);
    expect(element.querySelector('p[role=status]')?.textContent).toContain('Loading');
    expect(labels).toEqual([]);
  });

  it('offers to try again after a temporary problem', async () => {
    const { buttons, labels } = await show({ message: 'Failed.', canRetry: true }, false);
    expect(labels).toEqual(['Try again', 'Sign out']);
    buttons[0].click();
    expect(startup.load).toHaveBeenCalledOnce();
  });

  it('shows progress while trying again', async () => {
    const { labels } = await show({ message: 'Failed.', canRetry: true }, true);
    expect(labels).toEqual(['Trying again…', 'Sign out']);
  });

  it('only offers to sign out when the account is refused', async () => {
    const { element, labels } = await show({ message: 'The reason.', canRetry: false }, false);
    expect(element.querySelector('[role=alert]')?.textContent).toBe('The reason.');
    expect(labels).toEqual(['Sign out']);
  });
});
