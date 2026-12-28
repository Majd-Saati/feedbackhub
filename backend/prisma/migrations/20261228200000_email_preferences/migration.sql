-- More emails that a user can switch off. Empty follows the application default.
ALTER TABLE "user_preferences"
  ADD COLUMN "notify_on_vote" BOOLEAN,
  ADD COLUMN "notify_on_status_change" BOOLEAN,
  ADD COLUMN "notify_on_account_deletion" BOOLEAN;

-- When the author was last told about a vote, so many votes do not fill the inbox.
ALTER TABLE "feedback_requests" ADD COLUMN "vote_email_at" TIMESTAMPTZ(3);
