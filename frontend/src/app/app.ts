import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmToaster } from '@spartan-ng/helm/sonner';
import { I18NextEagerPipe } from 'angular-i18next';
import { AuthService } from './core/auth/auth.service';
import { StartupScreen } from './core/startup/startup-screen';
import { StartupStore } from './core/startup/startup.store';
import { ThemeService } from './core/theme/theme.service';
import { LanguageService } from './core/language/language.service';

@Component({
  selector: 'app-root',
  imports: [HlmButtonImports, HlmToaster, I18NextEagerPipe, RouterOutlet, StartupScreen],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly auth = inject(AuthService);
  private readonly location = inject(Location);

  protected readonly status = this.auth.status;
  protected readonly startupData = inject(StartupStore).data;
  protected readonly direction = inject(LanguageService).direction;
  protected readonly isDark = inject(ThemeService).isDark;

  protected signIn(): void {
    void this.auth.signIn(this.location.path());
  }
}
