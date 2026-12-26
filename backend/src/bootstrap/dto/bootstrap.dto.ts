import { ApiProperty } from '@nestjs/swagger';
import { TaxonomyDto } from '../../taxonomy/dto/taxonomy.dto';
import { CurrentUserDto } from '../../users/dto/current-user.dto';
import { EffectivePreferencesDto } from '../../users/dto/effective-preferences.dto';
import { PublicSettingsDto } from './public-settings.dto';

export class BootstrapDto {
  @ApiProperty({ type: CurrentUserDto })
  user!: CurrentUserDto;

  @ApiProperty({ type: EffectivePreferencesDto })
  preferences!: EffectivePreferencesDto;

  @ApiProperty({ type: PublicSettingsDto })
  settings!: PublicSettingsDto;

  @ApiProperty({ type: TaxonomyDto })
  taxonomy!: TaxonomyDto;
}
