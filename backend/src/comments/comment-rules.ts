interface ApprovalContext {
  requireApproval: boolean;
  isAdmin: boolean;
}

/** Admins moderate, so their own comments do not wait. */
export function isApprovedOnCreate(context: ApprovalContext): boolean {
  return context.isAdmin || !context.requireApproval;
}

/**
 * With approval on, an edit needs a new review. Otherwise anyone could change
 * an approved comment into something else. With approval off, a comment that
 * was already waiting keeps waiting.
 */
export function isApprovedAfterEdit(
  wasApproved: boolean,
  context: ApprovalContext,
): boolean {
  if (context.isAdmin) return true;
  return wasApproved && !context.requireApproval;
}
