import { StartupData } from '../core/startup/startup.models';

export const startupData: StartupData = {
  user: {
    id: 'user-1',
    email: 'user@example.test',
    displayName: 'Demo User',
    avatarUrl: null,
    isAdmin: false,
  },
  preferences: {
    theme: 'LIGHT',
    language: 'en',
    defaultSort: 'MOST_VOTED',
    notifyOnComment: true,
    notifyOnVote: true,
    notifyOnStatusChange: true,
    notifyOnAccountDeletion: true,
    defaultCategoryId: 'category-1',
    defaultStatusId: null,
    mainColor: null,
    secondaryColor: null,
    customized: [],
  },
  settings: { commentsRequireApproval: false, features: { voting: true } },
  taxonomy: {
    categories: [
      { id: 'category-1', name: 'Product', isActive: true },
      { id: 'category-2', name: 'Office', isActive: false },
    ],
    statuses: [
      { id: 'status-1', name: 'New', isActive: true, color: '#2563eb', isDefault: true },
      { id: 'status-2', name: 'Done', isActive: true, color: '#16a34a', isDefault: false },
    ],
  },
};
