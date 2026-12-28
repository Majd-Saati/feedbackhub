import { RequestSort } from '../../../core/startup/startup.models';

export interface Author {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface RequestSummary {
  id: string;
  title: string;
  categoryId: string;
  statusId: string;
  isPinned: boolean;
  author: Author;
  voteCount: number;
  hasVoted: boolean;
  /** Approved comments only. */
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RequestDetails extends RequestSummary {
  description: string;
}

export type RequestInput = Pick<RequestDetails, 'title' | 'description' | 'categoryId'>;

/** Only admins can send these. */
export type TriageChanges = Partial<Pick<RequestDetails, 'statusId' | 'isPinned'>>;

export type TriagedRequest = Pick<RequestDetails, 'id' | 'statusId' | 'isPinned' | 'updatedAt'>;

export interface VoteResult {
  voteCount: number;
  hasVoted: boolean;
}

export interface Comment {
  id: string;
  body: string;
  author: Author;
  /** While false, only the author and admins see it. */
  isApproved: boolean;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
}

/** All requests, or only those of the signed-in user. */
export type RequestScope = 'all' | 'own';

export interface RequestListQuery {
  search?: string;
  categoryId?: string;
  statusId?: string;
  sort: RequestSort;
  page: number;
  pageSize: number;
}
