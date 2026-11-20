'use strict';

// Read-only: reports SDLC artifact state at session start. Never writes files.
const fs = require('fs');
const path = require('path');

const ARTIFACTS = [
  { stage: 'Requirements', file: 'requirements.md', approvable: true },
  { stage: 'Architecture', file: 'architecture.md', approvable: true },
  { stage: 'Design review', file: 'design-review.md', approvable: false },
  { stage: 'Implementation plan', file: 'impl-plan.md', approvable: true, noApprover: true },
];

const PLACEHOLDER = /^$|^<|\|/;

function escapeRe(text) {
  return text.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
}

function readField(text, label) {
  const re = new RegExp('^\\s*-?\\s*\\*\\*' + escapeRe(label) + ':\\*\\*\\s*(.*)$', 'mi');
  const match = text.match(re);
  if (!match) return null;
  return match[1].replace(/[`*]/g, '').trim();
}

function describe(artifact, root) {
  const filePath = path.join(root, artifact.file);
  if (!fs.existsSync(filePath)) return { state: 'missing' };

  const text = fs.readFileSync(filePath, 'utf8');

  if (artifact.file === 'design-review.md') {
    const review = readField(text, 'Review status');
    if (review === null || PLACEHOLDER.test(review)) return { state: 'unclear', note: 'review status not recorded' };
    if (/^complete$/i.test(review)) return { state: 'review complete', note: 'review finished; not an approval' };
    return { state: 'in progress' };
  }

  const status = readField(text, 'Status');
  if (status === null || PLACEHOLDER.test(status)) return { state: 'unclear', note: 'status not recorded' };
  if (/^draft$|^proposed$/i.test(status)) return { state: 'draft (not approved)' };
  if (!/^approved$/i.test(status)) return { state: 'unclear', note: `status "${status}" is not recognised` };

  if (artifact.noApprover) return { state: 'approved' };

  const approver = readField(text, 'Approved by / date');
  if (approver === null || PLACEHOLDER.test(approver) || /not found/i.test(approver)) {
    return { state: 'unclear', note: 'status says Approved but no approver/date is recorded' };
  }
  return { state: 'approved' };
}

function nextStage(results) {
  const [req, arch, review, plan] = results;
  if (req.state !== 'approved') return `Requirements (Step 1): ${req.state === 'missing' ? 'create requirements.md' : 'confirm approval of requirements.md'}.`;
  if (arch.state !== 'approved') return `Architecture (Step 2): ${arch.state === 'missing' ? 'create architecture.md' : 'confirm approval of architecture.md'}.`;
  if (review.state !== 'review complete') return 'Design review (Step 3): record findings in design-review.md.';
  if (plan.state !== 'approved') return `Implementation plan (Step 4): ${plan.state === 'missing' ? 'create impl-plan.md' : 'confirm approval of impl-plan.md'}.`;
  return 'Implementation (Step 5): take one approved task from impl-plan.md.';
}

function buildContext(root) {
  const results = ARTIFACTS.map((artifact) => ({ artifact, ...describe(artifact, root) }));
  const lines = ['SDLC artifact status (read-only check; no stage is marked complete by this report):'];
  for (const r of results) {
    const note = r.note ? ` - ${r.note}` : '';
    lines.push(`- ${r.artifact.file} (${r.artifact.stage}): ${r.state}${note}`);
  }
  lines.push(`Suggested next stage: ${nextStage(results)}`);
  lines.push('Existence alone is not approval. Confirm with the human before treating any stage as approved.');
  return lines.join('\n');
}

function main() {
  let input = '';
  process.stdin.on('data', (chunk) => { input += chunk; });
  process.stdin.on('end', () => {
    let event = {};
    try {
      event = JSON.parse(input || '{}');
    } catch (err) {
      process.stderr.write('session-start: could not parse hook input\n');
    }
    const root = typeof event.cwd === 'string' && event.cwd ? event.cwd : process.cwd();
    let output = {};
    try {
      output = { additionalContext: buildContext(root) };
    } catch (err) {
      process.stderr.write('session-start: could not read SDLC artifacts\n');
    }
    process.stdout.write(JSON.stringify(output) + '\n');
  });
}

main();
