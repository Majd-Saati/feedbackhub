import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  input,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { DisplayMode, ValdemortConfig, ValdemortModule } from 'ngx-valdemort';
import { switchMap } from 'rxjs';
import { I18NextEagerPipe } from 'angular-i18next';

function showOneErrorAtATime(): ValdemortConfig {
  const config = new ValdemortConfig();
  config.displayMode = DisplayMode.ONE;
  // By default, a form that was sent once shows errors even after a reset. An invalid submit
  // touches every field, so this is enough.
  config.shouldDisplayErrors = (control) => control.touched;
  return config;
}

/** The hint and the error of a field. Every validation message is chosen here. */
@Component({
  selector: 'app-field-messages',
  imports: [I18NextEagerPipe, ValdemortModule],
  providers: [{ provide: ValdemortConfig, useFactory: showOneErrorAtATime }],
  template: `
    <!-- Both always exist, because the control refers to them by ID. -->
    <p class="text-xs text-muted-foreground empty:hidden" [id]="fieldId() + '-hint'">
      {{ hint() }}
    </p>
    <div class="text-sm text-destructive" aria-live="polite" [id]="fieldId() + '-error'">
      <val-errors [control]="control()" [label]="label()">
        <ng-template valError="required" let-label>{{
          'forms.required' | i18nextEager: { label }
        }}</ng-template>
        <ng-template valError="maxlength" let-label let-error="error">
          {{
            'forms.maxLength'
              | i18nextEager: { label, limit: error.requiredLength, length: error.actualLength }
          }}
        </ng-template>
        <ng-template valError="wholeNumber" let-error="error">
          {{ 'forms.wholeNumber' | i18nextEager: { min: error.min, max: error.max } }}
        </ng-template>
        <ng-template valError="email">
          {{ 'forms.email' | i18nextEager }}
        </ng-template>
        <ng-template valError="server" let-error="error">{{ error }}</ng-template>
        <ng-template valFallback let-label>{{
          'forms.invalid' | i18nextEager: { label }
        }}</ng-template>
      </val-errors>
    </div>
  `,
  host: { class: 'block space-y-1' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldMessages {
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly control = input.required<AbstractControl>();
  readonly hint = input<string>();

  constructor() {
    const changeDetector = inject(ChangeDetectorRef);
    // A form can change a control from outside, such as with markAllAsTouched() or a server
    // error. No input changes then, so the message would stay hidden.
    toObservable(this.control)
      .pipe(
        switchMap((control) => control.events),
        takeUntilDestroyed(),
      )
      .subscribe(() => changeDetector.markForCheck());
  }
}
