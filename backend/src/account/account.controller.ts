import { Controller, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrorDto } from '../common/errors/api-error.dto';
import { AccountService } from './account.service';

@ApiTags('Users')
@Controller('users/me')
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete your account for good',
    description:
      'Removes the sign-in account, personal data, preferences and votes. Requests and comments stay, without a name.',
  })
  @ApiNoContentResponse()
  @ApiServiceUnavailableResponse({ type: ApiErrorDto })
  remove(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.account.remove(user);
  }
}
