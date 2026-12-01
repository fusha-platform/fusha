import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { testDatabaseUrl } from './test-database';

/**
 * Runs once before the integration suites: checks TEST_DATABASE_URL and applies the committed
 * migrations there only. It leaves process.env alone, so each test process validates the same
 * original environment again (setup-database.ts) before pointing DATABASE_URL at the target.
 */
export default function globalSetup(): void {
  const url = testDatabaseUrl();
  const backend = join(__dirname, '../..');
  execFileSync(
    process.execPath,
    [join(backend, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'],
    { cwd: backend, env: { ...process.env, DATABASE_URL: url }, stdio: 'inherit' },
  );
}
