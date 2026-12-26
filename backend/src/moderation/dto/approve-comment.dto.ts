import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate } from 'class-validator';

export class ApproveCommentDto {
  @ApiProperty({
    description:
      'The updatedAt value of the comment you read. If its author changed it since, the approval is refused.',
  })
  @Type(() => Date)
  @IsDate({ message: 'Send the updatedAt value of the comment.' })
  updatedAt!: Date;
}
