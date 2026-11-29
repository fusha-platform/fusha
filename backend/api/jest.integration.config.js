/** Integration tests. Require DATABASE_URL pointing at a running PostgreSQL (docker/compose.yaml). */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/test/integration'],
  testRegex: '.*\.spec\.ts$',
  transform: { '^.+\.ts$': ['ts-jest', { tsconfig: 'tsconfig.json' }] },
  moduleFileExtensions: ['ts', 'js', 'json'],
  setupFiles: ['<rootDir>/test/setup-env.ts'],
};
