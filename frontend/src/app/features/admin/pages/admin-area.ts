import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircleDot,
  lucideMail,
  lucideMessageSquare,
  lucideSettings,
  lucideTag,
} from '@ng-icons/lucide';

/** Holds the links between the admin pages. */
@Component({
  selector: 'app-admin-area',
  imports: [NgIcon, RouterLink, RouterLinkActive, RouterOutlet],
  providers: [
    provideIcons({ lucideCircleDot, lucideMail, lucideMessageSquare, lucideSettings, lucideTag }),
  ],
  template: `
    <nav aria-label="Admin">
      <ul class="flex flex-wrap gap-1 border-b pb-3">
        @for (link of links; track link.path) {
          <li>
            <a
              class="flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-accent pointer-coarse:min-h-11"
              routerLinkActive="bg-primary-soft text-primary hover:bg-primary-soft"
              ariaCurrentWhenActive="page"
              [routerLink]="link.path"
            >
              <ng-icon aria-hidden="true" [name]="link.icon" />
              {{ link.label }}
            </a>
          </li>
        }
      </ul>
    </nav>
    <router-outlet />
  `,
  host: { class: 'block space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminArea {
  protected readonly links = [
    { path: 'comments', label: 'Comments', icon: 'lucideMessageSquare' },
    { path: 'categories', label: 'Categories', icon: 'lucideTag' },
    { path: 'statuses', label: 'Statuses', icon: 'lucideCircleDot' },
    { path: 'invitations', label: 'Invitations', icon: 'lucideMail' },
    { path: 'settings', label: 'Settings', icon: 'lucideSettings' },
  ];
}
