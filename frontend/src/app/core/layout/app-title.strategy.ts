import { Injectable, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { LanguageService } from '../language/language.service';
import { TranslationKey } from '../language/translations/en';

/** For a page that knows its title only after loading. */
export function toPageTitle(page: string): string {
  return `${page} · FeedbackHub`;
}

/** Translates the title of each route, which is a translation key, and adds the app name. */
@Injectable()
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly language = inject(LanguageService);
  private key?: TranslationKey;
  private lastTitle?: string;

  constructor() {
    super();
    effect(() => {
      this.language.language();
      // A page that set its own title, such as that of a request, keeps it.
      if (this.title.getTitle() === this.lastTitle) this.show();
    });
  }

  override updateTitle(state: RouterStateSnapshot): void {
    this.key = this.buildTitle(state) as TranslationKey | undefined;
    this.show();
  }

  private show(): void {
    this.lastTitle = this.key ? toPageTitle(this.language.t(this.key)) : 'FeedbackHub';
    this.title.setTitle(this.lastTitle);
  }
}
