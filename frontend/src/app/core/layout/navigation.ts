import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMessagesSquare, lucideShieldCheck, lucideUser } from '@ng-icons/lucide';

interface NavigationLink {
  path: string;
  label: string;
  icon: string;
  adminOnly?: boolean;
}

const links: NavigationLink[] = [
  { path: '/requests', label: 'Requests', icon: 'lucideMessagesSquare' },
  { path: '/profile', label: 'Profile', icon: 'lucideUser' },
  { path: '/admin', label: 'Admin', icon: 'lucideShieldCheck', adminOnly: true },
];

/** The main links, used by both the sidebar and the mobile menu. */
@Component({
  selector: 'app-navigation',
  imports: [NgIcon, RouterLink, RouterLinkActive],
  providers: [provideIcons({ lucideMessagesSquare, lucideShieldCheck, lucideUser })],
  template: `
    <nav aria-label="Main">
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
              {{ link.label }}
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
