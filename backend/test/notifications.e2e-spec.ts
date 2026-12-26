import { adminRole, createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

describe('Comment emails', () => {
  let testApp: TestApp;
  let ownerEmail: string;
  let owner: string;
  let commenter: string;
  let requestId: string;

  beforeAll(async () => {
    testApp = await createTestApp('notifications-e2e.test');
  });

  beforeEach(async () => {
    const claims = testApp.newClaims({ name: 'Owner' });
    ownerEmail = claims.email;
    owner = await testApp.tokens.issue(claims);
    commenter = await testApp.tokens.issue(
      testApp.newClaims({ name: 'Commenter' }),
    );
    const categoryId = await testApp.addCategory('Bug');
    await testApp.addStatus('New', true);
    const created = await testApp
      .send('post', '/api/requests', owner, {
        title: 'Export to CSV',
        description: 'Please',
        categoryId,
      })
      .expect(201);
    requestId = (created.body as { id: string }).id;
    testApp.mailer.send.mockClear();
  });

  afterEach(() => testApp.reset());
  afterAll(() => testApp.app.close());

  async function comment(as: string, body = 'Good idea') {
    const path = `/api/requests/${requestId}/comments`;
    const response = await testApp.send('post', path, as, { body }).expect(201);
    return response.body as { id: string; updatedAt: string };
  }

  const sent = () => testApp.mailer.send.mock.calls.map(([email]) => email);

  /** Emails are sent after the response, so tests have to wait for them. */
  async function waitForEmails(count: number) {
    for (let tries = 0; tries < 100 && sent().length < count; tries++) {
      await pause(20);
    }
    expect(sent()).toHaveLength(count);
  }

  const pause = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  /** A later email proves that the earlier comment sent none. */
  async function expectNoEmailBefore(lastBody: string) {
    await pause(200);
    await comment(commenter, lastBody);
    await waitForEmails(1);
    expect(sent()[0].text).toContain(lastBody);
  }

  const setPreferences = (changes: object) =>
    testApp
      .send('patch', '/api/users/me/preferences', owner, changes)
      .expect(200);

  it('tell the author of the request', async () => {
    await comment(commenter);
    await waitForEmails(1);
    const [email] = sent();
    expect(email.to).toBe(ownerEmail);
    expect(email.subject).toBe('New comment on "Export to CSV"');
    expect(email.text).toContain('Commenter commented');
    expect(email.text).toContain('Good idea');
    expect(email.text).toContain(`/requests/${requestId}`);
  });

  it('are not sent for your own comments', async () => {
    await comment(owner, 'My own');
    await expectNoEmailBefore('From someone else');
  });

  it('use the language of the receiver', async () => {
    await setPreferences({ language: 'ar' });
    await comment(commenter);
    await waitForEmails(1);
    expect(sent()[0].subject).toContain('تعليق جديد');
  });

  it('stop when the receiver switches them off', async () => {
    await setPreferences({ notifyOnComment: false });
    await comment(commenter, 'Unwanted');
    await pause(200);
    await setPreferences({ notifyOnComment: true });
    await expectNoEmailBefore('Wanted');
  });

  it('wait for approval, and are sent once', async () => {
    await testApp.prisma.appSetting.create({
      data: { key: 'comments.requireApproval', value: true },
    });
    const { id, updatedAt } = await comment(commenter, 'Waiting');
    await pause(200);
    expect(sent()).toHaveLength(0);

    const admin = await testApp.tokens.issue(testApp.newClaims(adminRole));
    const path = `/api/admin/comments/${id}/approval`;
    await testApp.send('put', path, admin, { updatedAt }).expect(204);
    await testApp.send('put', path, admin, { updatedAt }).expect(204);
    await waitForEmails(1);
    await pause(200);
    expect(sent()).toHaveLength(1);
  });

  it('never make a comment fail', async () => {
    testApp.mailer.send.mockRejectedValueOnce(new Error('refused'));
    await comment(commenter);
    await waitForEmails(1);
    await comment(commenter);
    await waitForEmails(2);
  });
});
