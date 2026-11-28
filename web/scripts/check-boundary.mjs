import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('..', import.meta.url));
async function files(dir) {
  return (await Promise.all((await readdir(dir, { withFileTypes: true })).map((entry) => entry.isDirectory() ? files(resolve(dir, entry.name)) : resolve(dir, entry.name)))).flat();
}
for (const path of await files(resolve(root, 'dist'))) {
  assert.equal(path.endsWith('.map'), false, 'Public build must not ship source maps');
  const text = await readFile(path, 'utf8');
  assert.doesNotMatch(text, /SERVER_ONLY_CANARY_6fd298|MULTICASE_PRIVATE_CANARY|DISCLOSURE_PRIVATE_CANARY|CLARIFICATION_PRIVATE_CANARY|GREYHAVEN_PRIVATE_CANARY|greyhaven-introductions-v1|Secure an acknowledgment before the archive handover|band stub numbered 41|I went in at about twenty twenty-six|primaryTargets|primaryStatement|historicalCoreId|murdererId|intendedSolution|privateFacts|permittedLie|concealmentReason|approvedContent|privateCanon|caseVersion|epistemics|concealedFactIds|fromVersion|OPENAI_API_KEY|sk-proj-|src\/data\/case\.js|src\/cases\/|src\/dialogue-policy\.js/, 'Forbidden server information in built artifact');
}
console.log('Built artifact privacy boundary passed; no source maps or forbidden server markers.');
