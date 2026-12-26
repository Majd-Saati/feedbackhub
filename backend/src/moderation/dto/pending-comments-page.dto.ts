import { ApiProperty } from '@nestjs/swagger';
import { PageDto } from '../../common/pagination/page.dto';
import { PendingCommentDto } from './pending-comment.dto';

export class PendingCommentsPageDto extends PageDto {
  @ApiProperty({ type: [PendingCommentDto] })
  items!: PendingCommentDto[];
}
