import { RegistrationPolicy } from '../settings/setting-definitions';
import { isRegistrationAllowed } from './registration-rules';

const { Open, InviteOnly, RestrictedDomains } = RegistrationPolicy;
const visitor = {
  email: 'person@company.test',
  isAdmin: false,
  isInvited: false,
};

describe('isRegistrationAllowed', () => {
  it('lets anyone join when registration is open', () => {
    expect(isRegistrationAllowed(visitor, Open, [])).toBe(true);
  });

  it('requires an invitation when registration is invite-only', () => {
    const invited = { ...visitor, isInvited: true };
    expect(isRegistrationAllowed(visitor, InviteOnly, [])).toBe(false);
    expect(isRegistrationAllowed(invited, InviteOnly, [])).toBe(true);
  });

  it.each([
    ['person@company.test', true],
    ['person@other.test', false],
    ['person@mail.company.test', false],
    ['person@evilcompany.test', false],
    ['company.test@other.test', false],
  ])('checks the exact domain of %s', (email, expected) => {
    const attempt = { ...visitor, email };
    expect(
      isRegistrationAllowed(attempt, RestrictedDomains, ['company.test']),
    ).toBe(expected);
  });

  it('never locks out admins', () => {
    const admin = { ...visitor, isAdmin: true };
    expect(isRegistrationAllowed(admin, InviteOnly, [])).toBe(true);
    expect(isRegistrationAllowed(admin, RestrictedDomains, [])).toBe(true);
  });
});
