import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { Field } from './field';
import { FieldLabel } from './field-label';
import { FieldMessages } from './field-messages';

/** The browser's own color picker. The value is always like #2563eb. */
@Component({
  selector: 'app-color-field',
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
      type="color"
      class="w-16 cursor-pointer p-1"
      [id]="id"
      [formControl]="control()"
      [aria-describedby]="describedBy"
    />
    <app-field-messages [fieldId]="id" [label]="label()" [control]="control()" [hint]="hint()" />
  `,
  host: { class: 'block space-y-1' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColorField extends Field<string> {}
