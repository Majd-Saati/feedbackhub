import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRotateCcw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { LanguageService } from '../../../core/language/language.service';
import { NotificationService } from '../../../core/notifications/notification.service';
import { ColorName, ColorService, colorNames } from '../../../core/theme/color.service';
import { ColorField } from '../../../shared/forms/color-field';

/** Every choice is shown and saved at once, so there is nothing to submit. */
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
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);

  protected readonly controls: Record<ColorName, FormControl<string>> = {
    main: new FormControl(this.colors.colorOf('main'), { nonNullable: true }),
    secondary: new FormControl(this.colors.colorOf('secondary'), { nonNullable: true }),
  };

  constructor() {
    for (const name of colorNames) {
      this.controls[name].valueChanges
        .pipe(takeUntilDestroyed())
        .subscribe((color) => this.colors.use(name, color));
    }
  }

  protected reset(): void {
    this.colors.reset();
    for (const name of colorNames) {
      this.controls[name].setValue(this.colors.colorOf(name), { emitEvent: false });
    }
    this.notifications.success(this.language.t('profile.colorsReset'));
  }
}
