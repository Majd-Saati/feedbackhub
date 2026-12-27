import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Routes, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../environments/environment';
import { NotificationService } from '../core/notifications/notification.service';
import { StartupData } from '../core/startup/startup.models';
import { StartupStore } from '../core/startup/startup.store';
import { ThemeService } from '../core/theme/theme.service';
import { ConfirmService } from '../shared/ui/confirm/confirm.service';
import { startupData } from './startup-data';

/** Opens a page for a signed-in user, with a fake API. */
export async function openPage(routes: Routes, path: string, startup: Partial<StartupData> = {}) {
  const notifications = { success: vi.fn(), error: vi.fn() };
  const confirm = { ask: vi.fn<ConfirmService['ask']>().mockResolvedValue(true) };
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ThemeService, useValue: { use: vi.fn() } },
      { provide: NotificationService, useValue: notifications },
      { provide: ConfirmService, useValue: confirm },
      provideRouter(routes, withComponentInputBinding()),
    ],
  });
  const server = TestBed.inject(HttpTestingController);
  const loaded = TestBed.inject(StartupStore).load();
  server.expectOne(`${environment.apiUrl}/bootstrap`).flush({ ...startupData, ...startup });
  await loaded;
  const harness = await RouterTestingHarness.create(path);

  const page = () => harness.routeNativeElement!;
  /** Dialogs open outside the page. */
  const dialog = () => document.querySelector<HTMLElement>('hlm-dialog-content')!;
  const query = <T extends HTMLElement>(selector: string) => page().querySelector<T>(selector);
  return {
    harness,
    server,
    notifications,
    confirm,
    query,
    text: () => page().textContent,
    dialog: {
      ...toolsFor(dialog),
      text: () => dialog().textContent,
      isOpen: () => Boolean(dialog()),
    },
    ...toolsFor(page),
    /** Stores continue after a promise, which Angular does not wait for. */
    settle: async () => {
      await new Promise((resolve) => setTimeout(resolve));
      await harness.fixture.whenStable();
    },
  };
}

function toolsFor(root: () => Element) {
  return {
    clickButton: (label: string) => {
      const buttons = root().querySelectorAll('button');
      [...buttons].find(({ textContent }) => textContent.trim() === label)!.click();
    },
    fill: (selector: string, value: string) => {
      const field = root().querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
    },
  };
}
