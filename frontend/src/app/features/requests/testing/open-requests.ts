import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../../environments/environment';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupData } from '../../../core/startup/startup.models';
import { StartupStore } from '../../../core/startup/startup.store';
import { ThemeService } from '../../../core/theme/theme.service';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { requestRoutes } from '../requests.routes';
import { startupData } from './request-fixtures';

export const apiUrl = `${environment.apiUrl}/requests`;

/** Opens a page of this feature for a signed-in user, with a fake API. */
export async function openRequests(path: string, startup: Partial<StartupData> = {}) {
  const notifications = { success: vi.fn(), error: vi.fn() };
  const confirm = { ask: vi.fn<ConfirmService['ask']>().mockResolvedValue(true) };
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ThemeService, useValue: { use: vi.fn() } },
      { provide: NotificationService, useValue: notifications },
      { provide: ConfirmService, useValue: confirm },
      provideRouter([{ path: 'requests', children: requestRoutes }], withComponentInputBinding()),
    ],
  });
  const server = TestBed.inject(HttpTestingController);
  const loaded = TestBed.inject(StartupStore).load();
  server.expectOne(`${environment.apiUrl}/bootstrap`).flush({ ...startupData, ...startup });
  await loaded;
  const harness = await RouterTestingHarness.create(path);

  const query = <T extends HTMLElement>(selector: string) =>
    harness.routeNativeElement!.querySelector<T>(selector);
  return {
    harness,
    server,
    notifications,
    confirm,
    query,
    text: () => harness.routeNativeElement!.textContent,
    /** Stores continue after a promise, which Angular does not wait for. */
    settle: async () => {
      await new Promise((resolve) => setTimeout(resolve));
      await harness.fixture.whenStable();
    },
    clickButton: (label: string) => {
      const buttons = harness.routeNativeElement!.querySelectorAll('button');
      [...buttons].find(({ textContent }) => textContent.trim() === label)!.click();
    },
    fill: (selector: string, value: string) => {
      const field = query<HTMLInputElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
    },
  };
}
