import { Directive } from '@angular/core';
import { BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';
import { BrnTextarea } from '@spartan-ng/brain/textarea';
import { classes } from '@spartan-ng/helm/utils';

/** Changed from Spartan: solid colors and the shared focus ring. */
@Directive({
  selector: '[hlmTextarea]',
  exportAs: 'hlmTextarea',
  hostDirectives: [
    { directive: BrnTextarea, inputs: ['id', 'forceInvalid', 'aria-invalid'] },
    { directive: BrnFieldControlDescribedBy, inputs: ['aria-describedby'] },
  ],
  host: { 'data-slot': 'textarea' },
})
export class HlmTextarea {
  constructor() {
    classes(
      () =>
        'block field-sizing-content min-h-24 py-2 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base text-foreground transition-colors placeholder:text-muted-foreground data-[matches-spartan-invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50',
    );
  }
}
