import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminOnly, CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { TriageRequestDto } from './dto/triage-request.dto';
import { TriagedRequestDto } from './dto/triaged-request.dto';
import { RequestsService } from './requests.service';
import { TriageService } from './triage.service';

@AdminOnly()
@ApiTags('Admin: requests')
@Controller('admin/requests')
export class AdminRequestsController {
  constructor(
    private readonly triageService: TriageService,
    private readonly requests: RequestsService,
  ) {}

  @Patch(':id')
  @ApiOperation({ summary: 'Change the status of a request, or pin it' })
  @ApiOkResponse({ type: TriagedRequestDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND)
  triage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changes: TriageRequestDto,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<TriagedRequestDto> {
    return this.triageService.triage(id, changes, admin.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a request with its votes and comments' })
  @ApiNoContentResponse()
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.requests.remove(id);
  }
}
