import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { I18NextEagerPipe } from 'angular-i18next';
import { NotificationService } from '../../../core/notifications/notification.service';
import { Category } from '../../../core/startup/startup.models';
import { SelectField } from '../../../shared/forms/select-field';
import { submitForm } from '../../../core/errors/submit-form';
import { TextField } from '../../../shared/forms/text-field';
import { TextareaField } from '../../../shared/forms/textarea-field';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { WarnUnsaved } from '../../../shared/forms/warn-unsaved';
import { RequestDetails, RequestInput } from '../data-access/request.models';

// The same limits as the API.
const MAX_TITLE_LENGTH = 150;
const MAX_DESCRIPTION_LENGTH = 5000;

/** Used in a dialog, for a new request and for editing one. */
@Component({
  selector: 'app-request-form',
  imports: [
    HlmButtonImports,
    HlmDialogImports,
    I18NextEagerPipe,
    ReactiveFormsModule,
    SelectField,
    TextareaField,
    TextField,
    ValidSubmit,
    WarnUnsaved,
  ],
  template: `
    <form class="space-y-4" appWarnUnsaved [formGroup]="form" (appValidSubmit)="submit()">
      <app-text-field
        [label]="'requests.titleField' | i18nextEager"
        [control]="form.controls.title"
      />
      <app-select-field
        [label]="'requests.category' | i18nextEager"
        [emptyLabel]="'requests.chooseCategory' | i18nextEager"
        [options]="options()"
        [control]="form.controls.categoryId"
      />
      <app-textarea-field
        [label]="'requests.description' | i18nextEager"
        [hint]="'requests.descriptionHint' | i18nextEager"
        [control]="form.controls.description"
      />
      <p class="text-sm text-muted-foreground pointer-coarse:hidden">
        {{ 'requests.enterHint' | i18nextEager }}
      </p>
      <hlm-dialog-footer>
        <button hlmBtn variant="outline" type="button" (click)="cancelled.emit()">
          {{ 'common.cancel' | i18nextEager }}
        </button>
        <button hlmBtn type="submit" [attr.aria-disabled]="isSaving()">
          {{ isSaving() ? ('common.saving' | i18nextEager) : submitLabel() }}
        </button>
      </hlm-dialog-footer>
    </form>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestForm implements OnInit {
  private readonly notifications = inject(NotificationService);

  /** Empty for a new request. */
  readonly request = input<RequestDetails>();
  readonly categories = input.required<Category[]>();
  readonly submitLabel = input.required<string>();
  readonly save = input.required<(input: RequestInput) => Promise<RequestDetails>>();
  readonly saved = output<RequestDetails>();
  readonly cancelled = output();

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(MAX_TITLE_LENGTH)],
    }),
    categoryId: new FormControl<string | null>(null, Validators.required),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(MAX_DESCRIPTION_LENGTH)],
    }),
  });
  protected readonly isSaving = signal(false);
  /** A request may keep a category that was retired after it was sent. */
  protected readonly options = computed(() =>
    this.categories()
      .filter(({ id, isActive }) => isActive || id === this.request()?.categoryId)
      .map(({ id, name }) => ({ value: id, label: name })),
  );

  private isDone = false;

  ngOnInit(): void {
    const request = this.request();
    if (!request) return;
    const { title, categoryId, description } = request;
    this.form.setValue({ title, categoryId, description });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.isDone;
  }

  protected async submit(): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    const { title, categoryId, description } = this.form.getRawValue();
    const request = await submitForm(
      this.form,
      // A valid form always has a category.
      () => this.save()({ title, categoryId: categoryId!, description }),
      (message) => this.notifications.error(message),
    );
    this.isSaving.set(false);
    if (!request) return;
    this.isDone = true;
    this.saved.emit(request);
  }
}
