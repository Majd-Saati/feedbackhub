import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideClipboardList,
  lucideMessagesSquare,
  lucideShieldCheck,
  lucideUser,
} from '@ng-icons/lucide';
import { I18NextEagerPipe } from 'angular-i18next';
import { TranslationKey } from '../language/translations/en';

interface NavigationLink {
  path: string;
  label: TranslationKey;
  icon: string;
  adminOnly?: boolean;
}

const links: NavigationLink[] = [
  { path: '/requests', label: 'layout.requests', icon: 'lucideMessagesSquare' },
  { path: '/my-requests', label: 'layout.ownRequests', icon: 'lucideClipboardList' },
  { path: '/profile', label: 'layout.profile', icon: 'lucideUser' },
  { path: '/admin', label: 'layout.admin', icon: 'lucideShieldCheck', adminOnly: true },
];

/** The main links, used by both the sidebar and the mobile menu. */
@Component({
  selector: 'app-navigation',
  imports: [I18NextEagerPipe, NgIcon, RouterLink, RouterLinkActive],
  providers: [
    provideIcons({ lucideClipboardList, lucideMessagesSquare, lucideShieldCheck, lucideUser }),
  ],
  template: `
    <nav [attr.aria-label]="'layout.mainNavigation' | i18nextEager">
      <ul class="space-y-1">
        @for (link of visibleLinks(); track link.path) {
          <li>
            <a
              class="flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-accent pointer-coarse:min-h-11"
              routerLinkActive="bg-primary-soft text-primary hover:bg-primary-soft"
              ariaCurrentWhenActive="page"
              [routerLink]="link.path"
              (click)="followed.emit()"
            >
              <ng-icon aria-hidden="true" [name]="link.icon" />
              {{ link.label | i18nextEager }}
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Navigation {
  readonly isAdmin = input.required<boolean>();
  readonly followed = output();

  protected readonly visibleLinks = computed(() =>
    links.filter((link) => !link.adminOnly || this.isAdmin()),
  );
}
