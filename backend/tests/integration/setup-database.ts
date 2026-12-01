// First setup file of every integration test process, before any test module loads.
import { useTestDatabase } from './test-database';

useTestDatabase();
