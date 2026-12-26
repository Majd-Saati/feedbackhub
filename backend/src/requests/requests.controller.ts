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
import { CreateRequestDto } from './dto/create-request.dto';
import { ListRequestsQueryDto } from './dto/list-requests-query.dto';
import { RequestDetailsDto } from './dto/request-details.dto';
import { RequestsPageDto } from './dto/requests-page.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { RequestReaderService } from './request-reader.service';
import { RequestsService } from './requests.service';

@ApiTags('Requests')
@Controller('requests')
export class RequestsController {
  constructor(
    private readonly reader: RequestReaderService,
    private readonly requests: RequestsService,
  ) {}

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

  @Post()
  @ApiOperation({ summary: 'Submit a request' })
  @ApiCreatedResponse({ type: RequestDetailsDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.TOO_MANY_REQUESTS)
  async create(
    @Body() input: CreateRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RequestDetailsDto> {
    const id = await this.requests.create(input, user.id);
    return this.reader.getDetails(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit your own request' })
  @ApiOkResponse({ type: RequestDetailsDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changes: UpdateRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RequestDetailsDto> {
    await this.requests.updateOwn(id, changes, user.id);
    return this.reader.getDetails(id, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete your own request for good' })
  @ApiNoContentResponse()
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.requests.removeOwn(id, user.id);
  }
}
