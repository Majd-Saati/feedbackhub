import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLanguages } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { I18NextEagerPipe } from 'angular-i18next';
import { Language, languages } from '../language/language.service';

@Component({
  selector: 'app-language-menu',
  imports: [HlmButtonImports, HlmDropdownMenuImports, I18NextEagerPipe, NgIcon],
  providers: [provideIcons({ lucideLanguages })],
  template: `
    <button
      hlmBtn
      variant="ghost"
      size="icon"
      type="button"
      align="end"
      [attr.aria-label]="
        'layout.currentLanguage' | i18nextEager: { name: 'languages.' + language() | i18nextEager }
      "
      [hlmDropdownMenuTrigger]="menu"
    >
      <ng-icon aria-hidden="true" name="lucideLanguages" />
    </button>
    <ng-template #menu>
      <div hlmDropdownMenu [attr.aria-label]="'layout.language' | i18nextEager">
        @for (option of options; track option) {
          <button
            hlmDropdownMenuRadio
            type="button"
            [attr.lang]="option"
            [checked]="option === language()"
            [keepOpen]="false"
            (triggered)="chosen.emit(option)"
          >
            {{ 'languages.' + option | i18nextEager }}
            <hlm-dropdown-menu-radio-indicator />
          </button>
        }
      </div>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageMenu {
  readonly language = input.required<Language>();
  readonly chosen = output<Language>();

  protected readonly options = languages;
}
