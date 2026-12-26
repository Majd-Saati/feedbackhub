import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/validation/trim.decorator';

/** Used to add a comment and to edit it. */
export class WriteCommentDto {
  @ApiProperty({ example: 'This would help our team too.', maxLength: 2000 })
  @Trim()
  @MaxLength(2000, { message: 'Use 2000 characters or fewer.' })
  @IsNotEmpty({ message: 'Write a comment.' })
  @IsString({ message: 'Write a comment.' })
  body!: string;
}
