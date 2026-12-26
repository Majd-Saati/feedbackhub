import { Directive, booleanAttribute, computed, input } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';

let nextId = 0;

/** What every field has in common. The IDs link the control to its label, hint and error. */
@Directive()
export abstract class Field<T> {
  readonly label = input.required<string>();
  readonly control = input.required<FormControl<T>>();
  readonly hint = input<string>();
  /** Only for a field whose label is obvious from its place, such as a search box. */
  readonly hideLabel = input(false, { transform: booleanAttribute });

  protected readonly id = `field-${nextId++}`;
  protected readonly describedBy = `${this.id}-hint ${this.id}-error`;
  protected readonly isRequired = computed(
    () =>
      this.control().hasValidator(Validators.required) ||
      this.control().hasValidator(Validators.requiredTrue),
  );
}
