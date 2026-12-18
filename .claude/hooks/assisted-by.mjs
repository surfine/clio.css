// Claude Code PostToolUse(Bash) hook: after an agent's `git commit`, check that the new
// commit ends with the `Assisted-by:` trailer AGENTS.md asks for, and say how to fix it.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8"));
const command = input.tool_input?.command ?? "";
if (!/\bgit\b[^\n;&|]*\bcommit\b/.test(command) || /--dry-run/.test(command)) process.exit(0);

const git = (...args) => execFileSync("git", args, { cwd: input.cwd, encoding: "utf8" }).trim();
let body, committed;
try {
  [committed, body] = [Number(git("log", "-1", "--format=%ct")), git("log", "-1", "--format=%B")];
} catch {
  process.exit(0);
}
// Only judge a commit made just now, so a failed commit doesn't blame an older, human one.
if (Date.now() / 1000 - committed > 120) process.exit(0);
if (/^Assisted-by: .+ via .+$/m.test(body)) process.exit(0);

console.log(JSON.stringify({
  decision: "block",
  reason: "The commit you just made has no `Assisted-by: <model> via <tool>` trailer (AGENTS.md, Disclosure). Amend it: git commit --amend --trailer 'Assisted-by: <model> via <tool>' --no-edit",
}));
