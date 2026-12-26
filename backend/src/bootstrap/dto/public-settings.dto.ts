import { ApiProperty } from '@nestjs/swagger';

export class FeatureFlagsDto {
  @ApiProperty({ description: 'When off, nobody can vote.' })
  voting!: boolean;
}

/** Only settings that every signed-in user may see. */
export class PublicSettingsDto {
  @ApiProperty()
  commentsRequireApproval!: boolean;

  @ApiProperty({ type: FeatureFlagsDto })
  features!: FeatureFlagsDto;
}
