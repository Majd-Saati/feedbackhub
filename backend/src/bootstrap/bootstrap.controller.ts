import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { BootstrapService } from './bootstrap.service';
import { BootstrapDto } from './dto/bootstrap.dto';

@ApiTags('Bootstrap')
@Controller('bootstrap')
export class BootstrapController {
  constructor(private readonly bootstrap: BootstrapService) {}

  @Get()
  @ApiOperation({ summary: 'Get everything the web app needs to start' })
  @ApiOkResponse({ type: BootstrapDto })
  load(@CurrentUser() user: AuthenticatedUser): Promise<BootstrapDto> {
    return this.bootstrap.load(user);
  }
}
