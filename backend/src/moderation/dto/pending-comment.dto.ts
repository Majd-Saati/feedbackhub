import { ApiProperty } from '@nestjs/swagger';
import { AuthorDto } from '../../users/dto/author.dto';

class CommentedRequestDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;
}

export class PendingCommentDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ description: 'Send it back to approve this version.' })
  updatedAt!: Date;

  @ApiProperty({ type: AuthorDto })
  author!: AuthorDto;

  @ApiProperty({ type: CommentedRequestDto })
  request!: CommentedRequestDto;
}
