import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Stable codes that clients can rely on. Messages may change. */
export enum ApiErrorCode {
  BadRequest = 'BAD_REQUEST',
  ValidationFailed = 'VALIDATION_FAILED',
  Unauthenticated = 'UNAUTHENTICATED',
  Forbidden = 'FORBIDDEN',
  NotFound = 'NOT_FOUND',
  Conflict = 'CONFLICT',
  PayloadTooLarge = 'PAYLOAD_TOO_LARGE',
  TooManyRequests = 'TOO_MANY_REQUESTS',
  InternalError = 'INTERNAL_ERROR',
  ServiceUnavailable = 'SERVICE_UNAVAILABLE',
  BrowserRequired = 'BROWSER_REQUIRED',
  EmailNotVerified = 'EMAIL_NOT_VERIFIED',
  EmailAlreadyUsed = 'EMAIL_ALREADY_USED',
  RegistrationNotAllowed = 'REGISTRATION_NOT_ALLOWED',
  AlreadyInvited = 'ALREADY_INVITED',
  AlreadyRegistered = 'ALREADY_REGISTERED',
  SubmissionLimitReached = 'SUBMISSION_LIMIT_REACHED',
  CommentLimitReached = 'COMMENT_LIMIT_REACHED',
  VotingDisabled = 'VOTING_DISABLED',
  CommentChanged = 'COMMENT_CHANGED',
  NameAlreadyUsed = 'NAME_ALREADY_USED',
  InUse = 'IN_USE',
  LastActiveCategory = 'LAST_ACTIVE_CATEGORY',
  DefaultStatusRequired = 'DEFAULT_STATUS_REQUIRED',
  StatusRetired = 'STATUS_RETIRED',
  ListOutdated = 'LIST_OUTDATED',
}

export class FieldErrorDto {
  @ApiProperty({ example: 'title' })
  field!: string;

  @ApiProperty({ example: 'Enter a title.' })
  message!: string;
}

/** The body of every error response. */
export class ApiErrorDto {
  @ApiProperty({ example: 400 })
  status!: number;

  @ApiProperty({ enum: ApiErrorCode, enumName: 'ApiErrorCode' })
  code!: ApiErrorCode;

  @ApiProperty({ example: 'Some fields need your attention.' })
  message!: string;

  @ApiPropertyOptional({ type: [FieldErrorDto] })
  errors?: FieldErrorDto[];
}
