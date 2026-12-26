import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HlmLabelImports } from '@spartan-ng/helm/label';

@Component({
  selector: 'app-field-label',
  imports: [HlmLabelImports],
  template: `
    <label hlmLabel class="gap-1" [for]="fieldId()">
      {{ label() }}
      @if (isRequired()) {
        <!-- Screen readers get this from aria-required on the control. -->
        <span class="text-destructive" aria-hidden="true">*</span>
      }
    </label>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldLabel {
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly isRequired = input.required<boolean>();
}
