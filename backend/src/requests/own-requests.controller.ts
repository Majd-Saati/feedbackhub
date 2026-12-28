import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { ListRequestsQueryDto } from './dto/list-requests-query.dto';
import { RequestsPageDto } from './dto/requests-page.dto';
import { RequestReaderService } from './request-reader.service';

@ApiTags('Requests')
@Controller('users/me/requests')
export class OwnRequestsController {
  constructor(private readonly reader: RequestReaderService) {}

  /** The author comes from the token only, so nobody can ask for the list of someone else. */
  @Get()
  @ApiOperation({ summary: 'Search, filter and sort your own requests' })
  @ApiOkResponse({ type: RequestsPageDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  list(
    @Query() query: ListRequestsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RequestsPageDto> {
    return this.reader.listOwn(query, user.id);
  }
}
