import { Body, Controller, Get, HttpStatus, Patch } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminOnly, CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { AdminSettingsService } from './admin-settings.service';
import { SettingsDto } from './dto/settings.dto';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@AdminOnly()
@ApiTags('Admin: settings')
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly settings: AdminSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all application settings' })
  @ApiOkResponse({ type: SettingsDto })
  getAll(): Promise<SettingsDto> {
    return this.settings.getAll();
  }

  @Patch()
  @ApiOperation({ summary: 'Change some settings and keep the others' })
  @ApiOkResponse({ type: SettingsDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  update(
    @Body() changes: UpdateSettingsDto,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<SettingsDto> {
    return this.settings.update(changes, admin.id);
  }
}
