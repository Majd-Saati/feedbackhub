import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';

/** The person's picture, or their initials. Always shown next to the name. */
@Component({
  selector: 'app-user-avatar',
  imports: [HlmAvatarImports],
  template: `
    <hlm-avatar aria-hidden="true">
      @if (user().avatarUrl; as url) {
        <img hlmAvatarImage alt="" referrerpolicy="no-referrer" [src]="url" />
      }
      <span hlmAvatarFallback>{{ initials() }}</span>
    </hlm-avatar>
  `,
  host: { class: 'inline-flex shrink-0' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserAvatar {
  readonly user = input.required<{ displayName: string; avatarUrl: string | null }>();

  protected readonly initials = computed(() => toInitials(this.user().displayName));
}

/** The first letters of the first and last name. */
export function toInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  const chosen = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  // Spread instead of an index, so an emoji is not cut in half.
  return chosen
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
}
