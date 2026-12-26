import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminOnly } from '../auth/auth.decorators';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { StatusesService } from './statuses.service';
import { StatusDto } from './dto/status.dto';
import { CreateStatusDto } from './dto/create-status.dto';
import { ReorderDto } from './dto/reorder.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

@AdminOnly()
@ApiTags('Admin: statuses')
@Controller('admin/statuses')
export class StatusesController {
  constructor(private readonly statuses: StatusesService) {}

  @Post()
  @ApiOperation({ summary: 'Add a status at the end of the list' })
  @ApiCreatedResponse({ type: StatusDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.CONFLICT)
  create(@Body() input: CreateStatusDto): Promise<StatusDto> {
    return this.statuses.create(input);
  }

  @Put('order')
  @ApiOperation({ summary: 'Change the display order' })
  @ApiOkResponse({ type: [StatusDto] })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.CONFLICT)
  reorder(@Body() { ids }: ReorderDto): Promise<StatusDto[]> {
    return this.statuses.reorder(ids);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit, retire or restore a status' })
  @ApiOkResponse({ type: StatusDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.CONFLICT)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changes: UpdateStatusDto,
  ): Promise<StatusDto> {
    return this.statuses.update(id, changes);
  }

  @Put(':id/default')
  @ApiOperation({ summary: 'Use this status for new requests' })
  @ApiOkResponse({ type: StatusDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.CONFLICT)
  makeDefault(@Param('id', ParseUUIDPipe) id: string): Promise<StatusDto> {
    return this.statuses.makeDefault(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a status that no request uses' })
  @ApiNoContentResponse()
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.CONFLICT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.statuses.remove(id);
  }
}
