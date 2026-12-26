import { StartupData } from '../../../core/startup/startup.models';
import { RequestSummary } from '../data-access/request.models';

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
    defaultCategoryId: 'category-1',
    defaultStatusId: null,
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

export function buildRequest(changes: Partial<RequestSummary> = {}): RequestSummary {
  return {
    id: 'request-1',
    title: 'Export reports',
    categoryId: 'category-1',
    statusId: 'status-1',
    isPinned: false,
    author: { id: 'user-2', displayName: 'Other User', avatarUrl: null },
    voteCount: 1,
    hasVoted: false,
    commentCount: 0,
    createdAt: '2026-01-02T10:00:00.000Z',
    updatedAt: '2026-01-02T10:00:00.000Z',
    ...changes,
  };
}
