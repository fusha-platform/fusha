import type { SecondFactor } from '../../../../packages/modules/identity';
import { ErrorCodes } from '../../../../packages/shared/src/http/error-codes';
import { ProblemException } from '../../../../packages/shared/src/http/problem.exception';

/** Exactly one of `code` and `recoveryCode` (the contract's `oneOf`). */
export function secondFactorOf(body: { code?: string; recoveryCode?: string }): SecondFactor {
  if (body.code !== undefined && body.recoveryCode === undefined) return { code: body.code };
  if (body.recoveryCode !== undefined && body.code === undefined) {
    return { recoveryCode: body.recoveryCode };
  }
  throw new ProblemException(400, ErrorCodes.validationFailed, 'The request is invalid.', [
    { field: 'code', code: 'exactlyOneOfCodeOrRecoveryCode' },
  ]);
}
