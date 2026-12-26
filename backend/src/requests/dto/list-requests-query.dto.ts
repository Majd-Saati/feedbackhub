import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PageQueryDto } from '../../common/pagination/page-query.dto';
import { Trim } from '../../common/validation/trim.decorator';
import { RequestSort } from '../../generated/prisma/enums';

const MAX_FILTER_VALUES = 50;

/** "?statusId=a" and "?statusId=a&statusId=b" both become a list. */
const ToList = () =>
  Transform(({ value }: { value: unknown }) =>
    value === undefined || Array.isArray(value) ? value : [value],
  );

export class ListRequestsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    maxLength: 100,
    description: 'Text to find in the title or description.',
  })
  @Trim()
  @MaxLength(100, { message: 'Use 100 characters or fewer.' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @ToList()
  @ArrayMaxSize(MAX_FILTER_VALUES)
  @IsUUID(undefined, { each: true, message: 'Choose valid categories.' })
  @IsOptional()
  categoryId?: string[];

  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @ToList()
  @ArrayMaxSize(MAX_FILTER_VALUES)
  @IsUUID(undefined, { each: true, message: 'Choose valid statuses.' })
  @IsOptional()
  statusId?: string[];

  @ApiPropertyOptional({
    enum: RequestSort,
    enumName: 'RequestSort',
    default: RequestSort.NEWEST,
    description: 'Pinned requests always come first.',
  })
  @IsEnum(RequestSort, { message: 'Choose a sort order.' })
  sort: RequestSort = RequestSort.NEWEST;
}
