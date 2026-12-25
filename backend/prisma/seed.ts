import { config } from 'dotenv';
import { createPrismaClient } from '../src/database/create-prisma-client';
import { demoComments, demoRequests, demoUsers } from './demo-data';

config({ path: '../.env', quiet: true });

const prisma = createPrismaClient();
const DAY_MS = 24 * 60 * 60 * 1000;

const categories = ['Bug', 'Feature', 'Improvement', 'Question'];
const statuses = [
  { name: 'New', color: '#2563eb', isDefault: true },
  { name: 'Under Review', color: '#7c3aed' },
  { name: 'Planned', color: '#0e7490' },
  { name: 'In Progress', color: '#b45309' },
  { name: 'Done', color: '#15803d' },
  { name: 'Declined', color: '#b91c1c' },
];

/** Needed in every environment. Skipped once admins have their own taxonomy. */
async function seedTaxonomy() {
  if ((await prisma.category.count()) === 0) {
    await prisma.category.createMany({
      data: categories.map((name, sortOrder) => ({ name, sortOrder })),
    });
  }
  if ((await prisma.status.count()) === 0) {
    await prisma.status.createMany({
      data: statuses.map((status, sortOrder) => ({ ...status, sortOrder })),
    });
  }
}

/** Sample content for local use. Runs only while there are no requests. */
async function seedDemoContent() {
  if ((await prisma.feedbackRequest.count()) > 0) {
    console.log('Requests already exist, so demo content was skipped.');
    return;
  }

  const now = Date.now();
  await prisma.$transaction(async (tx) => {
    await tx.user.createMany({ data: demoUsers, skipDuplicates: true });

    const userIds = new Map(
      (await tx.user.findMany()).map((user) => [user.email, user.id]),
    );
    const categoryIds = new Map(
      (await tx.category.findMany()).map(({ name, id }) => [name, id]),
    );
    const statusIds = new Map(
      (await tx.status.findMany()).map(({ name, id }) => [name, id]),
    );

    for (const request of demoRequests) {
      const createdAt = new Date(now - request.daysAgo * DAY_MS);
      const voters = demoUsers
        .filter(({ email }) => email !== request.author)
        .slice(0, request.votes);

      await tx.feedbackRequest.create({
        data: {
          title: request.title,
          description: request.description,
          categoryId: find(categoryIds, request.category),
          statusId: find(statusIds, request.status),
          authorId: find(userIds, request.author),
          isPinned: request.isPinned ?? false,
          createdAt,
          updatedAt: createdAt,
          votes: {
            create: voters.map(({ email }) => ({
              userId: find(userIds, email),
            })),
          },
          comments: {
            create: demoComments
              .filter(({ requestTitle }) => requestTitle === request.title)
              .map(({ author, body, isApproved }, index) => {
                const commentedAt = new Date(
                  createdAt.getTime() + (index + 1) * 60 * 60 * 1000,
                );
                return {
                  authorId: find(userIds, author),
                  body,
                  isApproved: isApproved ?? true,
                  createdAt: commentedAt,
                  updatedAt: commentedAt,
                };
              }),
          },
        },
      });
    }
  });
  console.log(`Added ${demoRequests.length} demo requests.`);
}

function find(ids: Map<string | null, string>, key: string): string {
  const id = ids.get(key);
  if (!id) throw new Error(`Seed data refers to an unknown value: ${key}`);
  return id;
}

async function main() {
  await seedTaxonomy();
  if (process.env.NODE_ENV === 'production') return;
  await seedDemoContent();
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
