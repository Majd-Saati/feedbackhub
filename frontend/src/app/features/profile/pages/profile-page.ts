import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Placeholder until step 23 of plan.md. */
@Component({
  selector: 'app-profile-page',
  template: `
    <h1 class="text-2xl font-semibold">Profile</h1>
    <p class="text-muted-foreground">This page is not available yet.</p>
  `,
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {}
