import { ApiProperty } from '@nestjs/swagger';
import { CategoryDto } from './category.dto';

export class StatusDto extends CategoryDto {
  @ApiProperty({ example: '#2563eb' })
  color!: string;

  @ApiProperty({ description: 'Given to new requests.' })
  isDefault!: boolean;
}
