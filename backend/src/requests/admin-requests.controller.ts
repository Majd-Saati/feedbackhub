import {
  Body,
  Controller,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminOnly } from '../auth/auth.decorators';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { TriageRequestDto } from './dto/triage-request.dto';
import { TriagedRequestDto } from './dto/triaged-request.dto';
import { TriageService } from './triage.service';

@AdminOnly()
@ApiTags('Admin: requests')
@Controller('admin/requests')
export class AdminRequestsController {
  constructor(private readonly triageService: TriageService) {}

  @Patch(':id')
  @ApiOperation({ summary: 'Change the status of a request, or pin it' })
  @ApiOkResponse({ type: TriagedRequestDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND)
  triage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changes: TriageRequestDto,
  ): Promise<TriagedRequestDto> {
    return this.triageService.triage(id, changes);
  }
}
