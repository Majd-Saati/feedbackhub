import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';
import { Trim } from '../../common/validation/trim.decorator';

export class CreateRequestDto {
  @ApiProperty({ example: 'Export reports to CSV', maxLength: 150 })
  @Trim()
  @MaxLength(150, { message: 'Use 150 characters or fewer.' })
  @IsNotEmpty({ message: 'Enter a title.' })
  @IsString({ message: 'Enter a title.' })
  title!: string;

  @ApiProperty({
    example: 'We copy the numbers by hand every week.',
    maxLength: 5000,
  })
  @Trim()
  @MaxLength(5000, { message: 'Use 5000 characters or fewer.' })
  @IsNotEmpty({ message: 'Describe your request.' })
  @IsString({ message: 'Describe your request.' })
  description!: string;

  @ApiProperty({ format: 'uuid', description: 'An active category.' })
  @IsUUID(undefined, { message: 'Choose a category.' })
  categoryId!: string;
}
