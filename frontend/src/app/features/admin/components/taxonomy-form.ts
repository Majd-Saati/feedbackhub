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
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { submitForm } from '../../../core/errors/submit-form';
import { NotificationService } from '../../../core/notifications/notification.service';
import { ColorField } from '../../../shared/forms/color-field';
import { TextField } from '../../../shared/forms/text-field';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { WarnUnsaved } from '../../../shared/forms/warn-unsaved';
import { TaxonomyInput, TaxonomyItem } from '../data-access/taxonomy.api';

// The same limit as the API.
const MAX_LENGTH = 50;
const FIRST_COLOR = '#2563eb';

/** Used to add a category or status, and to edit one. */
@Component({
  selector: 'app-taxonomy-form',
  imports: [
    ColorField,
    HlmButtonImports,
    I18NextEagerPipe,
    NgIcon,
    ReactiveFormsModule,
    TextField,
    ValidSubmit,
    WarnUnsaved,
  ],
  providers: [provideIcons({ lucidePlus })],
  template: `
    <form
      class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start"
      appWarnUnsaved
      [formGroup]="form"
      (appValidSubmit)="submit()"
    >
      <app-text-field
        class="sm:min-w-48 sm:flex-1"
        [label]="nameLabel()"
        [control]="form.controls.name"
      />
      @if (hasColor()) {
        <app-color-field
          [label]="'admin.taxonomy.color' | i18nextEager"
          [control]="form.controls.color"
        />
      }
      <div class="flex flex-col gap-2 sm:mt-5 sm:flex-row">
        <button
          hlmBtn
          type="submit"
          [variant]="isEditing() ? 'default' : 'outline'"
          [attr.aria-disabled]="isSaving()"
        >
          @if (!isEditing()) {
            <ng-icon aria-hidden="true" name="lucidePlus" />
          }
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
export class TaxonomyForm implements OnInit {
  private readonly notifications = inject(NotificationService);

  readonly nameLabel = input.required<string>();
  readonly submitLabel = input.required<string>();
  readonly hasColor = input.required<boolean>();
  readonly item = input<TaxonomyItem>();
  /** Opened by the user in place of an item, so it takes the focus and can be cancelled. */
  readonly isEditing = input(false, { transform: booleanAttribute });
  readonly save = input.required<(input: TaxonomyInput) => Promise<TaxonomyItem>>();
  readonly saved = output<TaxonomyItem>();
  readonly cancelled = output();

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(MAX_LENGTH)],
    }),
    color: new FormControl(FIRST_COLOR, { nonNullable: true }),
  });
  protected readonly isSaving = signal(false);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => {
      if (this.isEditing()) element.nativeElement.querySelector('input')?.focus();
    });
  }

  ngOnInit(): void {
    const { name = '', color = FIRST_COLOR } = this.item() ?? {};
    this.form.setValue({ name, color });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected async submit(): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    const { name, color } = this.form.getRawValue();
    const item = await submitForm(
      this.form,
      () => this.save()(this.hasColor() ? { name, color } : { name }),
      (message) => this.notifications.error(message),
    );
    this.isSaving.set(false);
    if (!item) return;
    this.form.reset();
    this.saved.emit(item);
  }
}
