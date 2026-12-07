import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { join } from "node:path";
import { Store, put } from "../src/store.mjs";
import { initialize, demoProfile } from "../src/bootstrap.mjs";
import { integrity, uid } from "../src/model.mjs";

test("first run creates a fictional profile and preserves later edits", () => {
  const db = new Store(join("tmp", uid()));
  initialize(db);
  const s = db.get("demo");
  assert.deepEqual(integrity(s.draft, db.master()), []);
  const m = db.master();
  m.identity.name = "Edited example";
  put(db.masterPath, m);
  initialize(db);
  assert.deepEqual(db.master(), m);
  assert.equal(db.list().length, 1);
  assert.equal(db.get("demo").hash, s.hash);
});

test("custom first run uses the supplied profile, never a mix of demo and personal data", () => {
  const db = new Store(join("tmp", uid()));
  const m = demoProfile();
  m.identity.source = "Self report";
  m.identity.name = "Custom profile";
  put(db.masterPath, m);
  initialize(db);
  assert.equal(db.get("first-resume").draft.identity.name, m.identity.name);
});

test("partial restore fails safely", () => {
  const db = new Store(join("tmp", uid()));
  put(join(db.data, "draft.json"), {});
  assert.throws(() => initialize(db), /Restore your profile/);
  assert.equal(fs.existsSync(db.masterPath), false);
});
