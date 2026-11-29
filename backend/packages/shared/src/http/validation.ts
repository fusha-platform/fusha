import type { ValidationError } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { ErrorCodes } from './error-codes';
import type { ProblemFieldError } from './problem-details';
import { ProblemException } from './problem.exception';

function flatten(errors: ValidationError[], parent = ''): ValidationError[] {
  return errors.flatMap((error) => {
    const path = parent ? `${parent}.${error.property}` : error.property;
    const self = error.constraints ? [{ ...error, property: path }] : [];
    return [...self, ...flatten(error.children ?? [], path)];
  });
}

/** Maps class-validator output to problem field errors. Unknown properties get `unknown_field`. */
export function toProblem(errors: ValidationError[]): ProblemException {
  const flat = flatten(errors);
  const fieldErrors: ProblemFieldError[] = flat.flatMap((error) =>
    Object.keys(error.constraints ?? {}).map((constraint) => ({
      field: error.property,
      code: constraint === 'whitelistValidation' ? ErrorCodes.unknownField : constraint,
    })),
  );
  const onlyUnknown =
    fieldErrors.length > 0 && fieldErrors.every((e) => e.code === ErrorCodes.unknownField);
  return new ProblemException(
    400,
    onlyUnknown ? ErrorCodes.unknownField : ErrorCodes.validationFailed,
    onlyUnknown
      ? 'The request contains fields that are not part of the contract.'
      : 'The request is invalid.',
    fieldErrors,
  );
}

/** Server-side validation: strict, unknown fields rejected (API-R05 recommendation). */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    validationError: { target: false, value: false },
    exceptionFactory: toProblem,
  });
}
