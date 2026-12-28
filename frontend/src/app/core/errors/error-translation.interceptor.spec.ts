import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { LanguageService } from '../language/language.service';
import { ApiError, readApiError } from './api-error';
import { errorTranslationInterceptor } from './error-translation.interceptor';

describe('errorTranslationInterceptor', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorTranslationInterceptor])),
        provideHttpClientTesting(),
      ],
    });
  });

  afterEach(() => TestBed.inject(LanguageService).use('en'));

  const failWith = async (body: ApiError) => {
    const response = firstValueFrom(TestBed.inject(HttpClient).get('/api'));
    TestBed.inject(HttpTestingController)
      .expectOne('/api')
      .flush(body, { status: body.status, statusText: 'Failed' });
    const error: unknown = await response.catch((reason: unknown) => reason);
    return readApiError(error)!;
  };
  const nameUsed: ApiError = {
    status: 409,
    code: 'NAME_ALREADY_USED',
    message: 'This name is already used.',
    errors: [{ field: 'name', message: 'This name is already used.' }],
  };

  it('keeps the messages of the API in English', async () => {
    expect(await failWith(nameUsed)).toEqual(nameUsed);
  });

  it('finds the Arabic message by its code, also for the field', async () => {
    await TestBed.inject(LanguageService).use('ar');
    const { message, errors } = await failWith(nameUsed);
    expect(message).toContain('هذا الاسم مستخدم');
    expect(errors).toEqual([{ field: 'name', message }]);
  });

  it('explains an invalid field by its name', async () => {
    await TestBed.inject(LanguageService).use('ar');
    const field = 'registration.allowedDomains';
    const { errors } = await failWith({
      status: 400,
      code: 'VALIDATION_FAILED',
      message: 'Some fields need your attention.',
      errors: [
        { field, message: 'Enter each domain once.' },
        { field: 'unknown', message: 'No such field.' },
      ],
    });
    expect(errors![0].message).toContain('أدخل نطاقًا');
    expect(errors![1].message).toBe('No such field.');
  });

  it('shows the message of the API when a code has no translation yet', async () => {
    await TestBed.inject(LanguageService).use('ar');
    expect((await failWith({ status: 400, code: 'NEW_CODE', message: 'New.' })).message).toBe(
      'New.',
    );
  });
});
