import type { Language } from '../settings/setting-definitions';

interface CommentEmailDetails {
  commenter: string;
  requestTitle: string;
  body: string;
  link: string;
}

type EmailText = { subject: string; text: string };

const templates: Record<Language, (details: CommentEmailDetails) => EmailText> =
  {
    en: ({ commenter, requestTitle, body, link }) => ({
      subject: `New comment on "${requestTitle}"`,
      text: [
        `${commenter} commented on your request "${requestTitle}":`,
        body,
        `Open the request: ${link}`,
        'You can turn these emails off in your preferences.',
      ].join('\n\n'),
    }),
    ar: ({ commenter, requestTitle, body, link }) => ({
      subject: `تعليق جديد على "${requestTitle}"`,
      text: [
        `أضاف ${commenter} تعليقًا على طلبك "${requestTitle}":`,
        body,
        `افتح الطلب: ${link}`,
        'يمكنك إيقاف هذه الرسائل من تفضيلاتك.',
      ].join('\n\n'),
    }),
  };

/** Plain text, so nothing written by a user can run as HTML. */
export function writeCommentEmail(
  language: Language,
  details: CommentEmailDetails,
): EmailText {
  return templates[language](details);
}
