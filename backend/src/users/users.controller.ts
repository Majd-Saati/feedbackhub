import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { CurrentUserDto } from './dto/current-user.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get the signed-in user' })
  @ApiOkResponse({ type: CurrentUserDto })
  async getCurrentUser(
    @CurrentUser() { id, email, isAdmin }: AuthenticatedUser,
  ): Promise<CurrentUserDto> {
    const { displayName, avatarUrl } = await this.users.getProfile(id);
    return { id, email, displayName, avatarUrl, isAdmin };
  }
}
