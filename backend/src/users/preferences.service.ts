import { Injectable } from '@nestjs/common';
import { ValidationFailedException } from '../common/validation/validation-failed.exception';
import { PrismaService } from '../database/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { TaxonomyService } from '../taxonomy/taxonomy.service';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { resolvePreferences } from './preference-rules';
import type { EffectivePreferences } from './preference-rules';

@Injectable()
export class PreferencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly taxonomy: TaxonomyService,
  ) {}

  async update(
    userId: string,
    changes: UpdatePreferencesDto,
  ): Promise<EffectivePreferences> {
    await this.assertFiltersExist(changes);
    await this.prisma.userPreferences.upsert({
      where: { userId },
      create: { userId, ...changes },
      update: changes,
      select: { userId: true },
    });
    return this.getEffective(userId);
  }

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
          notifyOnVote: true,
          notifyOnStatusChange: true,
          notifyOnAccountDeletion: true,
          mainColor: true,
          secondaryColor: true,
        },
      }),
      this.settings.getMany([
        'preferences.theme',
        'preferences.language',
        'preferences.defaultSort',
        'preferences.notifyOnComment',
        'preferences.notifyOnVote',
        'preferences.notifyOnStatusChange',
        'preferences.notifyOnAccountDeletion',
      ]),
    ]);
    return resolvePreferences(stored, {
      theme: defaults['preferences.theme'],
      language: defaults['preferences.language'],
      defaultSort: defaults['preferences.defaultSort'],
      notifyOnComment: defaults['preferences.notifyOnComment'],
      notifyOnVote: defaults['preferences.notifyOnVote'],
      notifyOnStatusChange: defaults['preferences.notifyOnStatusChange'],
      notifyOnAccountDeletion: defaults['preferences.notifyOnAccountDeletion'],
    });
  }

  /** Retired values are fine here, because filters may still use them. */
  private async assertFiltersExist(changes: UpdatePreferencesDto) {
    const { defaultCategoryId, defaultStatusId } = changes;
    if (!defaultCategoryId && !defaultStatusId) return;

    const { categories, statuses } = await this.taxonomy.getAll();
    const isMissing = (items: { id: string }[], id?: string | null) =>
      Boolean(id) && !items.some((item) => item.id === id);

    const errors = [
      ...(isMissing(categories, defaultCategoryId)
        ? [{ field: 'defaultCategoryId', message: 'Choose a category.' }]
        : []),
      ...(isMissing(statuses, defaultStatusId)
        ? [{ field: 'defaultStatusId', message: 'Choose a status.' }]
        : []),
    ];
    if (errors.length > 0) throw new ValidationFailedException(errors);
  }
}
