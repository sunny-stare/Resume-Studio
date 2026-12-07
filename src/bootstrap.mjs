import fs from "node:fs";
import { join } from "node:path";
import { assemble, masterOK } from "./model.mjs";
import { read, put } from "./store.mjs";

export function demoProfile() {
  return masterOK(read(new URL("../examples/master.json", import.meta.url)));
}

// The demo belongs only in an empty workspace. Missing files in an existing
// workspace may indicate a partial restore, so never fill those gaps with demo data.
export function initialize(db) {
  const draftPath = join(db.data, "draft.json");
  if (!fs.existsSync(db.masterPath)) {
    if (fs.existsSync(db.data) && fs.readdirSync(db.data).length) {
      throw new Error(
        "Missing data/master.json. Restore your profile from a backup before starting.",
      );
    }
    put(db.masterPath, demoProfile());
  }
  if (db.list().length) return;
  const master = db.master();
  let draft = read(draftPath);
  if (!draft) {
    const demo = master.identity.source === "Fictional example";
    const title = master.facts.find(
      (f) =>
        f.type === "experience" &&
        ["confirmed", "candidate-reported"].includes(f.status),
    )?.value.role;
    draft = assemble(master, demo ? "demo" : "first-resume", title || "Resume");
    put(draftPath, draft);
  }
  db.create(draft, master, {
    roleTitle: draft.identity.headline,
    company: draft.id === "demo" ? "Demo" : null,
    requirements: [],
    text: "",
    source: null,
  });
}
