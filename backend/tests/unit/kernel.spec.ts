import { ApplicationError } from '../../packages/shared/src/kernel/application-error';
import { failure, success } from '../../packages/shared/src/kernel/result';

describe('Result', () => {
  it('creates success and failure values', () => {
    expect(success(42)).toEqual({ ok: true, value: 42 });
    expect(failure('bad')).toEqual({ ok: false, error: 'bad' });
  });
});

describe('ApplicationError', () => {
  it('keeps code, category, retryability and cause', () => {
    const cause = new Error('db');
    const error = new ApplicationError({
      code: 'example_code',
      category: 'operational',
      message: 'Failed',
      retryable: true,
      cause,
    });
    expect(error.code).toBe('example_code');
    expect(error.category).toBe('operational');
    expect(error.retryable).toBe(true);
    expect(error.cause).toBe(cause);
    expect(error).toBeInstanceOf(Error);
  });

  it('defaults to not retryable', () => {
    const error = new ApplicationError({ code: 'x', category: 'business', message: 'm' });
    expect(error.retryable).toBe(false);
  });
});
