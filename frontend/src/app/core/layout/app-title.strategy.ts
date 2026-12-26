import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/** For a page that knows its title only after loading. */
export function toPageTitle(page: string): string {
  return `${page} · FeedbackHub`;
}

/** Adds the app name to the title of each route. */
@Injectable()
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(state: RouterStateSnapshot): void {
    const page = this.buildTitle(state);
    this.title.setTitle(page ? toPageTitle(page) : 'FeedbackHub');
  }
}
