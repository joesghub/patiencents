// check-skills.mjs — gate-check the Claude Skills (Week 1 deliverable).
//
// Validates every .claude/skills/<folder>/SKILL.md:
//   - a `--- frontmatter ---` block is present
//   - `name:` exists, is kebab-case, and matches the folder name
//   - `description:` exists and is non-empty
//   - there is body text after the frontmatter
//
// Exits 1 (which FAILS the CI check) if any skill is malformed, so a push that
// breaks a skill does not pass. Dependency-free: Node built-ins only.

import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skillsDir = join(root, '.claude', 'skills');

const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const errors = [];
let checked = 0;

if (!existsSync(skillsDir)) {
  console.error(`FAIL: no skills directory at ${skillsDir}`);
  process.exit(1);
}

for (const entry of readdirSync(skillsDir)) {
  const dir = join(skillsDir, entry);
  if (!statSync(dir).isDirectory()) continue;

  const file = join(dir, 'SKILL.md');
  const label = `${entry}/SKILL.md`;

  if (!existsSync(file)) {
    errors.push(`${label}: missing SKILL.md`);
    continue;
  }
  checked++;

  const text = readFileSync(file, 'utf8');
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) {
    errors.push(`${label}: no valid "--- frontmatter ---" block`);
    continue;
  }
  const [, front, body] = m;

  const nameMatch = front.match(/^name:\s*(.+?)\s*$/m);
  if (!nameMatch) {
    errors.push(`${label}: frontmatter is missing a "name:" field`);
  } else {
    const name = nameMatch[1].trim();
    if (!kebab.test(name)) errors.push(`${label}: name "${name}" is not kebab-case`);
    if (name !== entry) errors.push(`${label}: name "${name}" does not match folder "${entry}"`);
  }

  const descMatch = front.match(/^description:\s*(.*)$/m);
  if (!descMatch) {
    errors.push(`${label}: frontmatter is missing a "description:" field`);
  } else {
    // description can be inline, or a folded/literal block (>- or |) whose text
    // sits on the following indented lines.
    const inline = descMatch[1].replace(/^[>|][-+]?/, '').trim();
    const after = front.slice(front.indexOf(descMatch[0]) + descMatch[0].length);
    const blockHasText = after.split('\n').some((l) => /^\s+\S/.test(l));
    if (!inline && !blockHasText) errors.push(`${label}: "description:" is empty`);
  }

  if (!body.trim()) errors.push(`${label}: body after frontmatter is empty`);
}

if (checked === 0) errors.push('no SKILL.md files found to check');

if (errors.length) {
  console.error(`FAIL: skills gate found ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`PASS: skills gate OK — ${checked} skill(s) valid.`);
