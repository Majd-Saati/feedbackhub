import { ApiProperty } from '@nestjs/swagger';
import { CategoryDto } from './category.dto';
import { StatusDto } from './status.dto';

export class TaxonomyDto {
  @ApiProperty({ type: [CategoryDto] })
  categories!: CategoryDto[];

  @ApiProperty({ type: [StatusDto] })
  statuses!: StatusDto[];
}
