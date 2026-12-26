import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CheckboxField } from './checkbox-field';
import { SelectField } from './select-field';
import { applyServerErrors } from './server-errors';
import { TextField } from './text-field';
import { TextareaField } from './textarea-field';
import { ValidSubmit } from './valid-submit';

@Component({
  imports: [CheckboxField, ReactiveFormsModule, SelectField, TextField, TextareaField, ValidSubmit],
  template: `
    <form [formGroup]="form" (appValidSubmit)="submitted()">
      <app-text-field label="Title" hint="Keep it short." [control]="form.controls.title" />
      <app-textarea-field label="Description" [control]="form.controls.description" />
      <app-select-field
        label="Category"
        emptyLabel="Choose a category"
        [options]="[{ value: 'a', label: 'Feature' }]"
        [control]="form.controls.categoryId"
      />
      <app-checkbox-field label="I agree" [control]="form.controls.agree" />
      <button type="submit">Send</button>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestForm {
  readonly submitted = vi.fn();
  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(5)],
    }),
    description: new FormControl('', { nonNullable: true, validators: Validators.required }),
    categoryId: new FormControl<string | null>(null, Validators.required),
    agree: new FormControl(false, { nonNullable: true, validators: Validators.requiredTrue }),
  });
}

describe('form fields', () => {
  const labels = ['Title', 'Description', 'Category', 'I agree'];
  const valid = { title: 'Dark', description: 'Please', categoryId: 'a', agree: true };

  const show = async () => {
    const fixture = TestBed.createComponent(TestForm);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const { form, submitted } = fixture.componentInstance;

    /** Finds the control through its label, as a user or screen reader does. */
    const control = (label: string) => {
      const match = [...element.querySelectorAll('label')].find((item) =>
        item.textContent.includes(label),
      );
      return element.querySelector<HTMLInputElement>(`#${match!.htmlFor}`)!;
    };
    const describe = (label: string) =>
      (control(label).getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) => element.querySelector(`#${id}`)!.textContent.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
    const submit = async () => {
      element.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
      await fixture.whenStable();
    };
    return { fixture, form, submitted, control, describe, submit };
  };

  it('links every label, hint and required state to its control', async () => {
    const { control, describe } = await show();
    expect(new Set(labels.map((label) => control(label).id)).size).toBe(labels.length);
    expect(labels.map((label) => control(label).getAttribute('aria-required'))).toEqual(
      labels.map(() => 'true'),
    );
    expect(describe('Title')).toEqual(['Keep it short.']);
    expect(control('Title').getAttribute('aria-invalid')).toBeNull();
  });

  it('shows every error after an invalid submit, and focuses the first field', async () => {
    const { control, describe, submit, submitted } = await show();
    await submit();
    expect(describe('Title')).toEqual(['Keep it short.', 'Title is required.']);
    expect(labels.slice(1).map(describe)).toEqual(
      labels.slice(1).map((label) => [`${label} is required.`]),
    );
    expect(labels.map((label) => control(label).getAttribute('aria-invalid'))).toEqual(
      labels.map(() => 'true'),
    );
    expect(document.activeElement).toBe(control('Title'));
    expect(submitted).not.toHaveBeenCalled();
  });

  it('shows one error at a time, with the limit', async () => {
    const { fixture, form, describe } = await show();
    form.controls.title.setValue('Too long');
    form.controls.title.markAsTouched();
    await fixture.whenStable();
    expect(describe('Title')).toEqual([
      'Keep it short.',
      'Title must be at most 5 characters. It has 8.',
    ]);
  });

  it('submits a valid form', async () => {
    const { form, submit, submitted } = await show();
    form.setValue(valid);
    await submit();
    expect(submitted).toHaveBeenCalledOnce();
  });

  it('shows errors from the API until the field is edited', async () => {
    const { fixture, form, describe } = await show();
    form.setValue(valid);
    const unmatched = applyServerErrors(form, [
      { field: 'description', message: 'Links are not allowed.' },
      { field: 'description', message: 'A second problem.' },
      { field: 'unknown', message: 'No such field.' },
    ]);
    await fixture.whenStable();
    expect(describe('Description')).toEqual(['Links are not allowed.']);
    expect(unmatched).toEqual([{ field: 'unknown', message: 'No such field.' }]);

    form.controls.description.setValue('Changed');
    await fixture.whenStable();
    expect(describe('Description')).toEqual([]);
  });

  it('can be submitted again after an error from the API', async () => {
    const { form, submit, submitted } = await show();
    form.setValue(valid);
    applyServerErrors(form, [{ field: 'title', message: 'Already used.' }]);
    await submit();
    expect(submitted).toHaveBeenCalledOnce();
  });

  it('writes the chosen values to the form', async () => {
    const { form, control } = await show();
    const select = control('Category') as unknown as HTMLSelectElement;
    select.selectedIndex = 1;
    select.dispatchEvent(new Event('change'));
    control('I agree').click();
    expect(form.controls.categoryId.value).toBe('a');
    expect(form.controls.agree.value).toBe(true);
  });
});
