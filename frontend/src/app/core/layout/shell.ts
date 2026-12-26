import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMenu } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { AuthService } from '../auth/auth.service';
import { SIGNED_OUT_PATH } from '../auth/session.guards';
import { StartupStore } from '../startup/startup.store';
import { Theme, ThemeService } from '../theme/theme.service';
import { Navigation } from './navigation';
import { ThemeMenu } from './theme-menu';
import { UserMenu } from './user-menu';

/** The frame around every page of a signed-in user. */
@Component({
  selector: 'app-shell',
  imports: [
    HlmButtonImports,
    HlmSheetImports,
    Navigation,
    NgIcon,
    RouterLink,
    RouterOutlet,
    ThemeMenu,
    UserMenu,
  ],
  providers: [provideIcons({ lucideMenu })],
  templateUrl: './shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly startup = inject(StartupStore);

  protected readonly user = computed(() => this.startup.data()?.user);
  protected readonly theme = inject(ThemeService).theme;
  protected readonly menuState = signal<'open' | 'closed'>('closed');

  protected changeTheme(theme: Theme): void {
    void this.startup.changeTheme(theme);
  }

  protected signOut(): void {
    void this.auth.signOut(SIGNED_OUT_PATH);
  }
}
