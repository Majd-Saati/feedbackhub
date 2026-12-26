import { ApiProperty } from '@nestjs/swagger';
import { RequestSort, Theme } from '../../generated/prisma/enums';
import { inheritablePreferences } from '../preference-rules';
import type {
  EffectivePreferences,
  InheritablePreference,
} from '../preference-rules';

export class EffectivePreferencesDto implements EffectivePreferences {
  @ApiProperty({ enum: Theme, enumName: 'Theme' })
  theme!: Theme;

  @ApiProperty({ example: 'en' })
  language!: string;

  @ApiProperty({ enum: RequestSort, enumName: 'RequestSort' })
  defaultSort!: RequestSort;

  @ApiProperty()
  notifyOnComment!: boolean;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  defaultCategoryId!: string | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  defaultStatusId!: string | null;

  @ApiProperty({
    enum: inheritablePreferences,
    isArray: true,
    description:
      'Preferences chosen by the user. The others follow the application default.',
  })
  customized!: InheritablePreference[];
}
