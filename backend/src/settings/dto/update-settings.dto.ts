import { PartialType } from '@nestjs/swagger';
import { SettingsDto } from './settings.dto';

/** A setting can be left out, but not set to null. */
export class UpdateSettingsDto extends PartialType(SettingsDto, {
  skipNullProperties: false,
}) {}
