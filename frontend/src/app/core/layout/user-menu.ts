import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLogOut, lucideUser } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { I18NextEagerPipe } from 'angular-i18next';
import { UserAvatar } from '../../shared/ui/user-avatar/user-avatar';
import { CurrentUser } from '../startup/startup.models';

@Component({
  selector: 'app-user-menu',
  imports: [
    HlmButtonImports,
    HlmDropdownMenuImports,
    I18NextEagerPipe,
    NgIcon,
    RouterLink,
    UserAvatar,
  ],
  providers: [provideIcons({ lucideLogOut, lucideUser })],
  template: `
    <button
      hlmBtn
      variant="ghost"
      size="icon"
      type="button"
      class="rounded-full"
      align="end"
      [attr.aria-label]="'layout.account' | i18nextEager"
      [hlmDropdownMenuTrigger]="menu"
    >
      <app-user-avatar [user]="user()" />
    </button>
    <ng-template #menu>
      <div
        hlmDropdownMenu
        class="w-64 max-w-[calc(100vw-2rem)]"
        [attr.aria-label]="'layout.account' | i18nextEager"
      >
        <div class="px-2 py-1.5 wrap-anywhere">
          <p class="text-sm font-medium">{{ user().displayName }}</p>
          <p class="text-xs text-muted-foreground">{{ user().email }}</p>
        </div>
        <hlm-dropdown-menu-separator />
        <a hlmDropdownMenuItem routerLink="/profile">
          <ng-icon aria-hidden="true" name="lucideUser" />
          {{ 'layout.profile' | i18nextEager }}
        </a>
        <button hlmDropdownMenuItem type="button" (triggered)="signOut.emit()">
          <ng-icon aria-hidden="true" name="lucideLogOut" />
          {{ 'common.signOut' | i18nextEager }}
        </button>
      </div>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserMenu {
  readonly user = input.required<CurrentUser>();
  readonly signOut = output();
}
