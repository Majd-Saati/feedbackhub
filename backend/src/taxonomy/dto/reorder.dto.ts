import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator';

const MAX_ITEMS = 200;

export class ReorderDto {
  @ApiProperty({
    type: [String],
    format: 'uuid',
    description: 'Every ID, including retired ones, in the new order.',
  })
  @IsUUID(undefined, { each: true, message: 'Send a list of IDs.' })
  @ArrayMaxSize(MAX_ITEMS)
  @IsArray({ message: 'Send a list of IDs.' })
  ids!: string[];
}
