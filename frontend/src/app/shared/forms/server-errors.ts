import { AbstractControl, FormArray, FormGroup } from '@angular/forms';

export interface ServerFieldError {
  field: string;
  message: string;
}

/**
 * Shows the field errors of the API next to their fields. Editing a field removes its error.
 * Returns the errors that match no field. The caller must show them.
 */
export function applyServerErrors(form: FormGroup, errors: ServerFieldError[]): ServerFieldError[] {
  return errors.filter(({ field, message }) => {
    const control = form.get(field);
    if (!control) return true;
    // The API can report several problems for one field. The first is enough.
    if (!control.hasError('server')) control.setErrors({ ...control.errors, server: message });
    control.markAsTouched();
    return false;
  });
}

/** Lets the user submit again, because only the API can check its own rules. */
export function clearServerErrors(control: AbstractControl): void {
  if (control instanceof FormGroup || control instanceof FormArray) {
    Object.values(control.controls).forEach(clearServerErrors);
  }
  if (control.hasError('server')) control.updateValueAndValidity();
}
