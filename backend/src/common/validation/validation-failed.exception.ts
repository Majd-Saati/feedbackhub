import { BadRequestException, ValidationError } from '@nestjs/common';
import { FieldErrorDto } from '../errors/api-error.dto';

export class ValidationFailedException extends BadRequestException {
  constructor(readonly fieldErrors: FieldErrorDto[]) {
    super('Some fields need your attention.');
  }

  static fromValidationErrors(errors: ValidationError[]) {
    return new ValidationFailedException(toFieldErrors(errors));
  }
}

/** Turns nested errors into flat paths, such as "filters.status". */
function toFieldErrors(
  errors: ValidationError[],
  parentPath = '',
): FieldErrorDto[] {
  return errors.flatMap(({ property, constraints = {}, children = [] }) => {
    const field = parentPath ? `${parentPath}.${property}` : property;
    const messages =
      'whitelistValidation' in constraints
        ? ['This field is not allowed.']
        : Object.values(constraints);
    return [
      ...messages.map((message) => ({ field, message })),
      ...toFieldErrors(children, field),
    ];
  });
}
