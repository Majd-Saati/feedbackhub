import { Body, Controller, Get, HttpStatus, Patch } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { CurrentUserDto } from './dto/current-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get the signed-in user' })
  @ApiOkResponse({ type: CurrentUserDto })
  getCurrentUser(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CurrentUserDto> {
    return this.users.getCurrentUser(user);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Change your name or avatar' })
  @ApiOkResponse({ type: CurrentUserDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  updateProfile(
    @Body() changes: UpdateProfileDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CurrentUserDto> {
    return this.users.updateProfile(user, changes);
  }
}
