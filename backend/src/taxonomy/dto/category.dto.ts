import { ApiProperty } from '@nestjs/swagger';

export class CategoryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Feature' })
  name!: string;

  @ApiProperty({
    description: 'False once retired: usable in filters, not in new requests.',
  })
  isActive!: boolean;
}
