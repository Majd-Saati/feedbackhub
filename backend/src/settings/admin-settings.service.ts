import { Injectable } from '@nestjs/common';
import { ValidationFailedException } from '../common/validation/validation-failed.exception';
import { PrismaService } from '../database/prisma.service';
import { SettingsDto } from './dto/settings.dto';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { RegistrationPolicy, settingKeys } from './setting-definitions';
import { SettingsService } from './settings.service';

/** Any fixed number works, as long as nothing else locks with it. */
const SETTINGS_LOCK = 7001;

@Injectable()
export class AdminSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  getAll(): Promise<SettingsDto> {
    return this.settings.getMany(settingKeys);
  }

  update(changes: UpdateSettingsDto, adminId: string): Promise<SettingsDto> {
    return this.prisma.$transaction(async (tx) => {
      // Settings depend on each other, so admins take turns changing them.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${SETTINGS_LOCK})`;
      await tx.$executeRaw`
        INSERT INTO app_settings (key, value, updated_by_id, updated_at)
        SELECT key, value, ${adminId}::uuid, now()
        FROM jsonb_each(${JSON.stringify(changes)}::jsonb)
        ON CONFLICT (key) DO UPDATE
        SET value = excluded.value,
            updated_by_id = excluded.updated_by_id,
            updated_at = excluded.updated_at`;

      const updated = await this.settings.getMany(settingKeys, tx);
      assertSomeoneCanRegister(updated);
      return updated;
    });
  }
}

/** Throwing here also undoes the changes. */
function assertSomeoneCanRegister(settings: SettingsDto) {
  const isRestricted =
    settings['registration.policy'] === RegistrationPolicy.RestrictedDomains;
  if (isRestricted && settings['registration.allowedDomains'].length === 0) {
    throw new ValidationFailedException([
      {
        field: 'registration.allowedDomains',
        message: 'Add at least one domain, or choose another policy.',
      },
    ]);
  }
}
