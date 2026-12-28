import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { NotificationService } from '../../../core/notifications/notification.service';
import { submitForm } from '../../../core/errors/submit-form';
import { TextareaField } from '../../../shared/forms/textarea-field';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { WarnUnsaved } from '../../../shared/forms/warn-unsaved';
import { Comment } from '../data-access/request.models';

// The same limit as the API.
const MAX_LENGTH = 2000;

/** Used to add a comment and to edit one. */
@Component({
  selector: 'app-comment-form',
  imports: [
    HlmButtonImports,
    I18NextEagerPipe,
    ReactiveFormsModule,
    TextareaField,
    ValidSubmit,
    WarnUnsaved,
  ],
  template: `
    <form class="space-y-3" appWarnUnsaved [formGroup]="form" (appValidSubmit)="submit()">
      <app-textarea-field [label]="label()" [hint]="hint()" [control]="form.controls.body" />
      <div class="flex flex-wrap gap-2">
        <button hlmBtn type="submit" [attr.aria-disabled]="isSaving()">
          {{ isSaving() ? ('common.saving' | i18nextEager) : submitLabel() }}
        </button>
        @if (isEditing()) {
          <button hlmBtn variant="outline" type="button" (click)="cancelled.emit()">
            {{ 'common.cancel' | i18nextEager }}
          </button>
        }
      </div>
    </form>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommentForm implements OnInit {
  private readonly notifications = inject(NotificationService);

  readonly label = input.required<string>();
  readonly submitLabel = input.required<string>();
  readonly hint = input<string>();
  readonly initialBody = input('');
  /** Opened by the user in place of a comment, so it takes the focus and can be cancelled. */
  readonly isEditing = input(false, { transform: booleanAttribute });
  readonly save = input.required<(body: string) => Promise<Comment>>();
  readonly saved = output<Comment>();
  readonly cancelled = output();

  protected readonly form = new FormGroup({
    body: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(MAX_LENGTH)],
    }),
  });
  protected readonly isSaving = signal(false);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => {
      if (this.isEditing()) element.nativeElement.querySelector('textarea')?.focus();
    });
  }

  ngOnInit(): void {
    this.form.setValue({ body: this.initialBody() });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected async submit(): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    const comment = await submitForm(
      this.form,
      () => this.save()(this.form.getRawValue().body),
      (message) => this.notifications.error(message),
    );
    this.isSaving.set(false);
    if (!comment) return;
    this.form.reset();
    this.saved.emit(comment);
  }
}
