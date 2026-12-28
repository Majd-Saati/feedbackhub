import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { concatMap, filter, map, merge } from 'rxjs';
import { NotificationService } from '../../../core/notifications/notification.service';
import {
  Category,
  Preferences,
  PreferenceChanges,
  emailPreferences,
  requestSorts,
} from '../../../core/startup/startup.models';
import { StartupStore } from '../../../core/startup/startup.store';
import { CheckboxField } from '../../../shared/forms/checkbox-field';
import { SelectField, SelectOption } from '../../../shared/forms/select-field';
import { submitForm } from '../../../core/errors/submit-form';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { WarnUnsaved } from '../../../shared/forms/warn-unsaved';
import { LanguageService, languages } from '../../../core/language/language.service';
import { themes } from '../../../core/theme/theme.service';

@Component({
  selector: 'app-preferences-form',
  imports: [
    CheckboxField,
    HlmButtonImports,
    I18NextEagerPipe,
    ReactiveFormsModule,
    SelectField,
    ValidSubmit,
    WarnUnsaved,
  ],
  template: `
    <form class="space-y-4" appWarnUnsaved [formGroup]="form" (appValidSubmit)="submit()">
      <div class="grid gap-4 sm:grid-cols-2">
        <app-select-field
          [label]="'layout.theme' | i18nextEager"
          [emptyLabel]="defaultLabels().theme"
          [options]="themes()"
          [control]="form.controls.theme"
        />
        <app-select-field
          [label]="'profile.language' | i18nextEager"
          [hint]="'profile.languageHint' | i18nextEager"
          [emptyLabel]="defaultLabels().language"
          [options]="languages()"
          [control]="form.controls.language"
        />
      </div>
      <fieldset class="space-y-4">
        <legend class="font-medium">{{ 'profile.listDefaults' | i18nextEager }}</legend>
        <div class="grid gap-4 sm:grid-cols-3">
          <app-select-field
            [label]="'requests.category' | i18nextEager"
            [emptyLabel]="'requests.allCategories' | i18nextEager"
            [options]="categories()"
            [control]="form.controls.defaultCategoryId"
          />
          <app-select-field
            [label]="'requests.status' | i18nextEager"
            [emptyLabel]="'requests.allStatuses' | i18nextEager"
            [options]="statuses()"
            [control]="form.controls.defaultStatusId"
          />
          <app-select-field
            [label]="'requests.sortBy' | i18nextEager"
            [emptyLabel]="defaultLabels().defaultSort"
            [options]="sorts()"
            [control]="form.controls.defaultSort"
          />
        </div>
      </fieldset>
      <fieldset class="space-y-3">
        <legend class="mb-3 font-medium">{{ 'emails.mine.title' | i18nextEager }}</legend>
        @for (name of emailPreferences; track name) {
          <app-checkbox-field
            [label]="'emails.mine.' + name | i18nextEager"
            [hint]="name === 'notifyOnVote' ? ('emails.voteHint' | i18nextEager) : undefined"
            [control]="form.controls[name]"
          />
        }
      </fieldset>
      <button hlmBtn type="submit" [attr.aria-disabled]="isSaving()">
        {{ (isSaving() ? 'common.saving' : 'profile.savePreferences') | i18nextEager }}
      </button>
    </form>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PreferencesForm {
  private readonly startup = inject(StartupStore);
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);
  private readonly preferences = computed(() => this.startup.loaded().preferences);

  /** In a select, null means "follow the application default" or "no filter". */
  readonly form = new FormGroup({
    theme: new FormControl<string | null>(null),
    language: new FormControl<string | null>(null),
    defaultSort: new FormControl<string | null>(null),
    defaultCategoryId: new FormControl<string | null>(null),
    defaultStatusId: new FormControl<string | null>(null),
    notifyOnComment: new FormControl(false, { nonNullable: true }),
    notifyOnVote: new FormControl(false, { nonNullable: true }),
    notifyOnStatusChange: new FormControl(false, { nonNullable: true }),
    notifyOnAccountDeletion: new FormControl(false, { nonNullable: true }),
  });
  protected readonly emailPreferences = emailPreferences;
  protected readonly isSaving = signal(false);
  protected readonly themes = computed(() =>
    this.language.options(themes, (theme) => `themes.${theme}`),
  );
  protected readonly languages = computed(() =>
    this.language.options(languages, (language) => `languages.${language}`),
  );
  protected readonly sorts = computed(() =>
    this.language.options(requestSorts, (sort) => `sorts.${sort}`),
  );
  protected readonly categories = computed(() =>
    toChoices(this.startup.loaded().taxonomy.categories, this.preferences().defaultCategoryId),
  );
  protected readonly statuses = computed(() =>
    toChoices(this.startup.loaded().taxonomy.statuses, this.preferences().defaultStatusId),
  );
  protected readonly defaultLabels = computed(() => {
    const { customized, theme, language, defaultSort } = this.preferences();
    // The API sends one value, so the default is known only while the user follows it.
    const label = (name: Preferences['customized'][number], value: string) =>
      customized.includes(name)
        ? this.language.t('profile.default')
        : this.language.t('profile.defaultValue', { value });
    return {
      theme: label('theme', this.language.t(`themes.${theme}`)),
      language: label('language', this.language.t(`languages.${language}`)),
      defaultSort: label('defaultSort', this.language.t(`sorts.${defaultSort}`)),
    };
  });

  constructor() {
    // Also after a change elsewhere, such as in the theme menu. Unsaved choices stay.
    effect(() => {
      const saved: Record<string, unknown> = toFormValue(this.preferences());
      const controls: Record<string, AbstractControl> = this.form.controls;
      for (const [name, control] of Object.entries(controls)) {
        if (control.pristine) control.reset(saved[name]);
      }
    });
    // Like the menus in the header, these two need no save button. One after the other, so
    // the last choice wins.
    const { theme, language } = this.form.controls;
    merge(
      this.choicesOf(theme).pipe(map((value) => ({ theme: value }) as PreferenceChanges)),
      this.choicesOf(language).pipe(map((value) => ({ language: value }) as PreferenceChanges)),
    )
      .pipe(
        concatMap((change) => this.saveAtOnce(change)),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected async submit(): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    const saved = await submitForm(
      this.form,
      () => this.startup.savePreferences(this.changes()),
      (message) => this.notifications.error(message),
    );
    this.isSaving.set(false);
    if (!saved) return;
    this.form.reset(toFormValue(saved));
    this.notifications.success(this.language.t('profile.preferencesSaved'));
  }

  /** Only what the user picks. A reset by the code leaves the control pristine. */
  private choicesOf(control: FormControl<string | null>) {
    return control.valueChanges.pipe(filter(() => control.dirty));
  }

  private async saveAtOnce(change: PreferenceChanges): Promise<void> {
    try {
      await this.startup.savePreferences(change);
    } catch {
      // The interceptor explains the error, and the field shows the saved value again.
    }
    const saved: Record<string, unknown> = toFormValue(this.preferences());
    const controls: Record<string, AbstractControl> = this.form.controls;
    for (const [name, value] of Object.entries(change)) {
      // A newer choice is still waiting to be saved.
      if (controls[name].value === value) controls[name].reset(saved[name]);
    }
  }

  /** Only what the user touched. The rest keeps following the application default. */
  private changes(): PreferenceChanges {
    return Object.fromEntries(
      Object.entries(this.form.controls)
        .filter(([, control]) => control.dirty)
        .map(([name, control]) => [name, control.value]),
    );
  }
}

function toFormValue(preferences: Preferences) {
  const own = (name: 'theme' | 'language' | 'defaultSort') =>
    preferences.customized.includes(name) ? preferences[name] : null;
  return {
    theme: own('theme'),
    language: own('language'),
    defaultSort: own('defaultSort'),
    defaultCategoryId: preferences.defaultCategoryId,
    defaultStatusId: preferences.defaultStatusId,
    notifyOnComment: preferences.notifyOnComment,
    notifyOnVote: preferences.notifyOnVote,
    notifyOnStatusChange: preferences.notifyOnStatusChange,
    notifyOnAccountDeletion: preferences.notifyOnAccountDeletion,
  };
}

function toChoices(items: Category[], currentId: string | null): SelectOption[] {
  return items
    .filter(({ id, isActive }) => isActive || id === currentId)
    .map(({ id, name }) => ({ value: id, label: name }));
}
