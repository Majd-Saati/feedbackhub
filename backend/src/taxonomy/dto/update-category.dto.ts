import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { CreateCategoryDto } from './create-category.dto';

class EditableCategoryDto extends CreateCategoryDto {
  @ApiProperty({ description: 'False retires it, true restores it.' })
  @IsBoolean({ message: 'Choose true or false.' })
  isActive!: boolean;
}

/** A field can be left out, but not set to null. */
export class UpdateCategoryDto extends PartialType(EditableCategoryDto, {
  skipNullProperties: false,
}) {}
