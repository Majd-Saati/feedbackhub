import { isApprovedAfterEdit, isApprovedOnCreate } from './comment-rules';

const context = (requireApproval: boolean, isAdmin = false) => ({
  requireApproval,
  isAdmin,
});

describe('isApprovedOnCreate', () => {
  it('waits only when approval is on and the author is not an admin', () => {
    expect(isApprovedOnCreate(context(false))).toBe(true);
    expect(isApprovedOnCreate(context(true))).toBe(false);
    expect(isApprovedOnCreate(context(true, true))).toBe(true);
  });
});

describe('isApprovedAfterEdit', () => {
  it.each([
    [true, context(false), true],
    [true, context(true), false],
    [false, context(false), false],
    [false, context(true), false],
    [true, context(true, true), true],
  ])('was approved: %s, with %j', (wasApproved, given, expected) => {
    expect(isApprovedAfterEdit(wasApproved, given)).toBe(expected);
  });
});
