import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRotateCcw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { Subject, concatMap, debounceTime, map, merge, tap } from 'rxjs';
import { LanguageService } from '../../../core/language/language.service';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { ColorName, ColorService, colorNames } from '../../../core/theme/color.service';
import { ColorField } from '../../../shared/forms/color-field';

const SAVE_DELAY_MS = 400;

/** Every choice is shown at once and saved by itself, so there is nothing to submit. */
@Component({
  selector: 'app-color-settings',
  imports: [ColorField, HlmButtonImports, I18NextEagerPipe, NgIcon],
  providers: [provideIcons({ lucideRotateCcw })],
  template: `
    <p class="text-sm text-muted-foreground">{{ 'profile.colorsHint' | i18nextEager }}</p>
    <div class="grid gap-4 sm:grid-cols-2">
      <app-color-field
        [label]="'profile.mainColor' | i18nextEager"
        [hint]="'profile.mainColorHint' | i18nextEager"
        [control]="controls.main"
      />
      <app-color-field
        [label]="'profile.secondaryColor' | i18nextEager"
        [hint]="'profile.secondaryColorHint' | i18nextEager"
        [control]="controls.secondary"
      />
    </div>
    <!-- Always there, because hiding it after its use would lose the keyboard focus. -->
    <button hlmBtn variant="outline" type="button" (click)="reset()">
      <ng-icon aria-hidden="true" name="lucideRotateCcw" />
      {{ 'profile.resetColors' | i18nextEager }}
    </button>
  `,
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColorSettings {
  private readonly colors = inject(ColorService);
  private readonly startup = inject(StartupStore);
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);
  private readonly resets = new Subject<void>();

  protected readonly controls: Record<ColorName, FormControl<string>> = {
    main: new FormControl(this.colors.colorOf('main'), { nonNullable: true }),
    secondary: new FormControl(this.colors.colorOf('secondary'), { nonNullable: true }),
  };

  constructor() {
    const picked = merge(
      ...colorNames.map((name) =>
        this.controls[name].valueChanges.pipe(tap((color) => this.colors.use(name, color))),
      ),
    );
    merge(
      // The picker reports every color that the pointer passes. Leaving the page ends the
      // stream, which sends a color that is still waiting.
      picked.pipe(
        takeUntilDestroyed(),
        debounceTime(SAVE_DELAY_MS),
        map(() => false),
      ),
      this.resets.pipe(
        takeUntilDestroyed(),
        map(() => true),
      ),
    )
      // One after the other, so the last choice wins.
      .pipe(concatMap((isReset) => this.save(isReset)))
      .subscribe();
  }

  protected reset(): void {
    this.colors.reset();
    this.showInFields();
    this.resets.next();
  }

  private async save(isReset: boolean): Promise<void> {
    const isSaved = await this.startup.saveColors();
    // After a failure these are the colors of the account again.
    this.showInFields();
    if (isSaved && isReset) this.notifications.success(this.language.t('profile.colorsReset'));
  }

  private showInFields(): void {
    for (const name of colorNames) {
      this.controls[name].setValue(this.colors.colorOf(name), { emitEvent: false });
    }
  }
}
