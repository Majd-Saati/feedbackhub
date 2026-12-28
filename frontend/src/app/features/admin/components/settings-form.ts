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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { submitForm } from '../../../core/errors/submit-form';
import { NotificationService } from '../../../core/notifications/notification.service';
import { emailPreferences, requestSorts } from '../../../core/startup/startup.models';
import { CheckboxField } from '../../../shared/forms/checkbox-field';
import { NumberField, wholeNumber } from '../../../shared/forms/number-field';
import { SelectField } from '../../../shared/forms/select-field';
import { TextareaField } from '../../../shared/forms/textarea-field';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { WarnUnsaved } from '../../../shared/forms/warn-unsaved';
import { RegistrationPolicy, Settings } from '../data-access/settings.api';
import { LanguageService, languages } from '../../../core/language/language.service';
import { themes } from '../../../core/theme/theme.service';

// The same limit as the API.
const MAX_DAILY_SUBMISSIONS = 100;

const policies: RegistrationPolicy[] = ['OPEN', 'INVITE_ONLY', 'RESTRICTED_DOMAINS'];

const nonNullable = { nonNullable: true } as const;

@Component({
  selector: 'app-settings-form',
  imports: [
    CheckboxField,
    HlmButtonImports,
    I18NextEagerPipe,
    NumberField,
    ReactiveFormsModule,
    SelectField,
    TextareaField,
    ValidSubmit,
    WarnUnsaved,
  ],
  template: `
    <form class="space-y-6" appWarnUnsaved [formGroup]="form" (appValidSubmit)="submit()">
      <section class="space-y-4" aria-labelledby="registration-heading">
        <h2 id="registration-heading" class="text-lg font-semibold">
          {{ 'admin.settings.registration' | i18nextEager }}
        </h2>
        <app-select-field
          [label]="'admin.settings.policy' | i18nextEager"
          [hint]="'admin.settings.policyHint' | i18nextEager"
          [options]="policies()"
          [control]="form.controls.registration.controls.policy"
        />
        @if (policy() === 'RESTRICTED_DOMAINS') {
          <app-textarea-field
            [label]="'admin.settings.allowedDomains' | i18nextEager"
            [hint]="'admin.settings.allowedDomainsHint' | i18nextEager"
            [control]="form.controls.registration.controls.allowedDomains"
          />
        }
      </section>
      <section class="space-y-4 border-t pt-6" aria-labelledby="participation-heading">
        <h2 id="participation-heading" class="text-lg font-semibold">
          {{ 'admin.settings.participation' | i18nextEager }}
        </h2>
        <app-number-field
          [label]="'admin.settings.dailyLimit' | i18nextEager"
          [min]="1"
          [max]="maxSubmissions"
          [control]="form.controls.submissions.controls.dailyLimit"
        />
        <app-checkbox-field
          [label]="'admin.settings.voting' | i18nextEager"
          [hint]="'admin.settings.votingHint' | i18nextEager"
          [control]="form.controls.features.controls.voting"
        />
        <app-checkbox-field
          [label]="'admin.settings.requireApproval' | i18nextEager"
          [control]="form.controls.comments.controls.requireApproval"
        />
      </section>
      <section class="space-y-4 border-t pt-6" aria-labelledby="defaults-heading">
        <h2 id="defaults-heading" class="text-lg font-semibold">
          {{ 'admin.settings.defaults' | i18nextEager }}
        </h2>
        <p class="text-sm text-muted-foreground">
          {{ 'admin.settings.defaultsHint' | i18nextEager }}
        </p>
        <div class="grid gap-4 sm:grid-cols-3">
          <app-select-field
            [label]="'layout.theme' | i18nextEager"
            [options]="themes()"
            [control]="form.controls.preferences.controls.theme"
          />
          <app-select-field
            [label]="'layout.language' | i18nextEager"
            [options]="languages()"
            [control]="form.controls.preferences.controls.language"
          />
          <app-select-field
            [label]="'requests.sortBy' | i18nextEager"
            [options]="sorts()"
            [control]="form.controls.preferences.controls.defaultSort"
          />
        </div>
        <fieldset class="space-y-3">
          <legend class="mb-3 font-medium">{{ 'emails.others.title' | i18nextEager }}</legend>
          @for (name of emailPreferences; track name) {
            <app-checkbox-field
              [label]="'emails.others.' + name | i18nextEager"
              [hint]="name === 'notifyOnVote' ? ('emails.voteHint' | i18nextEager) : undefined"
              [control]="form.controls.preferences.controls[name]"
            />
          }
        </fieldset>
      </section>
      <button hlmBtn type="submit" [attr.aria-disabled]="isSaving()">
        {{ (isSaving() ? 'common.saving' : 'admin.settings.save') | i18nextEager }}
      </button>
    </form>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsForm implements OnInit {
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);

  readonly settings = input.required<Settings>();
  readonly save = input.required<(changes: Partial<Settings>) => Promise<Settings>>();
  readonly saved = output();

  /** Nested like the names in the API, so its errors find their fields. */
  protected readonly form = new FormGroup({
    registration: new FormGroup({
      policy: new FormControl<string | null>(null),
      allowedDomains: new FormControl('', nonNullable),
    }),
    submissions: new FormGroup({
      dailyLimit: new FormControl<number | null>(null, [
        Validators.required,
        wholeNumber(1, MAX_DAILY_SUBMISSIONS),
      ]),
    }),
    features: new FormGroup({ voting: new FormControl(false, nonNullable) }),
    comments: new FormGroup({ requireApproval: new FormControl(false, nonNullable) }),
    preferences: new FormGroup({
      theme: new FormControl<string | null>(null),
      language: new FormControl<string | null>(null),
      defaultSort: new FormControl<string | null>(null),
      notifyOnComment: new FormControl(false, nonNullable),
      notifyOnVote: new FormControl(false, nonNullable),
      notifyOnStatusChange: new FormControl(false, nonNullable),
      notifyOnAccountDeletion: new FormControl(false, nonNullable),
    }),
  });
  protected readonly policy = toSignal(
    this.form.controls.registration.controls.policy.valueChanges.pipe(takeUntilDestroyed()),
  );
  protected readonly emailPreferences = emailPreferences;
  protected readonly isSaving = signal(false);
  protected readonly maxSubmissions = MAX_DAILY_SUBMISSIONS;
  protected readonly policies = computed(() =>
    this.language.options(policies, (policy) => `admin.policies.${policy}`),
  );
  protected readonly themes = computed(() =>
    this.language.options(themes, (theme) => `themes.${theme}`),
  );
  protected readonly languages = computed(() =>
    this.language.options(languages, (language) => `languages.${language}`),
  );
  protected readonly sorts = computed(() =>
    this.language.options(requestSorts, (sort) => `sorts.${sort}`),
  );

  ngOnInit(): void {
    this.show(this.settings());
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected async submit(): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    const settings = await submitForm(
      this.form,
      () => this.save()(this.changes()),
      (message) => this.notifications.error(message),
    );
    this.isSaving.set(false);
    if (!settings) return;
    this.show(settings);
    this.saved.emit();
  }

  /** Only what was changed, so two admins do not undo each other's work. */
  private changes(): Partial<Settings> {
    const changes: Record<string, unknown> = {};
    for (const [groupName, group] of Object.entries(this.form.controls)) {
      for (const [name, control] of Object.entries(group.controls)) {
        if (control.dirty) changes[`${groupName}.${name}`] = control.value;
      }
    }
    const domains = 'registration.allowedDomains';
    // Hidden for the other policies, so an error there could not be seen.
    if (this.policy() !== 'RESTRICTED_DOMAINS') delete changes[domains];
    if (domains in changes) changes[domains] = toDomains(String(changes[domains]));
    return changes;
  }

  private show(settings: Settings): void {
    this.form.reset({
      registration: {
        policy: settings['registration.policy'],
        allowedDomains: settings['registration.allowedDomains'].join('\n'),
      },
      submissions: { dailyLimit: settings['submissions.dailyLimit'] },
      features: { voting: settings['features.voting'] },
      comments: { requireApproval: settings['comments.requireApproval'] },
      preferences: {
        theme: settings['preferences.theme'],
        language: settings['preferences.language'],
        defaultSort: settings['preferences.defaultSort'],
        notifyOnComment: settings['preferences.notifyOnComment'],
        notifyOnVote: settings['preferences.notifyOnVote'],
        notifyOnStatusChange: settings['preferences.notifyOnStatusChange'],
        notifyOnAccountDeletion: settings['preferences.notifyOnAccountDeletion'],
      },
    });
  }
}

/** Accepts new lines, spaces and commas between the domains. */
function toDomains(text: string): string[] {
  return text.split(/[\s,]+/).filter(Boolean);
}
