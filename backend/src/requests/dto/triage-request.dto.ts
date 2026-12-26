import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsUUID } from 'class-validator';

class TriageFieldsDto {
  @ApiProperty({ format: 'uuid', description: 'An active status.' })
  @IsUUID(undefined, { message: 'Choose a status.' })
  statusId!: string;

  @ApiProperty({ description: 'Pinned requests are listed first.' })
  @IsBoolean({ message: 'Choose true or false.' })
  isPinned!: boolean;
}

/** A field can be left out, but not set to null. */
export class TriageRequestDto extends PartialType(TriageFieldsDto, {
  skipNullProperties: false,
}) {}
