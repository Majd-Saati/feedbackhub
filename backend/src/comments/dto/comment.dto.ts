import { ApiProperty } from '@nestjs/swagger';
import { AuthorDto } from '../../users/dto/author.dto';

export class CommentDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty({ type: AuthorDto })
  author!: AuthorDto;

  @ApiProperty({
    description: 'While false, only the author and admins see it.',
  })
  isApproved!: boolean;

  @ApiProperty()
  isEdited!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
