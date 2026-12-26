import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { RequestSort, Theme } from '../../generated/prisma/enums';
import { Language } from '../../settings/setting-definitions';

/** Null means "follow the application default" or "no filter". */
export class UpdatePreferencesDto {
  @ApiPropertyOptional({ enum: Theme, enumName: 'Theme', nullable: true })
  @IsEnum(Theme, { message: 'Choose a theme.' })
  @IsOptional()
  theme?: Theme | null;

  @ApiPropertyOptional({ enum: Language, enumName: 'Language', nullable: true })
  @IsEnum(Language, { message: 'Choose a language.' })
  @IsOptional()
  language?: Language | null;

  @ApiPropertyOptional({
    enum: RequestSort,
    enumName: 'RequestSort',
    nullable: true,
  })
  @IsEnum(RequestSort, { message: 'Choose a sort order.' })
  @IsOptional()
  defaultSort?: RequestSort | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsUUID(undefined, { message: 'Choose a category.' })
  @IsOptional()
  defaultCategoryId?: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsUUID(undefined, { message: 'Choose a status.' })
  @IsOptional()
  defaultStatusId?: string | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  @IsBoolean({ message: 'Choose true or false.' })
  @IsOptional()
  notifyOnComment?: boolean | null;
}
