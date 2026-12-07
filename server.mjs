import { initialize } from "./src/bootstrap.mjs";
import http from "node:http";
import fs from "node:fs";
import { join } from "node:path";
import { buildSync } from "esbuild";
import { Store, put, read, diff } from "./src/store.mjs";
import {
  hash,
  check,
  uid,
  now,
  clean,
  validID,
  assemble,
  integrity,
  draftOK,
  masterOK,
  same,
  active,
  rows,
} from "./src/model.mjs";
import { launch, print, template } from "./src/pdf.mjs";
import {
  analyze,
  fit,
  task,
  letterOK,
  suggestions,
  importProposal,
} from "./src/jobs.mjs";
import { pathToFileURL } from "node:url";
const bundle = () =>
  buildSync({
    entryPoints: ["src/ui.tsx"],
    bundle: true,
    write: false,
    minify: true,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
  }).outputFiles[0].contents;
const slug = (t) =>
  String(t || "General")
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/gi, "_")
    .slice(0, 38);
export function create(root = ".", port = 4186) {
  const db = new Store(root),
    js = bundle(),
    timers = new Map(),
    inflight = new Map();
  let browser;
  initialize(db);
  const output = (id, cover, ext) =>
    join(root, "tmp", id, (cover ? "cover-" : "") + "preview." + ext);
  const path = (s, k) => db.file(s.id, k);
  function issues(s, cover = false) {
    const errors = integrity(
      s.draft,
      s.profile,
      s.attestations.map((a) => a.hash),
    );
    if (cover && !letterOK(s))
      errors.push("Regenerate or confirm the edited letter for this revision");
    return errors;
  }
  function schedule(s) {
    const id = s.id;
    clearTimeout(timers.get(id));
    const token = uid();
    inflight.set(id, token);
    timers.set(
      id,
      setTimeout(async () => {
        const current = () =>
          inflight.get(id) === token && same(read(path(s, "draft")), s.draft);
        try {
          if (!current()) return;
          db.persist(db.get(id), "preview.rendering");
          browser ??= launch();
          const b = await browser;
          for (const cover of [false, true]) {
            if (cover && !s.cover) continue;
            try {
              const result = await print(b, s.draft, cover ? s.cover : null);
              if (!current()) return;
              const live = db.get(id);
              for (const ext of ["pdf", "png"])
                put(output(id, cover, ext), result[ext]);
              live[cover ? "coverChecks" : "checks"] = {
                ...result.checks,
                hash: cover ? hash(s.cover) : s.hash,
                time: now(),
              };
              if (!cover) live.fit = fit(live);
              db.persist(live, "preview.ready");
              db.persist(live, "preflight.completed");
            } catch (e) {
              if (!current()) return;
              const live = db.get(id);
              live[cover ? "coverChecks" : "checks"] = { error: e.message };
              db.persist(live, "error");
            }
          }
        } catch (e) {
          browser = null;
          const live = db.get(id);
          live.checks = { error: e.message };
          db.persist(live, "error");
        } finally {
          if (inflight.get(id) === token) inflight.delete(id);
        }
      }, 420),
    );
  }
  function refresh(id) {
    let s = db.get(id);
    try {
      const disk = read(path(s, "draft"));
      if (!same(disk, s.draft)) {
        draftOK(disk, s.profile);
        check(disk.id === s.id, "Wrong application");
        db.save(s, disk, "External edit");
        schedule(s);
      }
      const menu = path(s, "proposal-options");
      if (read(menu)?.baseRevision !== s.hash)
        put(menu, { baseRevision: s.hash, changes: suggestions(s) });
      const inbox = read(path(s, "proposal-inbox"));
      if (inbox && hash(inbox) !== s.inbox) {
        importProposal(s, inbox);
        s.inbox = hash(inbox);
        db.persist(s, "proposal.created");
      }
    } catch (e) {
      s.externalError = e.message;
    }
    if (
      !inflight.has(id) &&
      (!s.checks ||
        (s.checks.template && s.checks.template !== template) ||
        (s.checks.extraction && !fs.existsSync(output(id, false, "pdf"))))
    )
      schedule(s);
    return s;
  }
  function state(s) {
    const m = db.master(),
      pending = read(join(db.data, "pending.json"), null);
    const data = {
      ...s,
      master: m,
      masterHash: hash(m),
      pendingHash: hash(pending),
      pending,
      apps: db.list(),
      issues: issues(s),
      coverIssues: issues(s, true),
      fit: fit(s),
      busy: inflight.has(s.id),
      lastGood: fs.existsSync(output(s.id, false, "pdf")),
    };
    data.editToken = hash([
      s.hash,
      s.proposals,
      s.cover,
      s.approval,
      s.coverApproval,
      s.attestations,
      data.masterHash,
      pending,
    ]);
    data.token = hash(data);
    return data;
  }
  function gate(s, cover, base) {
    db.current(s, base);
    check(!cover || s.cover, "Generate the letter first");
    const h = cover ? hash(s.cover) : s.hash,
      c = cover ? s.coverChecks : s.checks;
    check(!issues(s, cover).length, "Resolve evidence issues first");
    check(
      c?.hash === h && c.extraction && c.layout && c.template === template,
      "Run preflight for this revision",
    );
    return h;
  }
  async function action(s, a, b) {
    const id = s.id;
    if (a === "create") {
      const m = db.master(),
        jd = analyze(b);
      check(hash(m) === b.masterHash, "Profile changed. Reload.");
      const next = db.create(
        assemble(m, uid(), jd.roleTitle || b.focus || "Engineer"),
        m,
        jd,
      );
      db.persist(next, "analyzed");
      next.fit = fit(next);
      db.persist(next, "mapped");
      schedule(next);
      return next;
    }
    db.current(s, b.base);
    check(
      !b.token ||
        state(s).editToken === b.token ||
        ["save", "masterPending", "create"].includes(a),
      "Workspace changed. Review current state first.",
    );
    if (a === "save") {
      db.save(s, b.draft, "Manual edit");
    } else if (["undo", "redo", "rollback"].includes(a)) {
      db.restore(s, a, b.key);
    } else if (a === "sync") {
      s.profile = db.master();
      s.sourceHash = hash(s.profile);
      db.save(
        s,
        assemble(s.profile, id, s.draft.identity.headline),
        "Rebuild from master",
      );
    } else if (a === "confirm") {
      const r = rows(s.draft).find((r) => r.id === b.key);
      check(
        r?.text &&
          b.confirm === true &&
          r.evidenceIds.every((id) =>
            s.profile.facts.some((f) => f.id === id && active(f)),
          ),
        "Confirm only your own evidence-backed wording",
      );
      s.attestations.push({
        id: r.id,
        hash: hash(r),
        time: now(),
        source: "Candidate confirmation",
        revision: s.hash,
      });
      return db.persist(s, "fact.confirmed");
    } else if (
      a === "masterPending" ||
      a === "masterConfirm" ||
      a === "masterDiscard"
    ) {
      const old = db.master(),
        file = join(db.data, "pending.json"),
        pending = read(file);
      check(
        hash(old) === b.masterHash && hash(pending || null) === b.pendingHash,
        "Profile or pending changes changed",
      );
      if (a === "masterPending") {
        const next = masterOK(b.master);
        check(
          next.facts.every(
            (f) =>
              !active(f) ||
              f.status === "confirmed" ||
              old.facts.some((g) => same(f, g)),
          ),
          "Use confirmed status for changed facts, then confirm separately",
        );
        put(file, {
          base: hash(old),
          next,
          time: now(),
          changes: diff(old, next),
        });
      } else {
        if (a === "masterConfirm") {
          check(
            pending?.base === hash(old) && b.confirm === true,
            "Review pending changes first",
          );
          const m = masterOK(pending.next);
          m.revision = old.revision + 1;
          assemble(m, id, "Profile");
          put(join(db.data, "profile-history", uid() + ".json"), {
            old,
            changes: pending.changes,
            confirmedAt: now(),
            source: "Candidate confirmation",
          });
          put(db.masterPath, m);
        }
        put(file, null);
      }
      return db.persist(s, a);
    } else if (a === "preview") {
      s.checks = null;
      db.persist(s, "preview.requested");
    } else if (a === "approve" || a === "export") {
      const c = b.cover === true,
        k = c ? "coverApproval" : "approval",
        h = gate(s, c, b.base);
      check(h === b.hash, "Stale approval");
      if (a === "approve") {
        check(b.confirm === true, "Explicit approval required");
        s[k] = { hash: h, revision: s.hash, time: now(), template };
        return db.persist(s, "approved");
      }
      check(
        s[k]?.hash === h &&
          s[k].revision === s.hash &&
          s[k].template === template,
        "Approve this revision first",
      );
      browser ??= launch();
      const result = await print(await browser, s.draft, c ? s.cover : null);
      const live = db.get(id);
      check(
        gate(live, c, b.base) === h && same(live[k], s[k]),
        "Approval changed",
      );
      const filename =
        [
          slug(s.draft.identity.name),
          slug(s.jd.roleTitle),
          slug(s.jd.company),
          c ? "Cover_Letter" : "Resume",
          now().slice(0, 10),
        ].join("_") + ".pdf";
      const key = uid(),
        folder = join(root, "exports", id, key);
      const { text, ...checks } = result.checks;
      const manifest = {
        key,
        filename,
        checks,
        approval: s[k],
        hash: h,
        sourceHash: s.sourceHash,
        time: now(),
        warnings: fit(s).warnings,
      };
      put(join(folder, "manifest.json"), manifest);
      put(join(folder, filename), result.pdf);
      live.exports.unshift(manifest);
      return db.persist(live, "export.completed");
    } else {
      const previous = hash([
        s.proposals,
        s.cover,
        s.approval,
        s.coverApproval,
      ]);
      const out = await task(s, a, b);
      const current = db.get(id);
      db.current(current, b.base);
      check(
        previous ===
          hash([
            current.proposals,
            current.cover,
            current.approval,
            current.coverApproval,
          ]) && same(current.history, s.history),
        "Concurrent changes",
      );
      if (out?.draft) db.save(s, out.draft, "Reviewed proposal");
      else {
        if (a === "provider") {
          current.proposals = s.proposals;
          current.audit = s.audit;
          s = current;
        }
        db.persist(s, out?.event || "proposal.created");
        if (!out?.render) return s;
      }
    }
    s.fit = fit(s);
    s.coverChecks = null;
    db.persist(s);
    schedule(s);
    return s;
  }
  const server = http.createServer(async (req, res) => {
    const send = (data, type = "application/json", status = 200) => {
      res.writeHead(status, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'",
        "Referrer-Policy": "no-referrer",
      });
      res.end(type === "application/json" ? JSON.stringify(data) : data);
    };
    try {
      const host = req.headers.host;
      check(
        ["127.0.0.1:" + port, "localhost:" + port].includes(host) &&
          (!req.headers.origin || req.headers.origin === "http://" + host) &&
          (!req.headers["sec-fetch-site"] ||
            ["same-origin", "none"].includes(req.headers["sec-fetch-site"])),
        "Local origin required",
      );
      const u = new URL(req.url, "http://" + host),
        p = u.pathname;
      if (req.method === "GET") {
        if (p === "/")
          return send(
            fs.readFileSync("src/index.html"),
            "text/html; charset=utf-8",
          );
        if (p === "/ui.js") return send(js, "text/javascript");
        if (p === "/ui.css")
          return send(
            fs.readFileSync("src/paper.css", "utf8") +
              fs.readFileSync("src/ui.css", "utf8"),
            "text/css",
          );
        const id = u.searchParams.get("id") || db.list()[0].id;
        if (p === "/state") {
          const data = state(refresh(id));
          return send(
            data.token === u.searchParams.get("token")
              ? { unchanged: true }
              : data,
          );
        }
        if (p === "/draft.pdf" || p === "/draft.png") {
          db.dir(id);
          const ext = p.slice(-3);
          res.setHeader(
            "Content-Disposition",
            'inline; filename="DRAFT-' + id + "." + ext + '"',
          );
          return send(
            fs.readFileSync(output(id, u.searchParams.has("cover"), ext)),
            ext === "pdf" ? "application/pdf" : "image/png",
          );
        }
        if (p === "/export") {
          const e = db
            .get(id)
            .exports.find((e) => e.key === u.searchParams.get("key"));
          check(e, "Unknown export");
          res.setHeader(
            "Content-Disposition",
            'attachment; filename="' + e.filename + '"',
          );
          return send(
            fs.readFileSync(join(root, "exports", id, e.key, e.filename)),
            "application/pdf",
          );
        }
      } else if (req.method === "POST" && p === "/action") {
        check(
          req.headers.origin === "http://" + host &&
            req.headers["content-type"] === "application/json",
          "Local JSON required",
        );
        let raw = "";
        req.setEncoding("utf8");
        for await (const part of req) {
          raw += part;
          check(raw.length <= 600000, "Request too large");
        }
        const b = JSON.parse(raw),
          s = db.get(b.id);
        return send(state(await action(s, b.action, b)));
      }
      send({ error: "Unknown route" }, undefined, 404);
    } catch (e) {
      send(
        { error: e.code ? "Local file unavailable" : e.message },
        undefined,
        400,
      );
    }
  });
  server.on("close", () => {
    for (const t of timers.values()) clearTimeout(t);
    browser?.then((b) => b.close()).catch(() => {});
  });
  return server;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const port = Number(process.env.PORT || 4186);
  create(".", port).listen(port, "127.0.0.1", () =>
    console.log("Resume Studio http://127.0.0.1:" + port),
  );
}
