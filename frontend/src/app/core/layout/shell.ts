import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMenu } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { distinctUntilChanged, filter, map, skip } from 'rxjs';
import { I18NextEagerPipe } from 'angular-i18next';
import { AuthService } from '../auth/auth.service';
import { SIGNED_OUT_PATH } from '../auth/session.guards';
import { StartupStore } from '../startup/startup.store';
import { Theme, ThemeService } from '../theme/theme.service';
import { Navigation } from './navigation';
import { ThemeMenu } from './theme-menu';
import { UserMenu } from './user-menu';
import { Language, LanguageService } from '../language/language.service';
import { LanguageMenu } from './language-menu';

/** The frame around every page of a signed-in user. */
@Component({
  selector: 'app-shell',
  imports: [
    HlmButtonImports,
    HlmSheetImports,
    I18NextEagerPipe,
    LanguageMenu,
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
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');

  protected readonly user = computed(() => this.startup.data()?.user);
  protected readonly theme = inject(ThemeService).theme;
  protected readonly language = inject(LanguageService).language;
  protected readonly direction = inject(LanguageService).direction;
  protected readonly menuState = signal<'open' | 'closed'>('closed');
  /** The translation key that names the page for screen readers when it gets the focus. */
  protected readonly pageTitle = signal<string | undefined>(undefined);

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        // Filters and page numbers change the address too, but the user stays on the page.
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        // The browser already announces the page that opens first.
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.focusPage());
  }

  protected changeLanguage(language: Language): void {
    void this.startup.changeLanguage(language);
  }

  protected changeTheme(theme: Theme): void {
    void this.startup.changeTheme(theme);
  }

  protected signOut(): void {
    void this.auth.signOut(SIGNED_OUT_PATH);
  }

  /** The used link can be gone, and then the browser would drop the focus without a word. */
  private focusPage(): void {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    this.pageTitle.set(route.title);
    // The router restores the scroll position itself.
    afterNextRender(() => this.main()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }
}
