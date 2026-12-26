import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

describe('Votes', () => {
  let testApp: TestApp;
  let token: string;
  let path: string;

  beforeAll(async () => {
    testApp = await createTestApp('votes-e2e.test');
  });

  beforeEach(async () => {
    token = await testApp.tokens.issue(testApp.newClaims());
    const { id } = await testApp.addRequest(
      await testApp.addCategory('Bug'),
      await testApp.addStatus('New', true),
    );
    path = `/api/requests/${id}/vote`;
  });

  afterEach(() => testApp.reset());
  afterAll(() => testApp.app.close());

  const vote = (as = token) => testApp.send('put', path, as);
  const withdraw = (as = token) => testApp.send('delete', path, as);

  it('require sign-in', async () => {
    await request(testApp.server).put(path).expect(401);
    await request(testApp.server).delete(path).expect(401);
  });

  it('count once for each user, and can be withdrawn', async () => {
    const other = await testApp.tokens.issue(testApp.newClaims());
    await vote().expect(200, { voteCount: 1, hasVoted: true });
    await vote().expect(200, { voteCount: 1, hasVoted: true });
    await vote(other).expect(200, { voteCount: 2, hasVoted: true });

    await withdraw().expect(200, { voteCount: 1, hasVoted: false });
    await withdraw().expect(200, { voteCount: 1, hasVoted: false });
  });

  it('count once even when sent at the same time', async () => {
    const responses = await Promise.all([1, 2, 3, 4, 5].map(() => vote()));
    expect(responses.map(({ status }) => status)).toEqual(Array(5).fill(200));
    expect(await testApp.prisma.vote.count()).toBe(1);
  });

  it('are refused while voting is off, but can be withdrawn', async () => {
    const other = await testApp.tokens.issue(testApp.newClaims());
    await vote().expect(200);
    await testApp.prisma.appSetting.create({
      data: { key: 'features.voting', value: false },
    });

    const response = await vote(other).expect(403);
    expect(response.body).toMatchObject({ code: 'VOTING_DISABLED' });
    await withdraw().expect(200, { voteCount: 0, hasVoted: false });
  });

  it('return 404 for a missing request', async () => {
    const missing = `/api/requests/${randomUUID()}/vote`;
    await testApp.send('put', missing, token).expect(404);
    await testApp.send('delete', missing, token).expect(404);
  });
});
