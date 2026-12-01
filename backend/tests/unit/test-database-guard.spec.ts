import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { testDatabaseUrl } from '../integration/test-database';

/**
 * The guard that keeps integration tests (migrate + TRUNCATE) off the development database. Both
 * URLs resolve as in the backend: the environment first, else backend/.env.
 */
describe('testDatabaseUrl', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fusha-guard-'));
  let files = 0;
  const envFile = (...lines: string[]): string => {
    const file = join(dir, `${files++}.env`);
    writeFileSync(file, lines.map((line) => `${line}\n`).join(''));
    return file;
  };
  const DEV = 'postgresql://u:p@localhost:5432/fusha?schema=public';
  const TEST = 'postgresql://u:p@localhost:5433/fusha_test?schema=public';
  const CI = 'postgresql://u:p@localhost:5432/ci_test';
  const noFile = join(dir, 'missing.env');

  it('refuses to run without TEST_DATABASE_URL (DATABASE_URL alone is never enough)', () => {
    expect(() => testDatabaseUrl({ DATABASE_URL: TEST }, envFile(`DATABASE_URL=${DEV}`))).toThrow(
      /TEST_DATABASE_URL is not set/,
    );
  });

  it.each([
    ['not a URL', 'fusha_test'],
    ['another scheme', 'mysql://u:p@localhost:3306/fusha_test'],
    ['no database name', 'postgresql://u:p@localhost:5433/'],
  ])('refuses a TEST_DATABASE_URL that is %s', (_, url) => {
    expect(() => testDatabaseUrl({ TEST_DATABASE_URL: url }, noFile)).toThrow(
      /not a postgresql:\/\/ URL with a database name/,
    );
  });

  it('refuses a database whose name does not end in _test, such as the development one', () => {
    expect(() =>
      testDatabaseUrl({ TEST_DATABASE_URL: DEV }, envFile(`DATABASE_URL=${DEV}`)),
    ).toThrow(/does not end in "_test"/);
  });

  it('refuses the effective DATABASE_URL when the environment overrides .env', () => {
    const file = envFile(`DATABASE_URL=${DEV}`, `TEST_DATABASE_URL=${TEST}`);
    expect(() => testDatabaseUrl({ DATABASE_URL: CI, TEST_DATABASE_URL: CI }, file)).toThrow(
      /database "ci_test" is the development DATABASE_URL/,
    );
    // Same database on another host or with other parameters is still the same name: refused.
    expect(() =>
      testDatabaseUrl(
        { DATABASE_URL: CI, TEST_DATABASE_URL: 'postgres://x@other:6000/ci_test' },
        file,
      ),
    ).toThrow(/is the development DATABASE_URL/);
  });

  it('refuses the DATABASE_URL of .env even when the environment points DATABASE_URL elsewhere', () => {
    const file = envFile('DATABASE_URL=postgresql://u:p@localhost:5432/app_test');
    expect(() =>
      testDatabaseUrl(
        { DATABASE_URL: DEV, TEST_DATABASE_URL: 'postgresql://u:p@other-host:6000/app_test' },
        file,
      ),
    ).toThrow(/database "app_test" is the development DATABASE_URL/);
  });

  it('fails closed when a DATABASE_URL cannot be parsed, so it cannot be compared', () => {
    expect(() =>
      testDatabaseUrl({ DATABASE_URL: 'not a url', TEST_DATABASE_URL: TEST }, noFile),
    ).toThrow(/DATABASE_URL cannot be parsed/);
    expect(() =>
      testDatabaseUrl({ TEST_DATABASE_URL: TEST }, envFile('DATABASE_URL=not a url')),
    ).toThrow(/DATABASE_URL cannot be parsed/);
  });

  it('takes TEST_DATABASE_URL from the environment over a conflicting .env value, never falling back', () => {
    const conflicting = envFile(`DATABASE_URL=${DEV}`, `TEST_DATABASE_URL=${DEV}`);
    expect(testDatabaseUrl({ TEST_DATABASE_URL: CI }, conflicting)).toBe(CI);
    const valid = envFile(`DATABASE_URL=${DEV}`, `TEST_DATABASE_URL=${TEST}`);
    expect(() => testDatabaseUrl({ TEST_DATABASE_URL: DEV }, valid)).toThrow(
      /does not end in "_test"/,
    );
  });

  it('accepts a dedicated _test database from .env when the environment has none', () => {
    expect(testDatabaseUrl({}, envFile(`DATABASE_URL=${DEV}`, `TEST_DATABASE_URL=${TEST}`))).toBe(
      TEST,
    );
    expect(testDatabaseUrl({ DATABASE_URL: DEV, TEST_DATABASE_URL: TEST }, noFile)).toBe(TEST);
  });
});
