import { ApiProperty } from '@nestjs/swagger';
import { PageDto } from '../../common/pagination/page.dto';
import { InvitationDto } from './invitation.dto';

export class InvitationsPageDto extends PageDto {
  @ApiProperty({ type: [InvitationDto] })
  items!: InvitationDto[];
}
