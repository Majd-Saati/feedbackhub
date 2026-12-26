import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { NotificationService } from '../../../core/notifications/notification.service';
import {
  Category,
  Preferences,
  PreferenceChanges,
  sortLabels,
} from '../../../core/startup/startup.models';
import { StartupStore } from '../../../core/startup/startup.store';
import { Theme } from '../../../core/theme/theme.service';
import { CheckboxField } from '../../../shared/forms/checkbox-field';
import { SelectField, SelectOption } from '../../../shared/forms/select-field';
import { submitForm } from '../../../shared/forms/submit-form';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { WarnUnsaved } from '../../../shared/forms/warn-unsaved';

const themeLabels: Record<Theme, string> = { LIGHT: 'Light', DARK: 'Dark', SYSTEM: 'System' };
const languageLabels: Record<Preferences['language'], string> = { en: 'English', ar: 'Arabic' };

@Component({
  selector: 'app-preferences-form',
  imports: [
    CheckboxField,
    HlmButtonImports,
    ReactiveFormsModule,
    SelectField,
    ValidSubmit,
    WarnUnsaved,
  ],
  template: `
    <form class="space-y-4" appWarnUnsaved [formGroup]="form" (appValidSubmit)="submit()">
      <div class="grid gap-4 sm:grid-cols-2">
        <app-select-field
          label="Theme"
          [emptyLabel]="defaultLabels().theme"
          [options]="themes"
          [control]="form.controls.theme"
        />
        <app-select-field
          label="Email language"
          [emptyLabel]="defaultLabels().language"
          [options]="languages"
          [control]="form.controls.language"
        />
      </div>
      <fieldset class="space-y-4">
        <legend class="font-medium">When you open the request list</legend>
        <div class="grid gap-4 sm:grid-cols-3">
          <app-select-field
            label="Category"
            emptyLabel="All categories"
            [options]="categories()"
            [control]="form.controls.defaultCategoryId"
          />
          <app-select-field
            label="Status"
            emptyLabel="All statuses"
            [options]="statuses()"
            [control]="form.controls.defaultStatusId"
          />
          <app-select-field
            label="Sort by"
            [emptyLabel]="defaultLabels().defaultSort"
            [options]="sorts"
            [control]="form.controls.defaultSort"
          />
        </div>
      </fieldset>
      <app-checkbox-field
        label="Email me about new comments on my requests"
        [control]="form.controls.notifyOnComment"
      />
      <button hlmBtn type="submit" [attr.aria-disabled]="isSaving()">
        {{ isSaving() ? 'Saving…' : 'Save preferences' }}
      </button>
    </form>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PreferencesForm {
  private readonly startup = inject(StartupStore);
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
  });
  protected readonly isSaving = signal(false);
  protected readonly themes = toOptions(themeLabels);
  protected readonly languages = toOptions(languageLabels);
  protected readonly sorts = toOptions(sortLabels);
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
      customized.includes(name) ? 'Default' : `Default (${value})`;
    return {
      theme: label('theme', themeLabels[theme]),
      language: label('language', languageLabels[language]),
      defaultSort: label('defaultSort', sortLabels[defaultSort]),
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
    this.notifications.success('Your preferences were saved.');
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
  };
}

function toOptions(labels: Record<string, string>): SelectOption[] {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}

function toChoices(items: Category[], currentId: string | null): SelectOption[] {
  return items
    .filter(({ id, isActive }) => isActive || id === currentId)
    .map(({ id, name }) => ({ value: id, label: name }));
}
