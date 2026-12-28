import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';

@Component({
  selector: 'app-access-denied-page',
  imports: [HlmButtonImports, I18NextEagerPipe, RouterLink],
  template: `
    <h1 class="text-2xl font-semibold">{{ 'pages.accessDenied' | i18nextEager }}</h1>
    <p>{{ 'pages.adminsOnly' | i18nextEager }}</p>
    <a hlmBtn routerLink="/requests">{{ 'pages.goToRequests' | i18nextEager }}</a>
  `,
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessDeniedPage {}
