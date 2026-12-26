import {
  Controller,
  Delete,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { VoteResultDto } from './dto/vote-result.dto';
import { VotesService } from './votes.service';

@ApiTags('Votes')
@Controller('requests/:requestId/vote')
export class VotesController {
  constructor(private readonly votes: VotesService) {}

  @Put()
  @ApiOperation({ summary: 'Vote for a request' })
  @ApiOkResponse({ type: VoteResultDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  vote(
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<VoteResultDto> {
    return this.votes.vote(requestId, user.id);
  }

  @Delete()
  @ApiOperation({ summary: 'Withdraw your vote' })
  @ApiOkResponse({ type: VoteResultDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND)
  withdraw(
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<VoteResultDto> {
    return this.votes.withdraw(requestId, user.id);
  }
}
