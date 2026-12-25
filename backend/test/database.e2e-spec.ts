import { config } from 'dotenv';
import { createPrismaClient } from '../src/database/create-prisma-client';
import type { Prisma, PrismaClient } from '../src/generated/prisma/client';

config({ path: '../.env', quiet: true });

class Rollback extends Error {}

describe('Database rules', () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = createPrismaClient();
  });

  afterAll(() => prisma.$disconnect());

  /** Runs against the real database, then always undoes the changes. */
  async function inRollback(
    work: (tx: Prisma.TransactionClient) => Promise<void>,
  ) {
    await prisma
      .$transaction(async (tx) => {
        await work(tx);
        throw new Rollback();
      })
      .catch((error: unknown) => {
        if (!(error instanceof Rollback)) throw error;
      });
  }

  async function createRequest(tx: Prisma.TransactionClient) {
    const suffix = Math.random().toString(36).slice(2);
    const user = await tx.user.create({
      data: {
        keycloakId: `test-${suffix}`,
        email: `test-${suffix}@feedbackhub.test`,
        displayName: 'Test User',
      },
    });
    const category = await tx.category.create({
      data: { name: `Category ${suffix}` },
    });
    const status = await tx.status.create({
      data: { name: `Status ${suffix}`, color: '#123456' },
    });
    const request = await tx.feedbackRequest.create({
      data: {
        title: 'Test request',
        description: 'Test description',
        authorId: user.id,
        categoryId: category.id,
        statusId: status.id,
      },
    });
    return { user, category, status, request };
  }

  it('rejects a second vote from the same user', async () => {
    await expect(
      inRollback(async (tx) => {
        const { user, request } = await createRequest(tx);
        const data = { userId: user.id, requestId: request.id };
        await tx.vote.create({ data });
        await tx.vote.create({ data });
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('deletes votes and comments together with their request', async () => {
    await inRollback(async (tx) => {
      const { user, request } = await createRequest(tx);
      const where = { requestId: request.id };
      await tx.vote.create({ data: { ...where, userId: user.id } });
      await tx.comment.create({
        data: { ...where, authorId: user.id, body: 'Hi', isApproved: true },
      });

      await tx.feedbackRequest.delete({ where: { id: request.id } });

      expect(await tx.vote.count({ where })).toBe(0);
      expect(await tx.comment.count({ where })).toBe(0);
    });
  });

  it('refuses to delete a category that is in use', async () => {
    await expect(
      inRollback(async (tx) => {
        const { category } = await createRequest(tx);
        await tx.category.delete({ where: { id: category.id } });
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
  });

  it('refuses to delete a user who still has requests', async () => {
    await expect(
      inRollback(async (tx) => {
        const { user } = await createRequest(tx);
        await tx.user.delete({ where: { id: user.id } });
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
  });

  it('keeps the content of a deleted account without personal data', async () => {
    await inRollback(async (tx) => {
      const { user, request } = await createRequest(tx);
      await tx.user.update({
        where: { id: user.id },
        data: {
          keycloakId: null,
          email: null,
          displayName: 'Deleted user',
          deletedAt: new Date(),
        },
      });
      const kept = await tx.feedbackRequest.findUniqueOrThrow({
        where: { id: request.id },
        include: { author: true },
      });
      expect(kept.author.displayName).toBe('Deleted user');
    });
  });

  it('rejects a deleted account that still has an email', async () => {
    await expect(
      inRollback(async (tx) => {
        const { user } = await createRequest(tx);
        await tx.user.update({
          where: { id: user.id },
          data: { deletedAt: new Date() },
        });
      }),
    ).rejects.toThrow('users_identity_check');
  });

  it('treats category names as case-insensitive', async () => {
    await expect(
      inRollback(async (tx) => {
        await tx.category.create({ data: { name: 'Same Name' } });
        await tx.category.create({ data: { name: 'same name' } });
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('allows only one default status', async () => {
    await expect(
      inRollback(async (tx) => {
        await tx.status.updateMany({ data: { isDefault: false } });
        const data = { color: '#123456', isDefault: true };
        await tx.status.create({ data: { ...data, name: 'Default A' } });
        await tx.status.create({ data: { ...data, name: 'Default B' } });
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('rejects blank text', async () => {
    await expect(
      inRollback(async (tx) => {
        const { request } = await createRequest(tx);
        await tx.feedbackRequest.update({
          where: { id: request.id },
          data: { title: '   ' },
        });
      }),
    ).rejects.toThrow('feedback_requests_title_check');
  });
});
