import { isDeepStrictEqual } from "node:util";
import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
export const hash = (v) =>
  createHash("sha256")
    .update(Buffer.isBuffer(v) ? v : JSON.stringify(v))
    .digest("hex");
export const uid = () => randomUUID(),
  now = () => new Date().toISOString();
export function check(test, message) {
  if (!test) throw Error(message);
}
export const same = (a, b) => isDeepStrictEqual(a, b);
export const validID = (x) =>
  typeof x === "string" &&
  /^[a-z0-9_-]{1,80}$/i.test(x) &&
  !/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(x);
export function clean(x) {
  if (typeof x === "string")
    check(
      !/[<>\u0000-\u0008\u200b-\u200f\u202a-\u202e\ufeff]|javascript:|data:text/i.test(
        x,
      ),
      "Unsafe markup or hidden characters",
    );
  if (x && typeof x === "object")
    for (const [k, v] of Object.entries(x)) {
      check(
        !["__proto__", "constructor", "prototype"].includes(k),
        "Unsafe key",
      );
      clean(v);
    }
}
export function https(url) {
  try {
    const u = new URL(url);
    return (
      /^https:\/\/[^\s]+$/.test(url) &&
      !u.username &&
      !u.password &&
      !!u.hostname
    );
  } catch {
    return false;
  }
}
const schema = JSON.parse(
  readFileSync(new URL("../schemas/resume.schema.json", import.meta.url)),
);
const validate = formats(new Ajv()).compile(schema);
export const sections = [
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
  "certifications",
  "achievements",
];
export const active = (f) =>
  ["candidate-reported", "confirmed"].includes(f.status);
export function rows(d) {
  return d.sectionOrder.flatMap((k) =>
    k === "summary"
      ? [d.summary]
      : d[k].flatMap((e) => [e, ...(e.bullets || [])]),
  );
}
export function identify(d) {
  for (const [i, r] of rows(d).entries())
    r.id ??= "item-" + hash([r, i]).slice(0, 14);
  return d;
}
export function draftOK(d, m) {
  check(
    validate(d),
    (validate.errors?.[0]?.instancePath || "Draft") +
      " " +
      validate.errors?.[0]?.message,
  );
  clean(d);
  check(
    !/[\r\n]|\d+\s*(years|yrs|%)|https?:|@/i.test(d.identity.headline) &&
      d.identity.headline.length <= 120,
    "Use only a short target role as headline",
  );
  check(
    d.status === "draft" &&
      d.identity.name.trim() &&
      d.identity.headline.trim(),
    "Name, headline and draft status required",
  );
  const seen = new Set();
  for (const r of [d.identity, ...rows(d)]) {
    for (const l of r.links || [])
      check(
        https(l.url) && l.label.trim(),
        "A labelled HTTPS link is required",
      );
    if (r === d.identity) continue;
    check(validID(r.id) && !seen.has(r.id), "Invalid or duplicate ID " + r.id);
    seen.add(r.id);
    for (const id of r.evidenceIds)
      check(
        m.facts.some((f) => f.id === id),
        "Unknown evidence " + id,
      );
    if ("items" in r)
      check(
        r.items.length > 0 && r.items.every((t) => t.trim()),
        "Remove blank skills",
      );
    if (r !== d.summary && "text" in r)
      check(r.text.trim(), "Enter text or remove the empty claim");
    if ("title" in r) check(r.title.trim(), "Entry title required");
    if (r.emphasis)
      check(
        r.emphasis.every((t) => t.trim() && r.text.includes(t)),
        "Bold text must be in claim",
      );
  }
  return d;
}
export function masterOK(m) {
  clean(m);
  check(
    m.schemaVersion === 1 &&
      Number.isInteger(m.revision) &&
      Array.isArray(m.facts),
    "Invalid master",
  );
  const i = m.identity;
  check(
    i?.name?.trim() &&
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.email) &&
      typeof i.phone === "string" &&
      typeof i.location === "string" &&
      Array.isArray(i.links) &&
      i.links.every((l) => l.label.trim() && https(l.url)) &&
      active(i) &&
      i.source,
    "Invalid master identity",
  );
  const ids = new Set();
  for (const f of m.facts) {
    check(
      validID(f.id) &&
        !ids.has(f.id) &&
        [
          "experience",
          "education",
          "project",
          "skills",
          "activity",
          "achievement",
          "certification",
          "confirmation",
          "experience-or-training",
          "summary",
        ].includes(f.type) &&
        (active(f) || ["pending", "planned", "retired"].includes(f.status)) &&
        f.value,
      "Invalid fact " + f.id,
    );
    ids.add(f.id);
    if (active(f)) {
      check(
        !["confirmation", "experience-or-training"].includes(f.type),
        "Resolve open questions by editing the corresponding fact and retiring the question",
      );
      check(f.source?.trim(), "Source required");
      const v = f.value,
        str = (s) => typeof s === "string" && s.trim(),
        list = (a) => Array.isArray(a) && a.length && a.every(str);
      check(
        {
          experience: () =>
            str(v.role) && str(v.organization) && str(v.work) && str(v.start),
          education: () => str(v.degree) && str(v.institution),
          project: () =>
            str(v.name) && list(v.details) && list(v.stack) && !v.proposedStack,
          skills: () => list(v),
        }[f.type]?.() ?? !!str(v),
        "Incomplete " + f.type + " fact " + f.id,
      );
    }
  }
  return m;
}
function month(s) {
  return /^\d{4}-\d\d$/.test(s)
    ? new Date(s + "-01T00:00Z").toLocaleString("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : s;
}
export function assemble(m, id, headline) {
  const { name, email, phone, location, links } = m.identity;
  const facts = m.facts.filter(active),
    ref = (f) => ({ id: f.id, evidenceIds: [f.id] }),
    claim = (f, text, i) => ({
      id: "c-" + hash([f.id, i]).slice(0, 18),
      text,
      evidenceIds: [f.id],
    });
  const d = {
    schemaVersion: 1,
    id,
    status: "draft",
    theme: "reference",
    revision: 1,
    identity: { name, email, phone, location, links, headline },
    sectionOrder: sections,
    pending: m.facts
      .filter((f) => f.status === "pending")
      .map((f) => f.id + " · " + (f.value.note || f.value.role || f.value)),
    experience: [],
    projects: [],
    education: [],
    skills: [],
    achievements: [],
    certifications: [],
  };
  for (const f of facts) {
    const v = f.value,
      entry = (title, organization, dates, bullets) => ({
        ...ref(f),
        title,
        organization,
        dates,
        links: v.links || [],
        bullets: bullets.map((t, i) => claim(f, t, i)),
      });
    switch (f.type) {
      case "experience":
        d.experience.push(
          entry(
            v.role,
            v.organization,
            month(v.start) +
              (v.end === null
                ? " – Present"
                : v.end
                  ? " – " + month(v.end)
                  : ""),
            [v.work],
          ),
        );
        break;
      case "education":
        d.education.push(
          entry(
            v.degree,
            v.institution,
            v.actualGraduation || "",
            v.cgpa ? ["CGPA: " + v.cgpa] : [],
          ),
        );
        break;
      case "project":
        d.projects.push({
          ...entry(v.name, "", v.dates || "", v.details),
          techStack: v.stack,
        });
        break;
      case "skills": {
        const groups = new Map();
        for (const item of v) {
          const label =
            v.length < 9
              ? "Technical skills"
              : /^(Python|JavaScript|SQL|C\/C\+\+|Java|TypeScript)$/i.test(item)
                ? "Programming"
                : /^(AWS|Docker|Kubernetes|React|Chart\.js|Git)/i.test(item)
                  ? "Cloud & Tools"
                  : /^(RAG|EDA|Statistics|Predictive|Data |Machine learning)/i.test(
                        item,
                      )
                    ? "AI & Data"
                    : "Data & Backend";
          if (!groups.has(label)) groups.set(label, []);
          groups.get(label).push(item);
        }
        for (const [label, items] of groups)
          d.skills.push({
            id: "skills-" + hash([f.id, label]).slice(0, 14),
            evidenceIds: [f.id],
            label,
            items,
          });
        break;
      }
      case "summary":
        d.summary = claim(f, v, 0);
        break;
      case "certification":
        d.certifications.push(claim(f, v, 0));
        break;
      case "achievement":
      case "activity":
        d.achievements.push(claim(f, v, 0));
        break;
    }
  }
  const lead = d.experience[0]?.bullets[0] || d.projects[0]?.bullets[0];
  check(
    d.summary || lead || d.skills.length,
    "Add a confirmed summary, role, project or skills first",
  );
  const focus = d.skills[0];
  d.summary ??= {
    id: "overview",
    text: focus
      ? "Technical background in " + focus.items.slice(0, 5).join(", ") + "."
      : lead.text.replace(/\.$/, "") + ".",
    evidenceIds: focus?.evidenceIds || lead.evidenceIds,
  };
  return draftOK(d, m);
}
export function integrity(d, m, attested = []) {
  const source = assemble(m, d.id, d.identity.headline),
    errors = [],
    accepted = m.facts.filter(active).map((f) => f.id);
  if (
    !d.sectionOrder.some((k) =>
      k === "summary" ? d.summary.text.trim() : d[k].length,
    )
  )
    errors.push("Add resume content");
  if (!same(d.identity, source.identity))
    errors.push("Identity or contact differs from profile");
  const supported = rows(source);
  for (const r of rows(d)) {
    if (r.evidenceIds.some((id) => !accepted.includes(id))) {
      errors.push("Pending or planned evidence · " + r.id);
      continue;
    }
    if (r.bullets) {
      const orig = source.sectionOrder
        .flatMap((k) => (Array.isArray(source[k]) ? source[k] : []))
        .find((e) => e.id === r.id && e.bullets);
      if (
        !orig ||
        ![
          "title",
          "organization",
          "dates",
          "subtitle",
          "techStack",
          "links",
          "evidenceIds",
        ].every((k) => same(r[k] ?? [], orig[k] ?? []))
      )
        errors.push("Check official fields · " + r.id);
    } else if (r.items) {
      const skills = source.skills
        .filter((s) => r.evidenceIds.includes(s.evidenceIds[0]))
        .flatMap((s) => s.items);
      if (
        r.items.some((s) => !skills.includes(s)) ||
        ![
          "Technical skills",
          "Programming",
          "AI & Data",
          "Data & Backend",
          "Cloud & Tools",
          "Relevant skills",
          "Additional skills",
        ].includes(r.label)
      )
        errors.push("Check skills · " + r.id);
    } else if (
      r.text &&
      !supported.some(
        (s) => s.text === r.text && same(s.evidenceIds, r.evidenceIds),
      ) &&
      !attested.includes(hash(r))
    )
      errors.push("Confirm wording · " + r.id);
  }
  for (const k of ["projects", "experience", "education"])
    for (const e of d[k])
      if (
        !source[k].some((s) => s.id === e.id) ||
        e.bullets.some((b) => !same(b.evidenceIds, [e.id]))
      )
        errors.push("Incorrect section or attribution · " + e.id);
  for (const k of ["certifications", "achievements"])
    for (const c of d[k])
      if (!source[k].some((s) => same(s.evidenceIds, c.evidenceIds)))
        errors.push("Incorrect category · " + c.id);
  return errors;
}
