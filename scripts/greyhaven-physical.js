import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { createCaseRegistry } from '../src/cases/registry.js';
import { greyhaven } from '../src/cases/greyhaven.js';
import { runCli } from '../src/cli.js';
import { startApi } from '../src/server.js';

const registry = createCaseRegistry({ definitions: [greyhaven], defaultCaseId: greyhaven.id });
const createPerformer = () => null;
if (process.argv[2] === 'api') {
  const server = await startApi({ registry, createPerformer });
  console.log('Greyhaven development API listening on loopback port', server.address().port);
} else if (process.argv[2] === 'cli') {
  const reader = createInterface({ input: stdin, output: stdout });
  try {
    await runCli({ ask: prompt => reader.question(prompt), write: text => stdout.write(text) },
      { registry, caseId: greyhaven.id, createPerformer });
  } finally { reader.close(); }
} else {
  throw new Error('Choose cli or api.');
}
