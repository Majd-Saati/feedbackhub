import type { PrismaService } from '../database/prisma.service';
import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  function createService(rows: { key: string; value: unknown }[]) {
    const findMany = jest.fn().mockResolvedValue(rows);
    const prisma = { appSetting: { findMany } } as unknown as PrismaService;
    return { service: new SettingsService(prisma), findMany };
  }

  it('uses the default until an admin changes the setting', async () => {
    const { service } = createService([]);
    await expect(service.get('registration.policy')).resolves.toBe('OPEN');
  });

  it('combines stored values and defaults with one query', async () => {
    const { service, findMany } = createService([
      { key: 'features.voting', value: false },
    ]);
    await expect(
      service.getMany(['features.voting', 'comments.requireApproval']),
    ).resolves.toEqual({
      'features.voting': false,
      'comments.requireApproval': false,
    });
    expect(findMany).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['registration.policy', 'invite only'],
    ['features.voting', 'false'],
    ['features.voting', null],
    ['preferences.theme', 'BLUE'],
    ['submissions.dailyLimit', 0],
    ['submissions.dailyLimit', 2.5],
    ['submissions.dailyLimit', '5'],
  ] as const)('rejects an invalid %s: %p', async (key, value) => {
    const { service } = createService([{ key, value }]);
    await expect(service.get(key)).rejects.toThrow('invalid');
  });
});
