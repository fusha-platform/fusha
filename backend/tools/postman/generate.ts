import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildCollection, buildEnvironment } from './collection';

/** Writes the Postman collection and environment template from the OpenAPI contract. */
const out = join(process.cwd(), 'postman');
writeFileSync(
  join(out, 'Fusha API.postman_collection.json'),
  `${JSON.stringify(buildCollection(), null, 2)}\n`,
);
writeFileSync(
  join(out, 'Fusha Local.postman_environment.json'),
  `${JSON.stringify(buildEnvironment(), null, 2)}\n`,
);
console.log('Postman collection and environment written to postman/');
