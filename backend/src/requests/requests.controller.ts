import {
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { ListRequestsQueryDto } from './dto/list-requests-query.dto';
import { RequestDetailsDto } from './dto/request-details.dto';
import { RequestsPageDto } from './dto/requests-page.dto';
import { RequestReaderService } from './request-reader.service';

@ApiTags('Requests')
@Controller('requests')
export class RequestsController {
  constructor(private readonly reader: RequestReaderService) {}

  @Get()
  @ApiOperation({ summary: 'Search, filter and sort requests' })
  @ApiOkResponse({ type: RequestsPageDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  list(
    @Query() query: ListRequestsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RequestsPageDto> {
    return this.reader.list(query, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one request' })
  @ApiOkResponse({ type: RequestDetailsDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND)
  getDetails(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RequestDetailsDto> {
    return this.reader.getDetails(id, user.id);
  }
}
