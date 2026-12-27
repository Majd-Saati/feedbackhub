import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { Field } from './field';
import { FieldLabel } from './field-label';
import { FieldMessages } from './field-messages';

/** An empty field is left to `Validators.required`. */
export function wholeNumber(min: number, max: number): ValidatorFn {
  return ({ value }) => {
    if (value === null || value === '') return null;
    const isAllowed = Number.isInteger(value) && value >= min && value <= max;
    return isAllowed ? null : { wholeNumber: { min, max } };
  };
}

@Component({
  selector: 'app-number-field',
  imports: [FieldLabel, FieldMessages, HlmInputImports, ReactiveFormsModule],
  template: `
    <app-field-label
      [class.sr-only]="hideLabel()"
      [fieldId]="id"
      [label]="label()"
      [isRequired]="isRequired()"
    />
    <input
      hlmInput
      type="number"
      [id]="id"
      [attr.min]="min()"
      [attr.max]="max()"
      [formControl]="control()"
      [attr.aria-required]="isRequired()"
      [aria-describedby]="describedBy"
    />
    <app-field-messages [fieldId]="id" [label]="label()" [control]="control()" [hint]="hint()" />
  `,
  host: { class: 'block space-y-1' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberField extends Field<number | null> {
  readonly min = input<number>();
  readonly max = input<number>();
}
