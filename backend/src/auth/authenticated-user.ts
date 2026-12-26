import type { Request } from 'express';

/** What Keycloak confirms about the person making the request. */
export interface Identity {
  keycloakId: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
}

/** The local user behind the request, available after authentication. */
export interface AuthenticatedUser {
  id: string;
  keycloakId: string;
  email: string;
  isAdmin: boolean;
}

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };
