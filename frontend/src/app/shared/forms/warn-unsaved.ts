import { Directive, inject } from '@angular/core';
import { FormGroupDirective } from '@angular/forms';

/** Lets the browser ask before the tab is closed while the form has unsaved text. */
@Directive({
  selector: 'form[formGroup][appWarnUnsaved]',
  host: { '(window:beforeunload)': 'warn($event)' },
})
export class WarnUnsaved {
  private readonly formDirective = inject(FormGroupDirective);

  protected warn(event: BeforeUnloadEvent): void {
    if (this.formDirective.form.dirty) event.preventDefault();
  }
}
