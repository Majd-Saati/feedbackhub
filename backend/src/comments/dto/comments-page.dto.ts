import { ApiProperty } from '@nestjs/swagger';
import { PageDto } from '../../common/pagination/page.dto';
import { CommentDto } from './comment.dto';

export class CommentsPageDto extends PageDto {
  @ApiProperty({ type: [CommentDto] })
  items!: CommentDto[];
}
