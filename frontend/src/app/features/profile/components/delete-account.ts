import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';

@Component({
  selector: 'app-delete-account',
  imports: [HlmButtonImports],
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
      {{ isDeleting() ? 'Deleting…' : 'Delete account' }}
    </button>
  `,
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteAccount {
  private readonly http = inject(HttpClient);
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
      await firstValueFrom(this.http.delete<void>(`${environment.apiUrl}/users/me`));
      this.deleted.emit();
    } catch {
      // The interceptor explains the error.
    } finally {
      this.isDeleting.set(false);
    }
  }
}
