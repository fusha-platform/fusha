/**
 * Integration tests. They migrate and truncate a dedicated test database, TEST_DATABASE_URL
 * (test-database.ts refuses anything else, in global-setup.ts and again in each test process
 * through setup-database.ts), and send mail to Mailpit at SMTP_URL (docker/compose.yaml). Files
 * run serially because they share the database.
 */
module.exports = {
  testEnvironment: 'node',
  maxWorkers: 1,
  globalSetup: '<rootDir>/tests/integration/global-setup.ts',
  roots: ['<rootDir>/tests/integration'],
  testRegex: '.*\.spec\.ts$',
  transform: { '^.+\.ts$': ['ts-jest', { tsconfig: 'tsconfig.json' }] },
  moduleFileExtensions: ['ts', 'js', 'json'],
  setupFiles: ['<rootDir>/tests/integration/setup-database.ts', '<rootDir>/tests/setup-env.ts'],
};
