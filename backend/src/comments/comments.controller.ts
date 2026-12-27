import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { PageQueryDto } from '../common/pagination/page-query.dto';
import { CommentsService } from './comments.service';
import { CommentDto } from './dto/comment.dto';
import { CommentsPageDto } from './dto/comments-page.dto';
import { WriteCommentDto } from './dto/write-comment.dto';

@ApiTags('Comments')
@Controller()
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Get('requests/:requestId/comments')
  @ApiOperation({ summary: 'List the comments of a request, oldest first' })
  @ApiOkResponse({ type: CommentsPageDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  list(
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Query() query: PageQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CommentsPageDto> {
    return this.comments.list(requestId, query, user);
  }

  @Post('requests/:requestId/comments')
  @ApiOperation({ summary: 'Add a comment, which may need approval' })
  @ApiCreatedResponse({ type: CommentDto })
  @ApiErrors(
    HttpStatus.BAD_REQUEST,
    HttpStatus.NOT_FOUND,
    HttpStatus.TOO_MANY_REQUESTS,
  )
  create(
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() { body }: WriteCommentDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CommentDto> {
    return this.comments.create(requestId, body, user);
  }

  @Patch('comments/:id')
  @ApiOperation({ summary: 'Edit your own comment' })
  @ApiOkResponse({ type: CommentDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { body }: WriteCommentDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CommentDto> {
    return this.comments.updateOwn(id, body, user);
  }

  @Delete('comments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete your own comment' })
  @ApiNoContentResponse()
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.comments.removeOwn(id, user.id);
  }
}
