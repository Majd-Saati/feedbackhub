import { Directive, ElementRef, Injector, afterNextRender, inject, output } from '@angular/core';
import { FormGroupDirective } from '@angular/forms';
import { clearServerErrors } from './server-errors';

/**
 * Emits only when the form is valid. Otherwise it shows every error and moves the focus to
 * the first field that needs attention.
 */
@Directive({
  selector: 'form[formGroup][appValidSubmit]',
  host: { novalidate: '', '(submit)': 'submit()' },
})
export class ValidSubmit {
  private readonly formDirective = inject(FormGroupDirective);
  private readonly element = inject<ElementRef<HTMLFormElement>>(ElementRef);
  private readonly injector = inject(Injector);

  readonly appValidSubmit = output();

  protected submit(): void {
    const form = this.formDirective.form;
    clearServerErrors(form);
    if (form.valid) {
      this.appValidSubmit.emit();
      return;
    }
    form.markAllAsTouched();
    afterNextRender(
      () => this.element.nativeElement.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(),
      { injector: this.injector },
    );
  }
}
