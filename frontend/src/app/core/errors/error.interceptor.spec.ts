import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '../notifications/notification.service';
import { SKIP_ERROR_TOAST, errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  const notifications = { success: vi.fn(), error: vi.fn() };
  let http: HttpClient;
  let server: HttpTestingController;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: notifications },
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  /** Every case also proves that the caller still receives the error. */
  const failWith = async (status: number, body: object | string | null, context?: HttpContext) => {
    const response = firstValueFrom(http.get('/api/requests', { context }));
    server.expectOne('/api/requests').flush(body, { status, statusText: 'Failed' });
    await expect(response).rejects.toMatchObject({ status });
  };

  it('shows the message from the API', async () => {
    const message = 'You reached the limit of 5 requests.';
    await failWith(429, { status: 429, code: 'SUBMISSION_LIMIT_REACHED', message });
    expect(notifications.error).toHaveBeenCalledExactlyOnceWith(message);
  });

  it('leaves field errors to the form', async () => {
    await failWith(400, {
      status: 400,
      code: 'VALIDATION_FAILED',
      message: 'Some fields need your attention.',
      errors: [{ field: 'title', message: 'Enter a title.' }],
    });
    expect(notifications.error).not.toHaveBeenCalled();
  });

  it('leaves 401 to the session handling', async () => {
    await failWith(401, { status: 401, code: 'UNAUTHENTICATED', message: 'Sign in to continue.' });
    expect(notifications.error).not.toHaveBeenCalled();
  });

  it.each([null, '<html>Bad gateway</html>', { unexpected: true }])(
    'hides an unknown answer: %s',
    async (body) => {
      await failWith(502, body);
      expect(notifications.error).toHaveBeenCalledExactlyOnceWith(
        'Something went wrong. Please try again.',
      );
    },
  );

  it('stays silent when the page shows the error itself', async () => {
    await failWith(500, null, new HttpContext().set(SKIP_ERROR_TOAST, true));
    expect(notifications.error).not.toHaveBeenCalled();
  });

  it('explains when the server cannot be reached', async () => {
    const response = firstValueFrom(http.get('/api/requests'));
    server.expectOne('/api/requests').error(new ProgressEvent('error'));
    await expect(response).rejects.toMatchObject({ status: 0 });
    expect(notifications.error).toHaveBeenCalledExactlyOnceWith(
      'The server cannot be reached. Check your connection and try again.',
    );
  });
});
