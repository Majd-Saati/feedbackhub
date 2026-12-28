import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMonitor, lucideMoon, lucideSun } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { I18NextEagerPipe } from 'angular-i18next';
import { Theme } from '../theme/theme.service';

const options: { theme: Theme; icon: string }[] = [
  { theme: 'LIGHT', icon: 'lucideSun' },
  { theme: 'DARK', icon: 'lucideMoon' },
  { theme: 'SYSTEM', icon: 'lucideMonitor' },
];

@Component({
  selector: 'app-theme-menu',
  imports: [HlmButtonImports, HlmDropdownMenuImports, I18NextEagerPipe, NgIcon],
  providers: [provideIcons({ lucideMonitor, lucideMoon, lucideSun })],
  template: `
    <button
      hlmBtn
      variant="ghost"
      size="icon"
      type="button"
      align="end"
      [attr.aria-label]="
        'layout.currentTheme' | i18nextEager: { name: 'themes.' + theme() | i18nextEager }
      "
      [hlmDropdownMenuTrigger]="menu"
    >
      <ng-icon aria-hidden="true" [name]="current().icon" />
    </button>
    <ng-template #menu>
      <div hlmDropdownMenu [attr.aria-label]="'layout.theme' | i18nextEager">
        @for (option of options; track option.theme) {
          <button
            hlmDropdownMenuRadio
            type="button"
            [checked]="option.theme === theme()"
            [keepOpen]="false"
            (triggered)="chosen.emit(option.theme)"
          >
            <ng-icon aria-hidden="true" [name]="option.icon" />
            {{ 'themes.' + option.theme | i18nextEager }}
            <hlm-dropdown-menu-radio-indicator />
          </button>
        }
      </div>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeMenu {
  readonly theme = input.required<Theme>();
  readonly chosen = output<Theme>();

  protected readonly options = options;
  protected readonly current = computed(() =>
    options.find((option) => option.theme === this.theme())!,
  );
}
