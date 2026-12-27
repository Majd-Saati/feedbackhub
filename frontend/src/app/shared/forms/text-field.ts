import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { Field } from './field';
import { FieldLabel } from './field-label';
import { FieldMessages } from './field-messages';

@Component({
  selector: 'app-text-field',
  imports: [FieldLabel, FieldMessages, HlmInputImports, NgIcon, ReactiveFormsModule],
  providers: [provideIcons({ lucideSearch })],
  template: `
    <app-field-label
      [class.sr-only]="hideLabel()"
      [fieldId]="id"
      [label]="label()"
      [isRequired]="isRequired()"
    />
    <div class="relative">
      @if (type() === 'search') {
        <ng-icon
          aria-hidden="true"
          name="lucideSearch"
          class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
      }
      <input
        hlmInput
        [class.ps-9]="type() === 'search'"
        [id]="id"
        [type]="type()"
        [formControl]="control()"
        [attr.autocomplete]="autocomplete()"
        [attr.aria-required]="isRequired()"
        [aria-describedby]="describedBy"
      />
    </div>
    <app-field-messages [fieldId]="id" [label]="label()" [control]="control()" [hint]="hint()" />
  `,
  host: { class: 'block space-y-1' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextField extends Field<string> {
  readonly type = input<'text' | 'email' | 'url' | 'search'>('text');
  readonly autocomplete = input('off');
}
