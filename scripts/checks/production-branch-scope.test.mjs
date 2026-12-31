import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { applyProductionBranchScope } from "../workflow/production-branch-scope.mjs";

const detected = {
  api: false,
  worker: true,
  app: true,
  internal: false,
  landing: true,
  db: false,
};
test("the authorized dashboard branch releases API and internal without unrelated apps", () => {
  assert.deepEqual(
    applyProductionBranchScope(
      detected,
      "refs/heads/fix/actual-operational-metrics",
    ),
    {
      api: true,
      worker: false,
      app: false,
      internal: true,
      landing: false,
      db: false,
    },
  );
});
test("main retains path-based deployment targets", () => {
  assert.deepEqual(
    applyProductionBranchScope(detected, "refs/heads/main"),
    detected,
  );
});
test("branch scoping never hides database changes", () => {
  assert.equal(
    applyProductionBranchScope(
      { ...detected, db: true },
      "refs/heads/fix/actual-operational-metrics",
    ).db,
    true,
  );
});

test("a move between apps selects both apps even with non-ASCII paths", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "workflow-diff-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  git("init", "--quiet");
  git("config", "core.quotePath", "true");
  git("config", "diff.renames", "true");
  const source = "apps/app/café.ts";
  const target = "apps/landing/café.ts";
  for (const dir of ["apps/app", "apps/landing"]) {
    mkdirSync(join(cwd, dir), { recursive: true });
  }
  writeFileSync(join(cwd, source), "export const fixture = 1;\n");
  git("add", "--", source);
  const before = git("write-tree");
  renameSync(join(cwd, source), join(cwd, target));
  git("add", "--", source, target);
  const after = git("write-tree");
  const event = join(cwd, "event.json");
  writeFileSync(event, JSON.stringify({ before, after }));
  const script = fileURLToPath(
    new URL("../workflow/detect-workflow-scope.mjs", import.meta.url),
  );
  for (const scope of ["ci", "deploy"]) {
    const output = join(cwd, scope);
    execFileSync(process.execPath, [script, scope], {
      cwd,
      env: {
        ...process.env,
        GITHUB_EVENT_PATH: event,
        GITHUB_OUTPUT: output,
        GITHUB_REF: "refs/heads/main",
      },
    });
    const result = readFileSync(output, "utf8");
    assert.match(result, /^app=true$/m);
    assert.match(result, /^landing=true$/m);
    assert.match(result, /^internal=false$/m);
  }
});
