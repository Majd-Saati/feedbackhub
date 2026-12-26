import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-access-denied-page',
  imports: [HlmButtonImports, RouterLink],
  template: `
    <h1 class="text-2xl font-semibold">You cannot open this page</h1>
    <p>Only admins can open this page.</p>
    <a hlmBtn routerLink="/requests">Go to requests</a>
  `,
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessDeniedPage {}
