import type { PrismaService } from '../database/prisma.service';
import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  function createService(stored: { value: unknown } | null) {
    const findUnique = jest.fn().mockResolvedValue(stored);
    return new SettingsService({
      appSetting: { findUnique },
    } as unknown as PrismaService);
  }

  it('uses the default until an admin changes the setting', async () => {
    const service = createService(null);
    await expect(service.get('registration.policy')).resolves.toBe('OPEN');
  });

  it('uses the stored value', async () => {
    const service = createService({ value: 'INVITE_ONLY' });
    await expect(service.get('registration.policy')).resolves.toBe(
      'INVITE_ONLY',
    );
  });

  it('fails instead of opening registration when the value is invalid', async () => {
    const service = createService({ value: 'invite only' });
    await expect(service.get('registration.policy')).rejects.toThrow('invalid');
  });
});
