/**
 * The first two accounts match the demo users in the Keycloak realm. The others
 * cannot sign in and exist only to author sample content.
 */
export const demoUsers = [
  {
    keycloakId: '11111111-1111-4111-8111-111111111111',
    email: 'user@feedbackhub.test',
    displayName: 'Demo User',
  },
  {
    keycloakId: '22222222-2222-4222-8222-222222222222',
    email: 'admin@feedbackhub.test',
    displayName: 'Demo Admin',
  },
  {
    keycloakId: '33333333-3333-4333-8333-333333333333',
    email: 'lina@feedbackhub.test',
    displayName: 'Lina Haddad',
  },
  {
    keycloakId: '44444444-4444-4444-8444-444444444444',
    email: 'omar@feedbackhub.test',
    displayName: 'Omar Nasser',
  },
  {
    keycloakId: '55555555-5555-4555-8555-555555555555',
    email: 'maya@feedbackhub.test',
    displayName: 'Maya Klein',
  },
  {
    keycloakId: '66666666-6666-4666-8666-666666666666',
    email: 'jonas@feedbackhub.test',
    displayName: 'Jonas Weber',
  },
  {
    keycloakId: '77777777-7777-4777-8777-777777777777',
    email: 'sofia@feedbackhub.test',
    displayName: 'Sofia Rossi',
  },
  {
    keycloakId: '88888888-8888-4888-8888-888888888888',
    email: 'adam@feedbackhub.test',
    displayName: 'Adam Novak',
  },
];

interface DemoRequest {
  title: string;
  description: string;
  category: string;
  status: string;
  author: string;
  daysAgo: number;
  votes: number;
  isPinned?: boolean;
}

export const demoRequests: DemoRequest[] = [
  {
    title: 'Dark mode for the dashboard',
    description:
      'The dashboard is hard to read in the evening. Please add a dark theme that follows the system setting.',
    category: 'Feature',
    status: 'In Progress',
    author: 'lina@feedbackhub.test',
    daysAgo: 40,
    votes: 7,
    isPinned: true,
  },
  {
    title: 'Export reports to CSV',
    description:
      'I copy numbers into a spreadsheet by hand every Monday. A CSV export would save about an hour a week.',
    category: 'Feature',
    status: 'Planned',
    author: 'omar@feedbackhub.test',
    daysAgo: 35,
    votes: 6,
  },
  {
    title: 'Login page is slow on mobile',
    description:
      'The sign-in page takes around ten seconds to load on a phone with a normal mobile connection.',
    category: 'Bug',
    status: 'Under Review',
    author: 'maya@feedbackhub.test',
    daysAgo: 12,
    votes: 5,
  },
  {
    title: 'Search ignores accented characters',
    description:
      'Searching for "resume" does not find "résumé". Results should match both spellings.',
    category: 'Bug',
    status: 'New',
    author: 'sofia@feedbackhub.test',
    daysAgo: 2,
    votes: 3,
  },
  {
    title: 'Keyboard shortcuts for common actions',
    description:
      'Shortcuts for creating, searching and saving would help people who work in the tool all day.',
    category: 'Improvement',
    status: 'Under Review',
    author: 'jonas@feedbackhub.test',
    daysAgo: 20,
    votes: 4,
  },
  {
    title: 'Weekly summary email',
    description:
      'A short email every Friday with what changed would keep the team informed without another meeting.',
    category: 'Feature',
    status: 'New',
    author: 'user@feedbackhub.test',
    daysAgo: 3,
    votes: 4,
  },
  {
    title: 'Attachments fail above 5 MB',
    description:
      'Uploading a 6 MB PDF shows a blank page instead of an error. The limit should be explained.',
    category: 'Bug',
    status: 'Done',
    author: 'adam@feedbackhub.test',
    daysAgo: 60,
    votes: 6,
  },
  {
    title: 'Undo for deleted items',
    description:
      'I deleted the wrong project last week and could not get it back. An undo option would prevent this.',
    category: 'Feature',
    status: 'Planned',
    author: 'lina@feedbackhub.test',
    daysAgo: 28,
    votes: 7,
  },
  {
    title: 'Clearer names in the settings menu',
    description:
      '"Options" and "Preferences" sound the same. Can we merge them or rename one?',
    category: 'Improvement',
    status: 'Done',
    author: 'omar@feedbackhub.test',
    daysAgo: 75,
    votes: 2,
  },
  {
    title: 'Can I change my notification email?',
    description:
      'My team uses a shared inbox. Is there a way to send notifications there instead?',
    category: 'Question',
    status: 'Done',
    author: 'maya@feedbackhub.test',
    daysAgo: 18,
    votes: 1,
  },
  {
    title: 'Calendar integration',
    description:
      'Deadlines should appear in the company calendar, so nobody has to check two places.',
    category: 'Feature',
    status: 'Under Review',
    author: 'sofia@feedbackhub.test',
    daysAgo: 25,
    votes: 5,
  },
  {
    title: 'Table columns reset after refresh',
    description:
      'I hide three columns every morning. The table should remember my choice.',
    category: 'Bug',
    status: 'In Progress',
    author: 'user@feedbackhub.test',
    daysAgo: 15,
    votes: 4,
  },
  {
    title: 'Rewrite the app as a desktop program',
    description: 'A native desktop version might feel faster than the browser.',
    category: 'Feature',
    status: 'Declined',
    author: 'adam@feedbackhub.test',
    daysAgo: 90,
    votes: 1,
  },
  {
    title: 'Bulk edit for tasks',
    description:
      'Changing the owner of fifty tasks one by one takes far too long.',
    category: 'Feature',
    status: 'Planned',
    author: 'jonas@feedbackhub.test',
    daysAgo: 33,
    votes: 6,
  },
  {
    title: 'Dates use the wrong format',
    description:
      'Dates are shown as month/day. Our office reads them as day/month, which causes mistakes.',
    category: 'Bug',
    status: 'New',
    author: 'lina@feedbackhub.test',
    daysAgo: 1,
    votes: 3,
  },
  {
    title: 'Who can see my drafts?',
    description:
      'I am not sure whether my manager can read drafts before I publish them.',
    category: 'Question',
    status: 'New',
    author: 'omar@feedbackhub.test',
    daysAgo: 4,
    votes: 0,
  },
  {
    title: 'Larger text option',
    description:
      'The default text is small on high-resolution screens. A size setting would help.',
    category: 'Improvement',
    status: 'Under Review',
    author: 'maya@feedbackhub.test',
    daysAgo: 22,
    votes: 3,
  },
  {
    title: 'Print layout cuts off the last column',
    description:
      'Printing any report on A4 hides the last column, even in landscape.',
    category: 'Bug',
    status: 'New',
    author: 'adam@feedbackhub.test',
    daysAgo: 6,
    votes: 2,
  },
  {
    title: 'Save filters as views',
    description:
      'I use the same four filters daily. Saving them under a name would be very useful.',
    category: 'Feature',
    status: 'New',
    author: 'sofia@feedbackhub.test',
    daysAgo: 8,
    votes: 5,
  },
  {
    title: 'Faster project switching',
    description:
      'A quick switcher in the header would avoid going back to the home page every time.',
    category: 'Improvement',
    status: 'Planned',
    author: 'jonas@feedbackhub.test',
    daysAgo: 30,
    votes: 4,
  },
  {
    title: 'Notifications arrive twice',
    description:
      'Since the last update I receive every notification two times.',
    category: 'Bug',
    status: 'Done',
    author: 'user@feedbackhub.test',
    daysAgo: 45,
    votes: 7,
  },
  {
    title: 'Onboarding guide for new employees',
    description:
      'New colleagues ask the same questions each month. A short guided tour would answer most of them.',
    category: 'Improvement',
    status: 'New',
    author: 'lina@feedbackhub.test',
    daysAgo: 5,
    votes: 2,
  },
  {
    title: 'Public roadmap page',
    description:
      'It would help to see what is planned for the next quarter in one place.',
    category: 'Feature',
    status: 'Declined',
    author: 'maya@feedbackhub.test',
    daysAgo: 50,
    votes: 3,
  },
  {
    title: 'Is there an API?',
    description:
      'We would like to connect our reporting tool. Is an API available or planned?',
    category: 'Question',
    status: 'Under Review',
    author: 'jonas@feedbackhub.test',
    daysAgo: 10,
    votes: 2,
  },
];

interface DemoComment {
  requestTitle: string;
  author: string;
  body: string;
  isApproved?: boolean;
}

export const demoComments: DemoComment[] = [
  {
    requestTitle: 'Dark mode for the dashboard',
    author: 'omar@feedbackhub.test',
    body: 'Yes please. Following the system setting would be perfect.',
  },
  {
    requestTitle: 'Dark mode for the dashboard',
    author: 'admin@feedbackhub.test',
    body: 'We are working on this now. The first version covers the dashboard only.',
  },
  {
    requestTitle: 'Dark mode for the dashboard',
    author: 'sofia@feedbackhub.test',
    body: 'Please check the chart colors too, they are hard to read on dark backgrounds.',
  },
  {
    requestTitle: 'Export reports to CSV',
    author: 'maya@feedbackhub.test',
    body: 'Excel format would also work for our team.',
  },
  {
    requestTitle: 'Export reports to CSV',
    author: 'admin@feedbackhub.test',
    body: 'CSV comes first because every spreadsheet tool can open it.',
  },
  {
    requestTitle: 'Login page is slow on mobile',
    author: 'jonas@feedbackhub.test',
    body: 'Same here. It is much faster on Wi-Fi.',
  },
  {
    requestTitle: 'Weekly summary email',
    author: 'lina@feedbackhub.test',
    body: 'Could we choose the day?',
  },
  {
    requestTitle: 'Undo for deleted items',
    author: 'adam@feedbackhub.test',
    body: 'This happened to me as well.',
  },
  {
    requestTitle: 'Undo for deleted items',
    author: 'user@feedbackhub.test',
    body: 'Keeping deleted items for 30 days would be enough.',
  },
  {
    requestTitle: 'Bulk edit for tasks',
    author: 'omar@feedbackhub.test',
    body: 'Bulk status changes would be useful too.',
  },
  {
    requestTitle: 'Rewrite the app as a desktop program',
    author: 'admin@feedbackhub.test',
    body: 'We are focusing on making the web version faster instead.',
  },
  {
    requestTitle: 'Save filters as views',
    author: 'user@feedbackhub.test',
    body: 'Sharing a saved view with the team would be great.',
    isApproved: false,
  },
  {
    requestTitle: 'Notifications arrive twice',
    author: 'admin@feedbackhub.test',
    body: 'Fixed in the latest release. Please tell us if it happens again.',
  },
];
