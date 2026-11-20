'use strict';

// Read-only: adds a general review reminder after file-edit tools run.
// Does not read or print tool arguments, results, or file contents.
const EDIT_TOOLS = new Set(['edit', 'create', 'apply_patch']);

const REMINDER =
  'A file-edit tool just ran. If code, configuration, or behaviour changed, ' +
  'review related documentation (documentation-sync skill) and tests before finishing. ' +
  'Do not treat this as verification; run the verifier agent for that.';

let input = '';
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  let output = {};
  try {
    const event = JSON.parse(input || '{}');
    if (EDIT_TOOLS.has(event.toolName)) {
      output = { additionalContext: REMINDER };
    }
  } catch (err) {
    process.stderr.write('after-tool-use: could not parse hook input\n');
  }
  process.stdout.write(JSON.stringify(output) + '\n');
});
