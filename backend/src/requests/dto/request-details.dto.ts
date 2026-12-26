import { ApiProperty } from '@nestjs/swagger';
import { RequestSummaryDto } from './request-summary.dto';

export class RequestDetailsDto extends RequestSummaryDto {
  @ApiProperty()
  description!: string;
}
