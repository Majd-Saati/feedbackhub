import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/validation/trim.decorator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Documentation', maxLength: 50 })
  @Trim()
  @MaxLength(50, { message: 'Use 50 characters or fewer.' })
  @IsNotEmpty({ message: 'Enter a name.' })
  @IsString({ message: 'Enter a name.' })
  name!: string;
}
