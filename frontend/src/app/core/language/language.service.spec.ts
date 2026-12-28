import { Directionality } from '@angular/cdk/bidi';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18NextEagerPipe } from 'angular-i18next';
import { LanguageService } from './language.service';
import { LocalDatePipe } from './local-date.pipe';

@Component({
  imports: [I18NextEagerPipe, LocalDatePipe],
  template: `{{ 'requests.votes' | i18nextEager: { count: 3 } }},
    {{ '2026-03-05T12:00:00Z' | localDate }}`,
})
class TestPage {}

describe('LanguageService', () => {
  const STORAGE_KEY = 'feedbackhub.language';
  const page = document.documentElement;

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    page.lang = 'en';
    page.dir = 'ltr';
  });

  it('starts in English', () => {
    const language = TestBed.inject(LanguageService);
    expect(language.t('common.save')).toBe('Save');
    expect([page.lang, page.dir]).toEqual(['en', 'ltr']);
  });

  it('changes the texts, the direction and the saved language', async () => {
    const language = TestBed.inject(LanguageService);
    await language.use('ar');
    expect(language.t('common.save')).toBe('حفظ');
    expect([page.lang, page.dir]).toEqual(['ar', 'rtl']);
    expect(TestBed.inject(Directionality).value).toBe('rtl');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('ar');
  });

  it('changes an open page without a reload', async () => {
    const fixture = TestBed.createComponent(TestPage);
    await fixture.whenStable();
    const text = () => (fixture.nativeElement as HTMLElement).textContent;
    expect(text()).toBe('3 votes, Mar 5, 2026');

    await TestBed.inject(LanguageService).use('ar');
    await fixture.whenStable();
    expect(text()).toContain('3 أصوات');
    expect(text()).toContain('مارس');
  });

  it('opens in the saved language', async () => {
    localStorage.setItem(STORAGE_KEY, 'ar');
    const language = TestBed.inject(LanguageService);
    await language.start();
    expect(language.language()).toBe('ar');
  });

  it('ignores an unknown saved value', async () => {
    localStorage.setItem(STORAGE_KEY, 'xx');
    const language = TestBed.inject(LanguageService);
    await language.start();
    expect(language.language()).toBe('en');
  });

  it('keeps the last of two quick choices', async () => {
    const language = TestBed.inject(LanguageService);
    await Promise.all([language.use('ar'), language.use('en')]);
    expect(language.language()).toBe('en');

    // Now the Arabic texts are there, so both changes would run at the same time.
    await language.use('ar');
    await Promise.all([language.use('en'), language.use('ar'), language.use('en')]);
    expect([language.language(), language.t('common.save'), page.dir]).toEqual([
      'en',
      'Save',
      'ltr',
    ]);
  });

  it('finishes a change that has begun before the next one', async () => {
    const language = TestBed.inject(LanguageService);
    await language.use('ar');
    const first = language.use('en');
    await Promise.resolve();
    await Promise.resolve();
    await Promise.all([first, language.use('ar')]);
    expect([language.language(), language.t('common.save')]).toEqual(['ar', 'حفظ']);
  });

  it('still works when storage is blocked', async () => {
    const blocked = () => {
      throw new DOMException('Blocked', 'SecurityError');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, clear: () => undefined });
    const language = TestBed.inject(LanguageService);
    await language.use('ar');
    expect(language.language()).toBe('ar');
  });
});
