/**
 * Integration tests. Require DATABASE_URL pointing at a disposable, migrated PostgreSQL database
 * (the tests truncate tables) and Mailpit at SMTP_URL (docker/compose.yaml). Files run serially
 * because they share the database.
 */
module.exports = {
  testEnvironment: 'node',
  maxWorkers: 1,
  roots: ['<rootDir>/tests/integration'],
  testRegex: '.*\.spec\.ts$',
  transform: { '^.+\.ts$': ['ts-jest', { tsconfig: 'tsconfig.json' }] },
  moduleFileExtensions: ['ts', 'js', 'json'],
  setupFiles: ['<rootDir>/tests/setup-env.ts'],
};
