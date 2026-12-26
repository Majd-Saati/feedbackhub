import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { Field } from './field';
import { FieldLabel } from './field-label';
import { FieldMessages } from './field-messages';

@Component({
  selector: 'app-textarea-field',
  imports: [FieldLabel, FieldMessages, HlmTextareaImports, ReactiveFormsModule],
  template: `
    <app-field-label
      [class.sr-only]="hideLabel()"
      [fieldId]="id"
      [label]="label()"
      [isRequired]="isRequired()"
    />
    <textarea
      hlmTextarea
      [id]="id"
      [formControl]="control()"
      [attr.aria-required]="isRequired()"
      [aria-describedby]="describedBy"
    ></textarea>
    <app-field-messages [fieldId]="id" [label]="label()" [control]="control()" [hint]="hint()" />
  `,
  host: { class: 'block space-y-1' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextareaField extends Field<string> {}
