import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { Field } from './field';
import { FieldLabel } from './field-label';
import { FieldMessages } from './field-messages';

export interface SelectOption {
  value: string;
  label: string;
}

export function toOptions(labels: Record<string, string>): SelectOption[] {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}

@Component({
  selector: 'app-select-field',
  imports: [FieldLabel, FieldMessages, HlmInputImports, NgIcon, ReactiveFormsModule],
  providers: [provideIcons({ lucideChevronDown })],
  template: `
    <app-field-label
      [class.sr-only]="hideLabel()"
      [fieldId]="id"
      [label]="label()"
      [isRequired]="isRequired()"
    />
    <div class="relative">
      <select
        hlmInput
        class="appearance-none pe-9"
        [id]="id"
        [formControl]="control()"
        [attr.aria-required]="isRequired()"
        [aria-describedby]="describedBy"
      >
        @if (emptyLabel(); as emptyLabel) {
          <option [ngValue]="null">{{ emptyLabel }}</option>
        }
        @for (option of options(); track option.value) {
          <option [ngValue]="option.value">{{ option.label }}</option>
        }
      </select>
      <ng-icon
        class="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
        name="lucideChevronDown"
      />
    </div>
    <app-field-messages [fieldId]="id" [label]="label()" [control]="control()" [hint]="hint()" />
  `,
  host: { class: 'block space-y-1' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectField extends Field<string | null> {
  readonly options = input.required<SelectOption[]>();
  /** Adds a first choice for no value, such as "Choose a category" or "All". */
  readonly emptyLabel = input<string>();
}
