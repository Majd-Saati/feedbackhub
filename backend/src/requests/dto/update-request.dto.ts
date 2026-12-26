import { PartialType } from '@nestjs/swagger';
import { CreateRequestDto } from './create-request.dto';

/** A field can be left out, but not set to null. */
export class UpdateRequestDto extends PartialType(CreateRequestDto, {
  skipNullProperties: false,
}) {}
