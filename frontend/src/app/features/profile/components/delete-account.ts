import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { firstValueFrom } from 'rxjs';
import { I18NextEagerPipe } from 'angular-i18next';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { AccountApi } from '../data-access/account.api';
import { LanguageService } from '../../../core/language/language.service';

@Component({
  selector: 'app-delete-account',
  imports: [HlmButtonImports, I18NextEagerPipe, NgIcon],
  providers: [provideIcons({ lucideTrash2 })],
  template: `
    <p>
      {{ 'profile.deleteExplanation' | i18nextEager }}
    </p>
    <button
      hlmBtn
      variant="destructive"
      type="button"
      [attr.aria-disabled]="isDeleting()"
      (click)="remove()"
    >
      <ng-icon aria-hidden="true" name="lucideTrash2" />
      {{ (isDeleting() ? 'profile.deleting' : 'profile.deleteAccount') | i18nextEager }}
    </button>
  `,
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteAccount {
  private readonly api = inject(AccountApi);
  private readonly language = inject(LanguageService);
  private readonly confirm = inject(ConfirmService);

  readonly deleted = output();
  protected readonly isDeleting = signal(false);

  protected async remove(): Promise<void> {
    if (this.isDeleting()) return;
    const isConfirmed = await this.confirm.ask({
      title: this.language.t('profile.deleteTitle'),
      description: this.language.t('profile.deleteWarning'),
      confirmLabel: this.language.t('profile.deleteConfirm'),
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
