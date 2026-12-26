import { ApiProperty } from '@nestjs/swagger';

export class TriagedRequestDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  statusId!: string;

  @ApiProperty()
  isPinned!: boolean;

  @ApiProperty()
  updatedAt!: Date;
}
