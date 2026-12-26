import { Body, Controller, Get, HttpStatus, Patch } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { EffectivePreferencesDto } from './dto/effective-preferences.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { PreferencesService } from './preferences.service';

@ApiTags('Users')
@Controller('users/me/preferences')
export class PreferencesController {
  constructor(private readonly preferences: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'Get your preferences, with defaults applied' })
  @ApiOkResponse({ type: EffectivePreferencesDto })
  get(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EffectivePreferencesDto> {
    return this.preferences.getEffective(user.id);
  }

  @Patch()
  @ApiOperation({ summary: 'Change your preferences, or reset them with null' })
  @ApiOkResponse({ type: EffectivePreferencesDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  update(
    @Body() changes: UpdatePreferencesDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EffectivePreferencesDto> {
    return this.preferences.update(user.id, changes);
  }
}
