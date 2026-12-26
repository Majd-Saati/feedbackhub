import { ApiProperty } from '@nestjs/swagger';
import { AuthorDto } from '../../users/dto/author.dto';

export class RequestSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ format: 'uuid' })
  categoryId!: string;

  @ApiProperty({ format: 'uuid' })
  statusId!: string;

  @ApiProperty()
  isPinned!: boolean;

  @ApiProperty({ type: AuthorDto })
  author!: AuthorDto;

  @ApiProperty()
  voteCount!: number;

  @ApiProperty({ description: 'The signed-in user voted for it.' })
  hasVoted!: boolean;

  @ApiProperty({ description: 'Approved comments only.' })
  commentCount!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
