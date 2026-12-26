import { Directive } from '@angular/core';
import { BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';
import { BrnInput } from '@spartan-ng/brain/input';
import { classes } from '@spartan-ng/helm/utils';

/** Changed from Spartan: solid colors, the shared focus ring and 44px touch targets. */
@Directive({
  selector: '[hlmInput]',
  exportAs: 'hlmInput',
  hostDirectives: [
    { directive: BrnInput, inputs: ['id', 'forceInvalid', 'aria-invalid'] },
    { directive: BrnFieldControlDescribedBy, inputs: ['aria-describedby'] },
  ],
  host: { 'data-slot': 'input' },
})
export class HlmInput {
  constructor() {
    classes(
      () =>
        'h-9 pointer-coarse:h-11 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base text-foreground transition-colors placeholder:text-muted-foreground data-[matches-spartan-invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50',
    );
  }
}
