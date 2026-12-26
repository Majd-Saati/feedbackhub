import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMonitor, lucideMoon, lucideSun } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { Theme } from '../theme/theme.service';

const options: { theme: Theme; label: string; icon: string }[] = [
  { theme: 'LIGHT', label: 'Light', icon: 'lucideSun' },
  { theme: 'DARK', label: 'Dark', icon: 'lucideMoon' },
  { theme: 'SYSTEM', label: 'System', icon: 'lucideMonitor' },
];

@Component({
  selector: 'app-theme-menu',
  imports: [HlmButtonImports, HlmDropdownMenuImports, NgIcon],
  providers: [provideIcons({ lucideMonitor, lucideMoon, lucideSun })],
  template: `
    <button
      hlmBtn
      variant="ghost"
      size="icon"
      type="button"
      align="end"
      [attr.aria-label]="'Theme: ' + current().label"
      [hlmDropdownMenuTrigger]="menu"
    >
      <ng-icon aria-hidden="true" [name]="current().icon" />
    </button>
    <ng-template #menu>
      <div hlmDropdownMenu aria-label="Theme">
        @for (option of options; track option.theme) {
          <button
            hlmDropdownMenuRadio
            type="button"
            [checked]="option.theme === theme()"
            [keepOpen]="false"
            (triggered)="chosen.emit(option.theme)"
          >
            <ng-icon aria-hidden="true" [name]="option.icon" />
            {{ option.label }}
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
