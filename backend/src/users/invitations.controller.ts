import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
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
import { AdminOnly, CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { PageQueryDto } from '../common/pagination/page-query.dto';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { InvitationDto } from './dto/invitation.dto';
import { InvitationsPageDto } from './dto/invitations-page.dto';
import { InvitationsService } from './invitations.service';

@AdminOnly()
@ApiTags('Admin: invitations')
@Controller('admin/invitations')
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @Get()
  @ApiOperation({ summary: 'List invitations, newest first' })
  @ApiOkResponse({ type: InvitationsPageDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  list(@Query() query: PageQueryDto): Promise<InvitationsPageDto> {
    return this.invitations.list(query);
  }

  @Post()
  @ApiOperation({ summary: 'Allow an email to join under any policy' })
  @ApiCreatedResponse({ type: InvitationDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.CONFLICT)
  create(
    @Body() { email }: CreateInvitationDto,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<InvitationDto> {
    return this.invitations.create(email, admin.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Withdraw an invitation' })
  @ApiNoContentResponse()
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.invitations.remove(id);
  }
}
