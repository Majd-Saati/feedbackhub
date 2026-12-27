import { RequestSummary } from '../data-access/request.models';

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
