import { ApiProperty } from '@nestjs/swagger';

/** Each list extends this with its own type of items. */
export abstract class PageDto {
  @ApiProperty({ description: 'Items on all pages.' })
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;
}
