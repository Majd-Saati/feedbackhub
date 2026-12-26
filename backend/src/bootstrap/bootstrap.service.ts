import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { SettingsService } from '../settings/settings.service';
import { TaxonomyService } from '../taxonomy/taxonomy.service';
import { PreferencesService } from '../users/preferences.service';
import { UsersService } from '../users/users.service';
import { BootstrapDto } from './dto/bootstrap.dto';
import { PublicSettingsDto } from './dto/public-settings.dto';

@Injectable()
export class BootstrapService {
  constructor(
    private readonly users: UsersService,
    private readonly preferences: PreferencesService,
    private readonly settings: SettingsService,
    private readonly taxonomy: TaxonomyService,
  ) {}

  async load(currentUser: AuthenticatedUser): Promise<BootstrapDto> {
    const [user, preferences, settings, taxonomy] = await Promise.all([
      this.users.getCurrentUser(currentUser),
      this.preferences.getEffective(currentUser.id),
      this.getPublicSettings(),
      this.taxonomy.getAll(),
    ]);
    return { user, preferences, settings, taxonomy };
  }

  private async getPublicSettings(): Promise<PublicSettingsDto> {
    const settings = await this.settings.getMany([
      'comments.requireApproval',
      'features.voting',
    ]);
    return {
      commentsRequireApproval: settings['comments.requireApproval'],
      features: { voting: settings['features.voting'] },
    };
  }
}
