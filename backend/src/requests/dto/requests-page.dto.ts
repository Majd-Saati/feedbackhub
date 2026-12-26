import { ApiProperty } from '@nestjs/swagger';
import { PageDto } from '../../common/pagination/page.dto';
import { RequestSummaryDto } from './request-summary.dto';

export class RequestsPageDto extends PageDto {
  @ApiProperty({ type: [RequestSummaryDto] })
  items!: RequestSummaryDto[];
}
