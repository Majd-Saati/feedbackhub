import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { CreateStatusDto } from './create-status.dto';

class EditableStatusDto extends CreateStatusDto {
  @ApiProperty({ description: 'False retires it, true restores it.' })
  @IsBoolean({ message: 'Choose true or false.' })
  isActive!: boolean;
}

/** A field can be left out, but not set to null. */
export class UpdateStatusDto extends PartialType(EditableStatusDto, {
  skipNullProperties: false,
}) {}
