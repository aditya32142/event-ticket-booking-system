import fs from 'node:fs';
import path from 'node:path';

const planPath = path.resolve(process.cwd(), 'docs/MASTER_PLAN.md.md');
const content = fs.readFileSync(planPath, 'utf8');

const lines = content.split(/\r?\n/);
const definedIds = new Set();
const referencedIds = new Set();

const idPattern = /\b(AUTH|AUTHZ|EVT|SRCH|BK|MB|CAN|DBC|CON|UI)-(\d{2})\b/g;

let inMatrix = false;
for (const line of lines) {
  if (line.startsWith('### 8.7 Test matrix')) {
    inMatrix = true;
    continue;
  }
  if (line.startsWith('### 8.8 Test inventory')) {
    inMatrix = false;
    continue;
  }

  if (inMatrix && line.startsWith('|')) {
    const firstCell = line.split('|')[1]?.trim() ?? '';
    const match = firstCell.match(/^(AUTH|AUTHZ|EVT|SRCH|BK|MB|CAN|DBC|CON|UI)-(\d{2})$/);
    if (match) {
      definedIds.add(firstCell);
    }
  } else if (line.startsWith('|')) {
    for (const m of line.matchAll(idPattern)) {
      referencedIds.add(m[0]);
    }
  }
}

console.log(`Defined test IDs in matrix: ${definedIds.size}`);
console.log(`Referenced test IDs in plan tables: ${referencedIds.size}`);

const undefinedRefs = [...referencedIds].filter((id) => !definedIds.has(id));
if (undefinedRefs.length > 0) {
  console.error('Undefined test references:', undefinedRefs);
  process.exit(1);
}

console.log('All referenced test IDs are defined in the test matrix.');
