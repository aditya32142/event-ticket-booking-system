import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const reportDir = path.join(rootDir, 'docs', 'test-report');
fs.mkdirSync(reportDir, { recursive: true });

const commitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
const nodeVersion = process.version;
const timestamp = new Date().toISOString();

function runSuite(name, cwd, command) {
  console.log(`Running ${name} tests with coverage...`);
  const output = execSync(command, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, CI: 'true', NO_COLOR: '1' },
  });
  return output;
}

const backendOutput = runSuite('backend', path.join(rootDir, 'backend'), 'npx vitest run --reporter=verbose --coverage');
const frontendOutput = runSuite('frontend', path.join(rootDir, 'frontend'), 'npx vitest run --reporter=verbose --coverage');

const reportContent = `# Test Report

- **Generated**: ${timestamp}
- **Commit**: ${commitHash}
- **Node**: ${nodeVersion}

## Backend Test Results & Coverage

\`\`\`text
${backendOutput.trim()}
\`\`\`

## Frontend Test Results & Coverage

\`\`\`text
${frontendOutput.trim()}
\`\`\`
`;

fs.writeFileSync(path.join(reportDir, 'REPORT.md'), reportContent, 'utf8');
console.log('Test report written to docs/test-report/REPORT.md');
