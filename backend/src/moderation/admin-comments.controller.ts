import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminOnly } from '../auth/auth.decorators';
import { CommentModerationService } from '../comments/comment-moderation.service';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { PageQueryDto } from '../common/pagination/page-query.dto';
import { ApproveCommentDto } from './dto/approve-comment.dto';
import { PendingCommentsPageDto } from './dto/pending-comments-page.dto';
import { PendingCommentsService } from './pending-comments.service';

@AdminOnly()
@ApiTags('Admin: comments')
@Controller('admin/comments')
export class AdminCommentsController {
  constructor(
    private readonly pendingComments: PendingCommentsService,
    private readonly moderation: CommentModerationService,
  ) {}

  @Get('pending')
  @ApiOperation({ summary: 'List comments waiting for approval' })
  @ApiOkResponse({ type: PendingCommentsPageDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  listPending(@Query() query: PageQueryDto): Promise<PendingCommentsPageDto> {
    return this.pendingComments.list(query);
  }

  @Put(':id/approval')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Approve the comment you read, for everyone' })
  @ApiNoContentResponse()
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.CONFLICT)
  approve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { updatedAt }: ApproveCommentDto,
  ): Promise<void> {
    return this.moderation.approve(id, updatedAt);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete any comment, pending or approved' })
  @ApiNoContentResponse()
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.moderation.remove(id);
  }
}
