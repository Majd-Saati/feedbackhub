import { RegistrationPolicy } from '../settings/setting-definitions';

export interface RegistrationAttempt {
  email: string;
  isAdmin: boolean;
  isInvited: boolean;
}

/**
 * Admins can always join, so a strict policy cannot lock them out.
 * An invitation is always enough, for example for an external partner.
 */
export function isRegistrationAllowed(
  { email, isAdmin, isInvited }: RegistrationAttempt,
  policy: RegistrationPolicy,
  allowedDomains: string[],
): boolean {
  if (isAdmin || isInvited) return true;

  switch (policy) {
    case RegistrationPolicy.Open:
      return true;
    case RegistrationPolicy.RestrictedDomains: {
      const domain = email.slice(email.lastIndexOf('@') + 1);
      return allowedDomains.includes(domain);
    }
    case RegistrationPolicy.InviteOnly:
      return false;
  }
}
