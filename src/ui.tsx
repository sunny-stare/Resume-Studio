import {
  useState as state,
  useEffect,
  useLayoutEffect,
  useRef,
  Fragment,
} from "react";
import { createRoot } from "react-dom/client";
import {
  FileText,
  UserRound,
  BriefcaseBusiness,
  ChartNoAxesColumn,
  History,
  ScrollText,
  ClipboardCheck,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  RotateCcw,
  RotateCw,
  Download,
  ShieldCheck,
  Sparkles,
  Send,
  Minus,
  ChevronDown,
  Check,
  PanelRight,
  LockKeyhole,
  Layers,
  Eye,
  SquarePen,
} from "lucide-react";
import { render } from "./render.js";
type Any = Record<string, any>;
const nav = [
  ["Resume", FileText],
  ["Job description", BriefcaseBusiness],
  ["Fit analysis", ChartNoAxesColumn],
  ["Review changes", ClipboardCheck],
  ["Cover letter", ScrollText],
  ["Versions", History],
  ["Master profile", UserRound],
  ["Export", Download],
] as const;
const names: Any = {
  experience: "Experience",
  summary: "Summary",
  education: "Education",
  projects: "Projects",
  skills: "Skills",
  certifications: "Certifications",
  achievements: "Awards & achievements",
};
const pretty = (x: any) => JSON.stringify(x, null, 2),
  id = () => crypto.randomUUID();
const clone = structuredClone;
function usable(x: any) {
  const links = (a: any) =>
    !a ||
    (Array.isArray(a) &&
      a.every(
        (l) => l && typeof l.label === "string" && typeof l.url === "string",
      ));
  const claim = (r: any) =>
    r &&
    typeof r.text === "string" &&
    Array.isArray(r.evidenceIds) &&
    (!r.emphasis ||
      (Array.isArray(r.emphasis) &&
        r.emphasis.every((t: any) => typeof t === "string")));
  return (
    x?.identity &&
    ["name", "headline", "email", "phone", "location"].every(
      (k) => typeof x.identity[k] === "string",
    ) &&
    links(x.identity.links) &&
    claim(x.summary) &&
    Array.isArray(x.sectionOrder) &&
    new Set(x.sectionOrder).size === 7 &&
    x.sectionOrder.length === 7 &&
    x.sectionOrder.every(
      (k: string) =>
        Object.hasOwn(names, k) &&
        (k === "summary" ||
          (Array.isArray(x[k]) &&
            x[k].every(
              (r: any) =>
                r &&
                Array.isArray(r.evidenceIds) &&
                (k === "skills"
                  ? typeof r.label === "string" &&
                    Array.isArray(r.items) &&
                    r.items.every((v: any) => typeof v === "string")
                  : ["experience", "projects", "education"].includes(k)
                    ? ["title", "organization", "dates"].every(
                        (f) => typeof r[f] === "string",
                      ) &&
                      links(r.links) &&
                      Array.isArray(r.bullets) &&
                      r.bullets.every(claim) &&
                      (!r.techStack || Array.isArray(r.techStack))
                    : claim(r)),
            ))),
    )
  );
}
function Buttons({ i, list, onChange }: any) {
  return (
    <span className="buttons">
      {[-1, 1].map((n, j) => (
        <button
          key={n}
          title={j ? "Move down" : "Move up"}
          disabled={!list[i + n]}
          onClick={() => {
            const a = [...list];
            [a[i], a[i + n]] = [a[i + n], a[i]];
            onChange(a);
          }}
        >
          {j ? <ArrowDown /> : <ArrowUp />}
        </button>
      ))}
      <button
        title="Remove from draft"
        onClick={() => onChange(list.filter((_: any, j: number) => j !== i))}
      >
        <Trash2 />
      </button>
    </span>
  );
}
function Field({ name, value, set, area = false, ...rest }: any) {
  const Tag = area ? "textarea" : "input";
  return (
    <label>
      {name}
      <Tag
        {...rest}
        value={value ?? ""}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function Changes({ list }: any) {
  return list.map((c: any, i: number) => (
    <div className="diff" key={i}>
      <b>{c.path}</b>
      <pre>{pretty(c.before) ?? "—"}</pre>
      <pre>{pretty(c.after) ?? "—"}</pre>
    </div>
  ));
}
function Preview({ s, d, letter, zoom, setZoom, edit, dirty }: any) {
  const ref = useRef<HTMLElement>(null),
    box = useRef<HTMLDivElement>(null);
  const [width, W] = state(700),
    [warning, warn] = state("");
  useLayoutEffect(() => {
    const r = new ResizeObserver(([e]) => W(e.contentRect.width));
    r.observe(box.current!);
    return () => r.disconnect();
  }, []);
  useLayoutEffect(() => {
    const el = ref.current!;
    try {
      render(el, d, letter);
      warn(
        el.querySelector(".resume-content")!.getBoundingClientRect().bottom >
          el.getBoundingClientRect().bottom - 12
          ? "Overflow · shorten draft"
          : "",
      );
    } catch {
      warn("Invalid draft · last preview retained");
    }
  }, [d, letter, width, zoom]);
  const scale = zoom || Math.min(1, (width - 46) / 794);
  const c = letter ? s.coverChecks : s.checks;
  return (
    <div className="viewer">
      <div className="tools">
        <strong>
          <Eye /> Live preview
        </strong>
        <select
          aria-label="Theme"
          value={d.theme}
          onChange={(e) => edit({ ...d, theme: e.target.value })}
        >
          <option value="reference">Reference</option>
          <option value="ats-plain">ATS plain</option>
        </select>
        <span className="buttons">
          <button
            title="Zoom out"
            onClick={() => setZoom(Math.max(0.3, scale - 0.1))}
          >
            <Minus />
          </button>
          <button onClick={() => setZoom(0)}>{Math.round(100 * scale)}%</button>
          <button
            title="Zoom in"
            onClick={() => setZoom(Math.min(2, scale + 0.1))}
          >
            <Plus />
          </button>
        </span>
      </div>
      <div ref={box} className="canvas">
        <div
          style={{ width: 794 * scale, height: 1123 * scale, margin: "auto" }}
        >
          <article
            ref={ref}
            style={{
              transform: "scale(" + scale + ")",
              transformOrigin: "0 0",
            }}
          />
        </div>
      </div>
      <div className="foot">
        <span className={warning || c?.error ? "bad" : ""}>
          {warning ||
            c?.error ||
            (dirty
              ? "Unsaved preview"
              : s.busy
                ? "Checking PDF…"
                : c?.pages
                  ? "A4  ·  1 page  ·  Text verified"
                  : "Draft")}
        </span>
        {(c?.extraction || (!letter && s.lastGood)) && (
          <a
            target="_blank"
            href={"/draft.pdf?id=" + s.id + (letter ? "&cover" : "")}
          >
            <Download />{" "}
            {dirty || s.busy || c?.error ? "Last good PDF" : "Draft PDF"}
          </a>
        )}
      </div>
    </div>
  );
}
function Editor({ d, edit, raw, setRaw }: any) {
  function field(o: any, k: string, n: string, area = false) {
    return (
      <Field
        name={n}
        value={o[k]}
        area={area}
        set={(v: string) => {
          o[k] = v;
          edit(d);
        }}
      />
    );
  }
  function links(o: any) {
    return (
      <>
        {o.links?.map((l: any, i: number) => (
          <div className="block" key={i}>
            {field(l, "label", "Label")}
            {field(l, "url", "HTTPS link")}
            <button
              onClick={() => {
                o.links.splice(i, 1);
                edit(d);
              }}
            >
              Remove link
            </button>
          </div>
        ))}
        <button
          onClick={() => {
            (o.links ??= []).push({ label: "", url: "" });
            edit(d);
          }}
        >
          + Link
        </button>
      </>
    );
  }
  function claim(c: any) {
    return (
      <>
        {field(c, "text", "Text", true)}
        <Field
          name="Bold phrases · separate with |"
          value={c.emphasis?.join("|")}
          set={(v: string) => {
            c.emphasis = v.split("|");
            if (!v) delete c.emphasis;
            edit(d);
          }}
        />
        <small>
          {c.id} · {c.evidenceIds.join(", ")}
        </small>
      </>
    );
  }
  return (
    <>
      <details open>
        <summary>
          Personal details <ChevronDown />
        </summary>
        <div className="fields">
          {field(d.identity, "name", "Full name")}
          {field(d.identity, "headline", "Target headline")}
          {field(d.identity, "email", "Email")}
          {field(d.identity, "phone", "Phone")}
          {field(d.identity, "location", "Location")}
          {links(d.identity)}
        </div>
      </details>
      {d.sectionOrder.map((k: string, i: number) => (
        <details key={k} open={k === "summary"}>
          <summary>
            {names[k]} <small>{d[k].length ?? ""}</small>
            <ChevronDown />
          </summary>
          <div className="fields">
            <div className="line">
              <small>Section position {i + 1}</small>
              {[-1, 1].map((n) => (
                <button
                  disabled={!d.sectionOrder[i + n]}
                  key={n}
                  onClick={() => {
                    d.sectionOrder.splice(i, 1);
                    d.sectionOrder.splice(i + n, 0, k);
                    edit(d);
                  }}
                >
                  {n < 0 ? "↑ Up" : "↓ Down"}
                </button>
              ))}
            </div>
            {k === "summary"
              ? claim(d.summary)
              : d[k].map((r: any, j: number) => (
                  <div key={r.id} className="block">
                    <div className="line">
                      <b>{r.label || r.title || "Item " + (j + 1)}</b>
                      <Buttons
                        list={d[k]}
                        i={j}
                        onChange={(a: any) => {
                          d[k] = a;
                          edit(d);
                        }}
                      />
                    </div>
                    {r.items ? (
                      <>
                        {field(r, "label", "Group")}
                        <Field
                          area
                          name="Skills · one per line"
                          value={r.items.join("\n")}
                          set={(v: string) => {
                            r.items = v.split("\n");
                            edit(d);
                          }}
                        />
                      </>
                    ) : r.bullets ? (
                      <>
                        {field(r, "title", "Official title")}
                        {field(r, "organization", "Organization")}
                        {field(r, "dates", "Dates")}
                        {links(r)}
                        {r.bullets.map((b: any, l: number) => (
                          <div key={b.id} className="block">
                            <Buttons
                              list={r.bullets}
                              i={l}
                              onChange={(a: any) => {
                                r.bullets = a;
                                edit(d);
                              }}
                            />
                            {claim(b)}
                          </div>
                        ))}
                        <button
                          onClick={() => {
                            r.bullets.push({
                              id: id(),
                              text: "",
                              evidenceIds: r.evidenceIds,
                            });
                            edit(d);
                          }}
                        >
                          + Bullet
                        </button>
                      </>
                    ) : (
                      claim(r)
                    )}
                  </div>
                ))}
            {k !== "summary" && (
              <small>
                Add new factual entries in Master profile, then rebuild a
                variant.
              </small>
            )}
          </div>
        </details>
      ))}
      <details>
        <summary>
          Draft JSON <ChevronDown />
        </summary>
        <Field name="Advanced editor" area rows={18} value={raw} set={setRaw} />
      </details>
    </>
  );
}
function Profile({ s, act, local, setLocal }: any) {
  const m = clone(local || s.pending?.next || s.master);
  function change(f: any, k: string, v: any) {
    f[k] = v;
    if (f.status === "candidate-reported") f.status = "confirmed";
    setLocal(m);
  }
  return (
    <>
      <p>
        Edits stay pending until separately confirmed. Existing applications
        retain their own snapshot.
      </p>
      {s.pending && (
        <div className="card">
          <h3>Pending profile changes</h3>
          <Changes list={s.pending.changes} />
          <button
            className="primary"
            onClick={() =>
              confirm("Confirm these facts and update the master?") &&
              act("masterConfirm", { confirm: true })
            }
          >
            Confirm profile
          </button>{" "}
          <button onClick={() => act("masterDiscard")}>Discard pending</button>
        </div>
      )}
      <details>
        <summary>
          Contact information <ChevronDown />
        </summary>
        {["name", "email", "phone", "location", "source"].map((k) => (
          <Field
            key={k}
            name={k}
            value={m.identity[k]}
            set={(v: string) => change(m.identity, k, v)}
          />
        ))}
        <JsonField
          name="Contact links"
          value={m.identity.links}
          set={(v: any) => change(m.identity, "links", v)}
        />
      </details>
      {m.facts.map((f: any, i: number) => (
        <details key={f.id}>
          <summary>
            {f.id}
            <small>{f.status}</small>
            <ChevronDown />
          </summary>
          <label>
            Type
            <select
              value={f.type}
              onChange={(e) => {
                const t = e.target.value;
                if (f.value === "Enter fact")
                  f.value =
                    (
                      {
                        experience: {
                          role: "",
                          organization: "",
                          start: "",
                          end: "",
                          work: "",
                        },
                        education: {
                          institution: "",
                          degree: "",
                          cgpa: "",
                          actualGraduation: "",
                        },
                        project: { name: "", stack: [], details: [] },
                        skills: [],
                      } as Any
                    )[t] || "Enter fact";
                change(f, "type", t);
              }}
            >
              {[
                "experience",
                "education",
                "skills",
                "project",
                "achievement",
                "certification",
                "summary",
                "activity",
                "confirmation",
                "experience-or-training",
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <Field
            name="Source"
            value={f.source}
            set={(v: string) => change(f, "source", v)}
          />
          <JsonField
            key={f.id + f.type}
            name="Fact value"
            value={f.value}
            set={(v: any) => change(f, "value", v)}
          />
          <label>
            Status
            <select
              value={f.status}
              onChange={(e) => {
                f.status = e.target.value;
                setLocal(m);
              }}
            >
              {[
                ...new Set([
                  f.status,
                  "pending",
                  "confirmed",
                  "planned",
                  "retired",
                ]),
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </details>
      ))}
      <div className="line">
        <button
          onClick={() => {
            m.facts.push({
              id: id(),
              type: "achievement",
              status: "pending",
              source: "Candidate",
              value: "Enter fact",
            });
            setLocal(m);
          }}
        >
          + Fact
        </button>
        <button
          className="primary"
          disabled={!local}
          onClick={() => act("masterPending", { master: m })}
        >
          Save for confirmation
        </button>
      </div>
      <button
        onClick={() =>
          confirm(
            "Replace the current draft with master facts? A version will be kept.",
          ) && act("sync")
        }
      >
        Rebuild draft from master
      </button>
    </>
  );
}
function JsonField({ name, value, set }: any) {
  const [v, V] = state(pretty(value));
  return (
    <Field
      name={name + " · JSON"}
      area
      rows={6}
      value={v}
      set={(t: string) => {
        V(t);
        try {
          set(JSON.parse(t));
        } catch {
          set(null);
        }
      }}
    />
  );
}
function App() {
  const [s, S] = state<any>(),
    [tab, T] = state(0),
    [raw, R] = state(""),
    [dirty, D] = state(false),
    [conflict, C] = state(false),
    [error, E] = state(""),
    [busy, B] = state(false),
    [zoom, Z] = state(0),
    [mobile, M] = state(false),
    [local, L] = state<any>(),
    [letter, P] = state<any>(),
    [cmd, Q] = state(""),
    [msg, A] = state(""),
    [job, J] = state<Any>({}),
    [reject, X] = state<string[]>([]),
    [search, F] = state(""),
    [proposal, U] = state(""),
    [showCover, H] = state(false);
  const gen = useRef(0),
    lock = useRef(false),
    last = useRef<any>(null);
  function load(n: any, reset = true) {
    S(n);
    if (reset) {
      R(pretty(n.draft));
      last.current = n.draft;
      D(false);
      C(false);
      L(null);
      P(null);
      X([]);
      E("");
    }
  }
  async function poll(app = s?.id, force = false) {
    const g = gen.current;
    try {
      const r = await fetch(
          "/state?id=" +
            (app || "") +
            "&token=" +
            (force ? "" : s?.token || ""),
        ),
        n = await r.json();
      if (n.error) throw Error(n.error);
      if (n.unchanged || g !== gen.current || lock.current) return;
      if (!force && s && (dirty || local || letter || proposal || cmd)) {
        if (
          n.hash !== s.hash ||
          n.masterHash !== s.masterHash ||
          n.externalError ||
          pretty(n.cover) !== pretty(s.cover) ||
          pretty(n.pending) !== pretty(s.pending)
        ) {
          C(true);
          return;
        }
        load(n, false);
      } else load(n);
    } catch (e: any) {
      E(e.message);
    }
  }
  useEffect(() => {
    if (!s) poll();
    const h = setInterval(() => poll(), 1100);
    return () => clearInterval(h);
  }, [s, dirty, local, letter, proposal, cmd]);
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (dirty || local || letter) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty, local, letter]);
  async function act(action: string, body: Any = {}, next?: number) {
    if (lock.current || conflict) return;
    if (
      (dirty && action !== "save") ||
      (local && action !== "masterPending") ||
      (letter && action !== "letter")
    ) {
      E("Save your open edits first.");
      return;
    }
    const g = ++gen.current;
    lock.current = true;
    B(true);
    E("");
    try {
      const r = await fetch("/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          id: s.id,
          base: s.hash,
          token: s.editToken,
          masterHash: s.masterHash,
          pendingHash: s.pendingHash,
          ...body,
        }),
      });
      const n = await r.json();
      if (n.error) throw Error(n.error);
      if (g === gen.current) {
        load(n);
        if (next !== undefined) T(next);
        if (action === "create") {
          J({});
          H(false);
        }
        if (action === "tailor" || action === "import") {
          U("");
          A(
            n.proposals.length
              ? "Review the proposed changes below."
              : "No supported changes for this request.",
          );
        }
      } else {
        S(n);
        if (action === "save") D(true);
      }
    } catch (e: any) {
      E(e.message);
      if (/on disk/.test(e.message)) C(true);
    } finally {
      lock.current = false;
      B(false);
    }
  }
  function edit(v: string) {
    gen.current++;
    R(v);
    D(true);
    E("");
  }
  useEffect(() => {
    if (!dirty || busy || conflict || error || local || letter) return;
    const h = setTimeout(() => {
      try {
        act("save", { draft: JSON.parse(raw) });
      } catch {
        E("Invalid JSON. Keeping the previous preview.");
      }
    }, 480);
    return () => clearTimeout(h);
  }, [raw, busy, dirty, conflict, error, local, letter]);
  if (!s) return <p>{error || "Opening studio…"}</p>;
  let d = clone(last.current);
  try {
    const x = JSON.parse(raw);
    if (usable(x)) {
      d = x;
      last.current = clone(x);
    }
  } catch {}
  const cover = tab === 4 || (tab === 7 && showCover),
    doc =
      cover && s.cover
        ? { ...s.cover, paragraphs: letter || s.cover.paragraphs }
        : null;
  const c = cover ? s.coverChecks : s.checks,
    issues = cover ? s.coverIssues : s.issues,
    approved = cover ? s.coverApproval : s.approval;
  const reload = (app = s.id) => {
    if (
      !(dirty || local || letter || proposal || cmd) ||
      confirm("Discard unsaved changes and reload?")
    ) {
      gen.current++;
      Q("");
      U("");
      poll(app, true);
    }
  };
  function ask() {
    const t = cmd.trim();
    if (!t) return;
    Q("");
    A("");
    if (/^\/jd\b/i.test(t)) {
      J({ text: t.slice(3).trim() });
      T(1);
    } else if (/profile|\/profile/i.test(t)) T(6);
    else if (
      /^(?:\/edit\s+)?(?:use |switch to )?(ats plain|ats-plain|reference)(?: theme)?$/i.test(
        t,
      )
    ) {
      d.theme = /ats/i.test(t) ? "ats-plain" : "reference";
      edit(pretty(d));
      A("Changed preview and PDF theme.");
    } else if (
      /^(?:\/edit\s+)?(?:hide|remove) (projects|skills|achievements|certifications|education|experience)$/i.test(
        t,
      )
    ) {
      const k = t.split(" ").pop()!.toLowerCase();
      d[k] = [];
      edit(pretty(d));
      A("Hidden in this draft. Use Undo to restore.");
    } else if (/^(?:\/edit\s+)?(?:bold|emphasize) .+/i.test(t)) {
      const phrase = t.replace(/^(?:\/edit\s+)?(?:bold|emphasize) /i, "");
      let n = 0;
      for (const c of [
        d.summary,
        ...d.experience.flatMap((e: any) => e.bullets),
        ...d.projects.flatMap((e: any) => e.bullets),
        ...d.achievements,
        ...d.certifications,
      ]) {
        if (c.text.includes(phrase) && c.text !== phrase) {
          c.emphasis = [...new Set([...(c.emphasis || []), phrase])];
          n++;
        }
      }
      if (n) edit(pretty(d));
      A(
        n
          ? "Emphasized " + n + " matching claims."
          : "No matching phrase in the summary or bullets.",
      );
    } else if (/cover letter|^\/cover/i.test(t)) {
      T(4);
      if (!s.cover) act("cover");
    } else if (/audit|fit analysis/i.test(t)) T(2);
    else if (/export|preview/i.test(t)) {
      H(false);
      T(7);
      act("preview");
    } else if (/rollback|version/i.test(t)) T(5);
    else if (/undo/i.test(t)) act("undo");
    else if (/redo/i.test(t)) act("redo");
    else if (
      /^(?:\/edit\s+)?(?:set |change )?(?:headline|summary)(?: to|:)\s*(.+)/i.test(
        t,
      )
    ) {
      const [, k, v] = t.match(/(headline|summary)(?: to|:)\s*(.+)/i)!;
      if (k.toLowerCase() === "headline") d.identity.headline = v;
      else d.summary.text = v;
      T(0);
      edit(pretty(d));
      A("Updated the working draft. Review any new wording before export.");
    } else if (
      /tailor|prioriti[sz]e|rank|short|summar|reorder|trim|concise/i.test(t)
    ) {
      act("tailor", { request: t }, 3);
    } else
      A(
        "Try “shorten summary”, “rank skills”, “headline: Data Engineer”, /jd, /profile, /cover, /preview, /audit, /rollback or /export. For other changes, edit the draft directly.",
      );
  }
  const btn = (a: string, label: string, body = {}, next?: number) => (
    <button
      className="primary"
      disabled={busy || conflict}
      onClick={() => act(a, body, next)}
    >
      {label}
    </button>
  );
  const pages = [
    <Fragment>
      <div className="line">
        <p>Changes save automatically.</p>
        <span className="buttons">
          <button
            title="Undo"
            disabled={!s.undo.length || busy}
            onClick={() => act("undo")}
          >
            <RotateCcw />
          </button>
          <button
            title="Redo"
            disabled={!s.redo.length || busy}
            onClick={() => act("redo")}
          >
            <RotateCw />
          </button>
        </span>
      </div>
      {s.issues.length > 0 && (
        <button className="notice" onClick={() => T(3)}>
          <ShieldCheck /> {s.issues.length} items need review before export →
        </button>
      )}
      <Editor
        key={s.id}
        d={d}
        raw={raw}
        setRaw={edit}
        edit={(v: any) => edit(pretty(v))}
      />
    </Fragment>,
    <Fragment>
      <p>Start a separate application from accepted master facts.</p>
      {["company", "role", "source"].map((k, i) => (
        <Field
          key={k}
          name={["Company", "Role", "Source URL · optional"][i]}
          value={job[k]}
          set={(v: string) => J({ ...job, [k]: v })}
        />
      ))}
      <label>
        Profile focus
        <select
          value={job.focus || ""}
          onChange={(e) => J({ ...job, focus: e.target.value })}
        >
          <option value="">Custom / infer from text</option>
          <option>AI Engineer</option>
          <option>Data Engineer</option>
          <option>Software Engineer</option>
        </select>
      </label>
      <Field
        area
        rows={10}
        name="Job description"
        value={job.text}
        set={(v: string) => J({ ...job, text: v })}
      />
      <input
        type="file"
        accept=".txt,.md"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f && f.size <= 50000) J({ ...job, text: await f.text() });
          else E("Use a text file smaller than 50 KB.");
        }}
      />
      {btn("create", "Create & analyze", job, 2)}
      {s.jd.text && (
        <details>
          <summary>Current job description</summary>
          <pre>{s.jd.text}</pre>
        </details>
      )}
    </Fragment>,
    <Fragment>
      <div className="card">
        <strong className="score">
          {s.fit.score === null ? "—" : s.fit.score + "%"}
        </strong>
        <h3>Requirement coverage</h3>
        <p>
          {s.fit.earned} / {s.fit.total} weighted points · Internal estimate
          only. Required ×3, preferred ×1, context ×0. Exact 1, synonym 0.8,
          partial 0.4, missing 0.
        </p>
        {btn("tailor", "Suggest changes", {}, 3)}
      </div>
      {s.fit.warnings?.length > 0 && (
        <details open>
          <summary>
            Gaps & readability <ChevronDown />
          </summary>
          {s.fit.warnings.map((w: string, i: number) => (
            <p key={i}>{w}</p>
          ))}
        </details>
      )}
      {!s.fit.total && (
        <button onClick={() => T(1)}>Add a job description</button>
      )}
      {s.jd.skipped > 0 && (
        <p>{s.jd.skipped} untrusted or URL fragments excluded.</p>
      )}
      {s.fit.rows.map((r: any) => (
        <div className="card" key={r.id}>
          <small>
            {r.priority} · {r.type} · {r.credit} × {r.weight}
          </small>
          <h3>{r.text}</h3>
          <b className={r.match === "missing" ? "bad" : "green"}>
            {r.match}
          </b> · {r.reason}
          <p>{r.evidenceIds.join(", ")}</p>
          <small>
            PDF mentions ·{" "}
            {Object.entries(r.counts)
              .map(([k, v]) => k + " " + (v ?? "—"))
              .join(", ")}
          </small>
          <blockquote>{r.quote}</blockquote>
        </div>
      ))}
    </Fragment>,
    <Fragment>
      {s.proposals.length > 0 ? (
        <>
          <p>Uncheck changes to reject them.</p>
          {s.proposals.map((p: any) => (
            <div key={p.id} className="card">
              <label>
                <input
                  type="checkbox"
                  checked={!reject.includes(p.id)}
                  onChange={(e) =>
                    X(
                      e.target.checked
                        ? reject.filter((x) => x !== p.id)
                        : [...reject, p.id],
                    )
                  }
                />
                {p.reason}
              </label>
              <Changes list={[p]} />
              <small>
                {[...p.evidenceIds, ...p.requirementIds].join(" · ")}
              </small>
            </div>
          ))}
          {btn("review", "Apply selected", {
            accept: s.proposals
              .map((p: any) => p.id)
              .filter((x: string) => !reject.includes(x)),
          })}{" "}
          <button onClick={() => act("review", { accept: [] })}>
            Reject all
          </button>
        </>
      ) : (
        btn("tailor", "Suggest changes")
      )}
      <h3>Evidence review</h3>
      <p>
        {s.issues.length
          ? "Review wording individually or rebuild from master to use only recorded facts."
          : "All included facts have a recorded source."}
      </p>
      {s.issues.map((x: string, i: number) => {
        const key = x.split(" · ")[1],
          r = s.draft.sectionOrder
            .flatMap((k: string) =>
              [s.draft[k]]
                .flat()
                .flatMap((e: any) => [e, ...(e.bullets || [])]),
            )
            .find((r: any) => r.id === key);
        return (
          <div className="card" key={i}>
            <b>{x}</b>
            <p>{r?.text}</p>
            {r && (
              <details>
                <summary>Source facts</summary>
                <pre>
                  {pretty(
                    s.profile.facts.filter((f: any) =>
                      r.evidenceIds.includes(f.id),
                    ),
                  )}
                </pre>
              </details>
            )}
            {x.startsWith("Confirm wording") && (
              <button
                onClick={() =>
                  confirm(
                    "I personally confirm the complete wording as accurate.",
                  ) && act("confirm", { key, confirm: true })
                }
              >
                Confirm wording
              </button>
            )}
          </div>
        );
      })}
      <button
        onClick={() =>
          confirm(
            "Rebuild from reported and confirmed facts? This creates a new version.",
          ) && act("sync")
        }
      >
        Rebuild from master facts
      </button>
      <h3>Pending in profile</h3>
      {s.draft.pending.map((x: string, i: number) => (
        <p key={i}>{x}</p>
      ))}
      {s.profile.facts
        .filter(
          (f: any) =>
            f.status === "pending" ||
            f.status === "planned" ||
            f.value.confirmation,
        )
        .map((f: any) => (
          <p key={f.id}>
            {f.id} ·{" "}
            {f.value.confirmation ||
              f.value.note ||
              f.value.role ||
              String(f.value)}
          </p>
        ))}
      <details>
        <summary>Import proposals or use OpenAI</summary>
        <p>
          Choose changes from proposal-options.json in data/applications/{s.id}/
          and save as proposal-inbox.json, or paste the proposal below.
        </p>
        <Field area name="Proposal JSON" value={proposal} set={U} />
        <button
          onClick={() => {
            try {
              act("import", { proposal: JSON.parse(proposal) });
            } catch {
              E("Invalid JSON");
            }
          }}
        >
          Validate proposal
        </button>
        <button
          onClick={() =>
            confirm(
              "Send option IDs, paths, match types and weights to OpenAI for this request?",
            ) && act("provider", { consent: true })
          }
        >
          Ask configured provider
        </button>
      </details>
    </Fragment>,
    <Fragment>
      <p>Uses the current resume and job description. Approval is separate.</p>
      {!letter && btn("cover", s.cover ? "Regenerate letter" : "Draft letter")}
      {s.cover && (
        <>
          <p>
            Based on revision {s.cover.revision} ·{" "}
            {s.cover.evidenceIds.join(", ")}
          </p>
          {(letter || s.cover.paragraphs).map((v: string, i: number) => (
            <Field
              key={i}
              name={"Paragraph " + (i + 1)}
              area
              rows={6}
              value={v}
              set={(t: string) => {
                const a = [...(letter || s.cover.paragraphs)];
                a[i] = t;
                P(a);
              }}
            />
          ))}
          <button
            onClick={() =>
              confirm(
                "Confirm all letter statements as accurate for this revision?",
              ) &&
              act("letter", {
                paragraphs: letter || s.cover.paragraphs,
                confirm: true,
              })
            }
          >
            Confirm & save letter
          </button>{" "}
          <button
            onClick={() => {
              H(true);
              T(7);
            }}
          >
            Check export
          </button>
        </>
      )}
    </Fragment>,
    <Fragment>
      <Field name="Find application" value={search} set={F} />
      {s.apps
        .filter((x: any) =>
          [x.company, x.roleTitle]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .map((x: any) => (
          <button key={x.id} onClick={() => reload(x.id)}>
            {x.company} {x.roleTitle}
          </button>
        ))}
      <h3>Version history</h3>
      {s.reviews?.map((r: any) => (
        <details key={r.time}>
          <summary>
            Review · {r.accepted.length} accepted of {r.changes.length}
          </summary>
          {r.changes.map((c: any) => (
            <p key={c.id}>
              {r.accepted.includes(c.id) ? "Accepted" : "Rejected"} · {c.reason}{" "}
              · {c.evidenceIds.join(", ")}
            </p>
          ))}
        </details>
      ))}
      {s.history.map((v: any) => (
        <details key={v.key}>
          <summary>
            v{v.revision} · {v.reason} <ChevronDown />
          </summary>
          <small>
            {new Date(v.time).toLocaleString()} · {v.hash}
          </small>
          <Changes list={v.changes} />
          <button onClick={() => act("rollback", { key: v.key })}>
            Restore as new version
          </button>
        </details>
      ))}
      <h3>Exports</h3>
      {s.exports.map((e: any) => (
        <details key={e.key}>
          <summary>{e.filename}</summary>
          <a href={"/export?id=" + s.id + "&key=" + e.key}>Download PDF</a>
          <pre>{pretty(e)}</pre>
        </details>
      ))}
    </Fragment>,
    <Profile
      key={s.masterHash + (s.pending?.time || "")}
      s={s}
      act={act}
      local={local}
      setLocal={L}
    />,
    <Fragment>
      <div className="line">
        <button onClick={() => H(false)}>Resume</button>
        <button disabled={!s.cover} onClick={() => H(true)}>
          Cover letter
        </button>
      </div>
      <h3>{cover ? "Cover letter" : "Resume"} preflight</h3>
      <p>
        {c?.error ||
          (c?.extraction
            ? "✓ Searchable text · A4 · 1 page · embedded font · " +
              c.links.length +
              " links checked"
            : "Checks pending")}
      </p>
      <small>{c?.hash}</small>
      {!cover &&
        s.fit.warnings.map((w: string, i: number) => <p key={i}>{w}</p>)}
      {issues.map((x: string, i: number) => (
        <p key={i} className="bad">
          {x}
        </p>
      ))}
      {issues.length > 0 && (
        <button onClick={() => T(cover ? 4 : 3)}>Review issues</button>
      )}
      <div className="line">
        {btn("preview", "Recheck")}
        <button
          disabled={
            !c?.extraction || issues.length > 0 || s.busy || !!s.externalError
          }
          onClick={() =>
            confirm(
              "Approve the exact " +
                (cover ? "letter" : "resume") +
                " hash " +
                c.hash +
                " for final PDF?",
            ) && act("approve", { cover, hash: c.hash, confirm: true })
          }
        >
          Approve revision
        </button>
      </div>
      {approved && (
        <button
          className="primary"
          disabled={!c?.extraction || issues.length > 0}
          onClick={() => act("export", { cover, hash: c.hash }, 5)}
        >
          Export approved PDF
        </button>
      )}
      <details>
        <summary>Extracted text</summary>
        <pre>{c?.text}</pre>
      </details>
      <h3>Activity</h3>
      {s.events.map((e: any, i: number) => (
        <p key={i}>
          {new Date(e.time).toLocaleTimeString()} · {e.event} · v{e.revision}
        </p>
      ))}
    </Fragment>,
  ];
  return (
    <>
      <header className="top">
        <div className="brand">
          <span>
            <Layers />
          </span>
          Resume Studio
        </div>
        <select
          aria-label="Application"
          value={s.id}
          onChange={(e) => reload(e.target.value)}
        >
          {s.apps.map((a: any) => (
            <option value={a.id} key={a.id}>
              {a.company || "My resume"} · {a.roleTitle || a.focus}
            </option>
          ))}
        </select>
        <small>
          <Check />
          {dirty || local || letter
            ? "Editing"
            : busy
              ? "Saving…"
              : "Saved locally"}{" "}
          · v{s.draft.revision}
        </small>
        <button className="mobile" onClick={() => M(!mobile)}>
          <PanelRight />
        </button>
        <button
          className="primary"
          onClick={() => {
            H(tab === 4);
            T(7);
            M(false);
          }}
        >
          <Download /> Export
        </button>
      </header>
      <main className={mobile ? "see" : ""}>
        <nav>
          <button
            aria-label="New application"
            className="new"
            onClick={() => {
              T(1);
              M(false);
            }}
          >
            <Plus /> New application
          </button>
          {nav.map(([label, Icon], i) => (
            <Fragment key={label}>
              {[0, 5].includes(i) && (
                <small>{i ? "Library" : "Workspace"}</small>
              )}
              <button
                aria-label={label}
                className={tab === i ? "chosen" : ""}
                onClick={() => {
                  T(i);
                  M(false);
                  if (i === 7) H(false);
                }}
                title={label}
              >
                <Icon />
                <span>{label}</span>
                {i === 3 && s.proposals.length > 0 && (
                  <b>{s.proposals.length}</b>
                )}
              </button>
            </Fragment>
          ))}
          <footer>
            <LockKeyhole />{" "}
            <span>
              Private workspace
              <br />
              <a
                href="https://github.com/sunny-stare/Resume-Studio"
                target="_blank"
                rel="noopener noreferrer"
              >
                By @sunny-stare
              </a>
            </span>
          </footer>
        </nav>
        <section className="editor">
          <div className="scroll" key={tab}>
            <h1>{tab === 0 ? "Resume editor" : nav[tab][0]}</h1>
            {(conflict || error || s.externalError) && (
              <div className="alert">
                {conflict
                  ? "External changes detected. Copy unsaved edits before reloading."
                  : error || s.externalError}{" "}
                <button onClick={() => reload()}>Reload</button>
              </div>
            )}
            {msg && <p onClick={() => A("")}>{msg}</p>}
            {pages[tab]}
          </div>
          <div className="assistant">
            <b>
              <Sparkles /> Studio assistant <small>Local commands</small>
            </b>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask();
              }}
            >
              <input
                value={cmd}
                onChange={(e) => Q(e.target.value)}
                placeholder="Ask to tailor, shorten or edit…"
              />
              <button aria-label="Send" disabled={!cmd.trim()}>
                <Send />
              </button>
            </form>
          </div>
        </section>
        <Preview
          {...{
            s,
            d: error && dirty ? s.draft : d,
            letter: doc,
            zoom,
            setZoom: Z,
            edit: (v: any) => edit(pretty(v)),
            dirty: dirty || !!letter,
          }}
        />
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
