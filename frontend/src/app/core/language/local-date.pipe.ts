import { Pipe, PipeTransform, inject } from '@angular/core';
import { Language, LanguageService } from './language.service';

const day: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
const dayAndTime: Intl.DateTimeFormatOptions = { ...day, hour: 'numeric', minute: '2-digit' };

// Latin digits in Arabic too, like the other numbers of the app.
const locales: Record<Language, string> = { en: 'en-US', ar: 'ar-u-nu-latn' };

const createFormats = (locale: string) => ({
  day: new Intl.DateTimeFormat(locale, day),
  dayAndTime: new Intl.DateTimeFormat(locale, dayAndTime),
});
const formats = { en: createFormats(locales.en), ar: createFormats(locales.ar) };

/**
 * Shows a date of the API in the current language. Angular's own date pipe keeps the language
 * that the app started with. Not pure, so it follows a change of the language.
 */
@Pipe({ name: 'localDate', pure: false })
export class LocalDatePipe implements PipeTransform {
  private readonly language = inject(LanguageService).language;

  transform(value: string, format: 'day' | 'dayAndTime' = 'day'): string {
    return formats[this.language()][format].format(new Date(value));
  }
}
