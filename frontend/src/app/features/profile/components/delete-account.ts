import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { firstValueFrom } from 'rxjs';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { AccountApi } from '../data-access/account.api';

@Component({
  selector: 'app-delete-account',
  imports: [HlmButtonImports, NgIcon],
  providers: [provideIcons({ lucideTrash2 })],
  template: `
    <p>
      This removes your sign-in, name, email, preferences and votes. Your requests and comments
      stay, and show "Deleted user" as their author.
    </p>
    <button
      hlmBtn
      variant="destructive"
      type="button"
      [attr.aria-disabled]="isDeleting()"
      (click)="remove()"
    >
      <ng-icon aria-hidden="true" name="lucideTrash2" />
      {{ isDeleting() ? 'Deleting…' : 'Delete account' }}
    </button>
  `,
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteAccount {
  private readonly api = inject(AccountApi);
  private readonly confirm = inject(ConfirmService);

  readonly deleted = output();
  protected readonly isDeleting = signal(false);

  protected async remove(): Promise<void> {
    if (this.isDeleting()) return;
    const isConfirmed = await this.confirm.ask({
      title: 'Delete your account?',
      description:
        'You are signed out, and cannot sign in with this account again. This cannot be undone.',
      confirmLabel: 'Delete my account',
    });
    if (!isConfirmed) return;
    this.isDeleting.set(true);
    try {
      await firstValueFrom(this.api.remove());
      this.deleted.emit();
    } catch {
      // The interceptor explains the error.
    } finally {
      this.isDeleting.set(false);
    }
  }
}
