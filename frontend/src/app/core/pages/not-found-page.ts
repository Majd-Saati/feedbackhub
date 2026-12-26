import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-not-found-page',
  imports: [HlmButtonImports, RouterLink],
  template: `
    <h1 class="text-2xl font-semibold">Page not found</h1>
    <p>This page does not exist, or it was moved.</p>
    <a hlmBtn routerLink="/requests">Go to requests</a>
  `,
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPage {}
