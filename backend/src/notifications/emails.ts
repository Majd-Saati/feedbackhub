import { Language } from '../settings/setting-definitions';

export interface EmailText {
  subject: string;
  text: string;
}

interface AboutRequest {
  requestTitle: string;
  link: string;
}

type CommentDetails = AboutRequest & { commenter: string; body: string };
type VoteDetails = AboutRequest & { voteCount: number };
type StatusDetails = AboutRequest & { statusName: string };

interface Emails {
  comment(details: CommentDetails): EmailText;
  vote(details: VoteDetails): EmailText;
  statusChange(details: StatusDetails): EmailText;
  accountDeletion(): EmailText;
}

/** Plain text, so nothing written by a user can run as HTML. */
const paragraphs = (...lines: string[]) => lines.join('\n\n');

const openEnglish = (link: string) =>
  paragraphs(
    `Open the request: ${link}`,
    'You can turn these emails off in your preferences.',
  );

const openArabic = (link: string) =>
  paragraphs(`افتح الطلب: ${link}`, 'يمكنك إيقاف هذه الرسائل من تفضيلاتك.');

/** Every email of the application, in the language of the receiver. */
export const emails: Record<Language, Emails> = {
  [Language.English]: {
    comment: ({ commenter, requestTitle, body, link }) => ({
      subject: `New comment on "${requestTitle}"`,
      text: paragraphs(
        `${commenter} commented on your request "${requestTitle}":`,
        body,
        openEnglish(link),
      ),
    }),
    vote: ({ requestTitle, voteCount, link }) => ({
      subject: `New vote for "${requestTitle}"`,
      text: paragraphs(
        `Someone voted for your request "${requestTitle}".`,
        `Votes now: ${voteCount}`,
        openEnglish(link),
      ),
    }),
    statusChange: ({ requestTitle, statusName, link }) => ({
      subject: `"${requestTitle}" is now "${statusName}"`,
      text: paragraphs(
        `The status of your request "${requestTitle}" is now "${statusName}".`,
        openEnglish(link),
      ),
    }),
    accountDeletion: () => ({
      subject: 'Your FeedbackHub account was deleted',
      text: paragraphs(
        'Your sign-in, name, email, preferences and votes were removed.',
        'Your requests and comments stay, with "Deleted user" as their author.',
        'If you did not do this, contact an admin.',
      ),
    }),
  },
  [Language.Arabic]: {
    comment: ({ commenter, requestTitle, body, link }) => ({
      subject: `تعليق جديد على "${requestTitle}"`,
      text: paragraphs(
        `أضاف ${commenter} تعليقًا على طلبك "${requestTitle}":`,
        body,
        openArabic(link),
      ),
    }),
    vote: ({ requestTitle, voteCount, link }) => ({
      subject: `صوت جديد لطلبك "${requestTitle}"`,
      text: paragraphs(
        `صوّت أحد الأشخاص لطلبك "${requestTitle}".`,
        `عدد الأصوات الآن: ${voteCount}`,
        openArabic(link),
      ),
    }),
    statusChange: ({ requestTitle, statusName, link }) => ({
      subject: `تغيّرت حالة طلبك "${requestTitle}"`,
      text: paragraphs(
        `أصبحت حالة طلبك "${requestTitle}": "${statusName}".`,
        openArabic(link),
      ),
    }),
    accountDeletion: () => ({
      subject: 'حُذف حسابك في FeedbackHub',
      text: paragraphs(
        'حُذفت بيانات دخولك واسمك وبريدك وتفضيلاتك وأصواتك.',
        'تبقى طلباتك وتعليقاتك، ويظهر "Deleted user" ككاتب لها.',
        'إذا لم تفعل ذلك بنفسك، فتواصل مع أحد المشرفين.',
      ),
    }),
  },
};
