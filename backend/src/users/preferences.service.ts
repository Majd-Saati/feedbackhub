import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { resolvePreferences } from './preference-rules';
import type { EffectivePreferences } from './preference-rules';

@Injectable()
export class PreferencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  async getEffective(userId: string): Promise<EffectivePreferences> {
    const [stored, defaults] = await Promise.all([
      this.prisma.userPreferences.findUnique({
        where: { userId },
        select: {
          theme: true,
          language: true,
          defaultSort: true,
          defaultCategoryId: true,
          defaultStatusId: true,
          notifyOnComment: true,
        },
      }),
      this.settings.getMany([
        'preferences.theme',
        'preferences.language',
        'preferences.defaultSort',
        'preferences.notifyOnComment',
      ]),
    ]);
    return resolvePreferences(stored, {
      theme: defaults['preferences.theme'],
      language: defaults['preferences.language'],
      defaultSort: defaults['preferences.defaultSort'],
      notifyOnComment: defaults['preferences.notifyOnComment'],
    });
  }
}
