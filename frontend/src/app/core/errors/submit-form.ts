import { FormGroup } from '@angular/forms';
import { readApiError } from './api-error';
import { applyServerErrors } from '../../shared/forms/server-errors';

/**
 * Runs a request for a form and shows its field errors next to the fields. The interceptor
 * explains every other error. Returns undefined on failure, and the text stays in the form.
 */
export async function submitForm<T>(
  form: FormGroup,
  send: () => Promise<T>,
  showUnmatched: (message: string) => void,
): Promise<T | undefined> {
  try {
    return await send();
  } catch (error) {
    applyServerErrors(form, readApiError(error)?.errors ?? []).forEach(({ message }) =>
      showUnmatched(message),
    );
    return undefined;
  }
}
