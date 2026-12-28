import { Theme } from '../theme/theme.service';
import { Language } from '../language/language.service';

/** The answer of GET /bootstrap: everything the app needs to start. */
export interface StartupData {
  user: CurrentUser;
  preferences: Preferences;
  settings: PublicSettings;
  taxonomy: Taxonomy;
}

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

export const requestSorts = ['NEWEST', 'MOST_VOTED', 'RECENTLY_UPDATED'] as const;
export type RequestSort = (typeof requestSorts)[number];

/** The emails that a user can switch off. */
export const emailPreferences = [
  'notifyOnComment',
  'notifyOnVote',
  'notifyOnStatusChange',
  'notifyOnAccountDeletion',
] as const;
export type EmailPreference = (typeof emailPreferences)[number];

export interface Preferences extends Record<EmailPreference, boolean> {
  theme: Theme;
  language: Language;
  defaultSort: RequestSort;
  defaultCategoryId: string | null;
  defaultStatusId: string | null;
  /** Null means the default color. */
  mainColor: string | null;
  secondaryColor: string | null;
  /** Chosen by the user. The others follow the application default. */
  customized: ('theme' | 'language' | 'defaultSort' | EmailPreference)[];
}

/** Null means "follow the application default", "no filter" or "the default color". */
export type PreferenceChanges = {
  [Name in Exclude<keyof Preferences, 'customized'>]?: Preferences[Name] | null;
};

export type ProfileChanges = Partial<Pick<CurrentUser, 'displayName' | 'avatarUrl'>>;

export interface PublicSettings {
  commentsRequireApproval: boolean;
  features: { voting: boolean };
}

export interface Taxonomy {
  categories: Category[];
  statuses: Status[];
}

export interface Category {
  id: string;
  name: string;
  /** False once retired: usable in filters, not in new requests. */
  isActive: boolean;
}

export interface Status extends Category {
  color: string;
  /** Given to new requests. */
  isDefault: boolean;
}
