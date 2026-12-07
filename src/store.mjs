import fs from "node:fs";
import { join, dirname } from "node:path";
import {
  uid,
  check,
  hash,
  now,
  validID,
  draftOK,
  identify,
  masterOK,
  same,
} from "./model.mjs";
export const read = (p, fallback) =>
  fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : fallback;
export function put(p, v) {
  fs.mkdirSync(dirname(p), { recursive: true });
  const t = p + "." + uid() + ".tmp";
  fs.writeFileSync(
    t,
    Buffer.isBuffer(v) ? v : JSON.stringify(v, null, 2) + "\n",
    { flag: "wx" },
  );
  fs.renameSync(t, p);
}
export function diff(a, b, path = "") {
  if (same(a, b)) return [];
  if (a && b && typeof a === "object" && typeof b === "object")
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) =>
      diff(a[k], b[k], path + "/" + k),
    );
  return [{ path, before: a, after: b }];
}
export class Store {
  constructor(root = ".") {
    this.root = root;
    this.data = join(root, "data");
    this.apps = join(this.data, "applications");
    this.masterPath = join(this.data, "master.json");
  }
  master() {
    return masterOK(read(this.masterPath));
  }
  dir(id) {
    check(validID(id), "Invalid application ID");
    return join(this.apps, id);
  }
  file(id, name) {
    return join(this.dir(id), name + ".json");
  }
  get(id) {
    const s = read(this.file(id, "state"));
    check(s, "Unknown application");
    return s;
  }
  list() {
    return fs.existsSync(this.apps)
      ? fs
          .readdirSync(this.apps)
          .filter((id) => validID(id) && fs.existsSync(this.file(id, "state")))
          .map((id) => ({
            id,
            ...this.get(id).jd,
            text: undefined,
            requirements: undefined,
          }))
      : [];
  }
  create(d, m, jd) {
    const id = d.id;
    check(!fs.existsSync(this.dir(id)), "Already exists");
    const s = {
      id,
      jd,
      profile: m,
      sourceHash: hash(m),
      history: [],
      undo: [],
      redo: [],
      exports: [],
      attestations: [],
      events: [],
      proposals: [],
    };
    return this.save(s, identify(d), "Created");
  }
  current(s, base) {
    check(
      base === s.hash &&
        hash(s.draft) === base &&
        hash(s.profile) === s.sourceHash &&
        this.get(s.id).hash === base &&
        same(read(this.file(s.id, "draft")), s.draft),
      "Draft changed on disk. Reload or merge first.",
    );
  }
  persist(s, event) {
    if (event)
      s.events = [
        {
          event,
          id: s.id,
          hash: s.hash,
          revision: s.draft.revision,
          time: now(),
        },
        ...s.events,
      ].slice(0, 35);
    for (const k of ["jd", "fit", "proposals", "cover-letter", "progress"])
      put(
        this.file(s.id, k),
        k === "cover-letter"
          ? s.cover || null
          : k === "progress"
            ? {
                stage: s.events[0],
                checks: s.checks,
                coverChecks: s.coverChecks,
                events: s.events,
              }
            : (s[k] ?? null),
      );
    put(this.file(s.id, "state"), s);
    return s;
  }
  version(id, key) {
    check(validID(key), "Invalid version");
    return read(this.file(id, "versions/" + key));
  }
  save(s, d, reason, mode = "edit") {
    draftOK(d, s.profile);
    check(d.id === s.id, "Application mismatch");
    const parent = s.history[0]?.key;
    if (parent) {
      if (mode === "undo") s.redo.push(parent);
      else {
        s.undo.push(parent);
        if (mode !== "redo") s.redo = [];
      }
    }
    d.revision = (s.draft?.revision || 0) + 1;
    const key = uid();
    const meta = {
      key,
      parent,
      time: now(),
      revision: d.revision,
      reason,
      hash: hash(d),
      sourceHash: s.sourceHash,
      target: s.jd.roleTitle,
      changes: diff(s.draft || {}, d),
    };
    put(this.file(s.id, "versions/" + key), {
      ...meta,
      draft: d,
      profile: s.profile,
    });
    s.history.unshift(meta);
    s.draft = d;
    s.hash = meta.hash;
    s.approval = null;
    s.checks = null;
    s.proposals = [];
    s.coverApproval = null;
    s.coverChecks = null;
    s.inbox = s.inbox || null;
    put(this.file(s.id, "draft"), d);
    return this.persist(s, "draft.updated");
  }
  restore(s, mode, key) {
    const v = this.version(s.id, mode === "rollback" ? key : s[mode].pop());
    check(v, "Version unavailable");
    s.profile = v.profile;
    s.sourceHash = v.sourceHash;
    return this.save(s, v.draft, mode, mode);
  }
}
