import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { Field } from './field';
import { FieldLabel } from './field-label';
import { FieldMessages } from './field-messages';

@Component({
  selector: 'app-checkbox-field',
  imports: [FieldLabel, FieldMessages, HlmCheckboxImports, ReactiveFormsModule],
  template: `
    <div class="flex items-center gap-2 pointer-coarse:[&_label]:min-h-11">
      <hlm-checkbox
        [inputId]="id"
        [formControl]="control()"
        [required]="isRequired()"
        [aria-describedby]="describedBy"
      />
      <app-field-label
        [class.sr-only]="hideLabel()"
        [fieldId]="id"
        [label]="label()"
        [isRequired]="isRequired()"
      />
    </div>
    <app-field-messages [fieldId]="id" [label]="label()" [control]="control()" [hint]="hint()" />
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxField extends Field<boolean> {}
