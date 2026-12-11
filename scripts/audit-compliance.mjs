import { execSync } from 'node:child_process';

const commitsRaw = execSync('git log --format=%H%x1f%s%x1f%B%x1e', { encoding: 'utf8' });
const records = commitsRaw.split('\x1e').filter((r) => r.trim().length > 0);

let missingTrailers = 0;
let badSpacing = 0;

for (const record of records) {
  const [hash, subject, body] = record.split('\x1f');
  const trimmedBody = (body ?? '').trimEnd();
  if (!trimmedBody.includes('Co-authored-by:')) {
    missingTrailers += 1;
    console.warn(`[NO TRAILER] ${hash.slice(0, 7)} ${subject}`);
  } else if (!/\r?\n\r?\n\r?\nCo-authored-by:/.test(trimmedBody)) {
    badSpacing += 1;
    console.warn(`[SPACING] ${hash.slice(0, 7)} ${subject} does not have two blank lines before Co-authored-by`);
  }
}

console.log(`Checked ${records.length} commits. Missing trailers: ${missingTrailers}, Bad spacing: ${badSpacing}`);
if (badSpacing > 0) {
  process.exitCode = 1;
}
