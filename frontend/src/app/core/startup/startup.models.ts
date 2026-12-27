import { Theme } from '../theme/theme.service';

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

export type RequestSort = 'NEWEST' | 'MOST_VOTED' | 'RECENTLY_UPDATED';

export const sortLabels: Record<RequestSort, string> = {
  NEWEST: 'Newest',
  MOST_VOTED: 'Most voted',
  RECENTLY_UPDATED: 'Recently updated',
};

export const themeLabels: Record<Theme, string> = {
  LIGHT: 'Light',
  DARK: 'Dark',
  SYSTEM: 'System',
};

export const languageLabels = { en: 'English', ar: 'Arabic' };

export interface Preferences {
  theme: Theme;
  language: keyof typeof languageLabels;
  defaultSort: RequestSort;
  notifyOnComment: boolean;
  defaultCategoryId: string | null;
  defaultStatusId: string | null;
  /** Chosen by the user. The others follow the application default. */
  customized: ('theme' | 'language' | 'defaultSort' | 'notifyOnComment')[];
}

/** Null means "follow the application default" or "no filter". */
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
