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

export interface Preferences {
  theme: Theme;
  language: 'en' | 'ar';
  defaultSort: RequestSort;
  notifyOnComment: boolean;
  defaultCategoryId: string | null;
  defaultStatusId: string | null;
  /** Chosen by the user. The others follow the application default. */
  customized: ('theme' | 'language' | 'defaultSort' | 'notifyOnComment')[];
}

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
