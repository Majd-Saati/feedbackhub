import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { Trim } from '../../common/validation/trim.decorator';

const MAX_URL_LENGTH = 2048;
const INVALID_URL = {
  message: 'Enter an image address that starts with https.',
};

class DisplayNameDto {
  @ApiPropertyOptional({ example: 'Demo User', maxLength: 100 })
  @Trim()
  @MaxLength(100, { message: 'Use 100 characters or fewer.' })
  @IsNotEmpty({ message: 'Enter a name.' })
  @IsString({ message: 'Enter a name.' })
  displayName!: string;
}

export class UpdateProfileDto extends PartialType(DisplayNameDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Null removes it, and the app shows initials instead.',
  })
  @Trim()
  @MaxLength(MAX_URL_LENGTH, INVALID_URL)
  @IsUrl({ protocols: ['https'], require_protocol: true }, INVALID_URL)
  @IsOptional()
  avatarUrl?: string | null;
}
