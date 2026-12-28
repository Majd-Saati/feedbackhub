import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsFQDN,
  IsInt,
  Max,
  Min,
} from 'class-validator';
import { RequestSort, Theme } from '../../generated/prisma/enums';
import {
  Language,
  MAX_DAILY_SUBMISSIONS,
  RegistrationPolicy,
} from '../setting-definitions';
import type { SettingKey, SettingValues } from '../setting-definitions';

const MAX_DOMAINS = 100;
const ON_OR_OFF = { message: 'Choose true or false.' };
const LIMIT = {
  message: `Enter a whole number from 1 to ${MAX_DAILY_SUBMISSIONS}.`,
};

/** Every application setting. The names match the stored keys. */
export class SettingsDto implements SettingValues<SettingKey> {
  @ApiProperty({ enum: RegistrationPolicy, enumName: 'RegistrationPolicy' })
  @IsEnum(RegistrationPolicy, { message: 'Choose a registration policy.' })
  'registration.policy'!: RegistrationPolicy;

  @ApiProperty({ type: [String], example: ['company.com'] })
  @Transform(({ value }: { value: unknown }) => normalizeDomains(value))
  @IsFQDN(undefined, {
    each: true,
    message: 'Enter domains such as company.com.',
  })
  @ArrayUnique({ message: 'Enter each domain once.' })
  @ArrayMaxSize(MAX_DOMAINS, { message: `Enter up to ${MAX_DOMAINS} domains.` })
  @IsArray({ message: 'Enter a list of domains.' })
  'registration.allowedDomains'!: string[];

  @ApiProperty()
  @IsBoolean(ON_OR_OFF)
  'comments.requireApproval'!: boolean;

  @ApiProperty({
    minimum: 1,
    maximum: MAX_DAILY_SUBMISSIONS,
    description: 'Requests one user can submit within 24 hours.',
  })
  @Max(MAX_DAILY_SUBMISSIONS, LIMIT)
  @Min(1, LIMIT)
  @IsInt(LIMIT)
  'submissions.dailyLimit'!: number;

  @ApiProperty()
  @IsBoolean(ON_OR_OFF)
  'features.voting'!: boolean;

  @ApiProperty({ enum: Theme, enumName: 'Theme' })
  @IsEnum(Theme, { message: 'Choose a theme.' })
  'preferences.theme'!: Theme;

  @ApiProperty({ enum: Language, enumName: 'Language' })
  @IsEnum(Language, { message: 'Choose a language.' })
  'preferences.language'!: Language;

  @ApiProperty({ enum: RequestSort, enumName: 'RequestSort' })
  @IsEnum(RequestSort, { message: 'Choose a sort order.' })
  'preferences.defaultSort'!: RequestSort;

  @ApiProperty()
  @IsBoolean(ON_OR_OFF)
  'preferences.notifyOnComment'!: boolean;

  @ApiProperty()
  @IsBoolean(ON_OR_OFF)
  'preferences.notifyOnVote'!: boolean;

  @ApiProperty()
  @IsBoolean(ON_OR_OFF)
  'preferences.notifyOnStatusChange'!: boolean;

  @ApiProperty()
  @IsBoolean(ON_OR_OFF)
  'preferences.notifyOnAccountDeletion'!: boolean;
}

/** Accepts "@Company.com " as company.com, which is how emails are compared. */
function normalizeDomains(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value.map((item: unknown) =>
    typeof item === 'string'
      ? item.trim().toLowerCase().replace(/^@/, '')
      : item,
  );
}
