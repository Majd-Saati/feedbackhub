import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmToasterImports } from '@spartan-ng/helm/sonner';
import { AuthService } from './core/auth/auth.service';
import { StartupScreen } from './core/startup/startup-screen';
import { StartupStore } from './core/startup/startup.store';
import { ThemeService } from './core/theme/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HlmButtonImports, HlmToasterImports, StartupScreen],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly status = this.auth.status;
  protected readonly startupData = inject(StartupStore).data;
  protected readonly isDark = inject(ThemeService).isDark;

  protected signIn(): void {
    void this.auth.signIn(this.router.url);
  }

  protected signOut(): void {
    void this.auth.signOut('/');
  }
}
