import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';
import { CreateCategoryDto } from './create-category.dto';

export class CreateStatusDto extends CreateCategoryDto {
  @ApiProperty({ example: '#2563eb' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @Matches(/^#[0-9a-f]{6}$/, { message: 'Enter a color such as #2563eb.' })
  color!: string;
}
