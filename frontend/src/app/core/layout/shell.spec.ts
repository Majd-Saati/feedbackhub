import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { startupData } from '../../testing/startup-data';
import { AuthService } from '../auth/auth.service';
import { StartupStore } from '../startup/startup.store';
import { ThemeService } from '../theme/theme.service';
import { Shell } from './shell';

@Component({ template: '<h1>Page</h1><input />' })
class TestPage {}

describe('Shell', () => {
  async function openShell() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '',
            component: Shell,
            children: [
              { path: 'requests', title: 'Requests', component: TestPage },
              { path: 'profile', title: 'Profile', component: TestPage },
            ],
          },
        ]),
        { provide: AuthService, useValue: {} },
        { provide: StartupStore, useValue: { data: signal(startupData) } },
        { provide: ThemeService, useValue: { theme: signal('SYSTEM') } },
      ],
    });
    const harness = await RouterTestingHarness.create('/requests');
    // Only elements in the document can have the focus.
    document.body.append(harness.fixture.nativeElement as HTMLElement);
    const page = harness.fixture.nativeElement as HTMLElement;
    return {
      main: page.querySelector('main')!,
      input: () => page.querySelector('input')!,
      goTo: async (url: string) => {
        await TestBed.inject(Router).navigateByUrl(url);
        await harness.fixture.whenStable();
      },
    };
  }

  it('leaves the focus alone on the first page', async () => {
    const { main } = await openShell();
    expect(document.activeElement).not.toBe(main);
  });

  it('moves the focus to a new page and names it', async () => {
    const { main, goTo } = await openShell();
    await goTo('/profile');
    expect(document.activeElement).toBe(main);
    expect(main.getAttribute('aria-label')).toBe('Profile');
  });

  it('keeps the focus when only the filters change', async () => {
    const { input, goTo } = await openShell();
    input().focus();
    await goTo('/requests?search=export');
    expect(document.activeElement).toBe(input());
  });
});
