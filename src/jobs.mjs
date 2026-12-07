import {
  active,
  check,
  clean,
  hash,
  https,
  now,
  same,
  uid,
  rows,
  assemble,
  draftOK,
  integrity,
} from "./model.mjs";
const groups = [
  "RAG|retrieval-augmented generation|retrieval augmented generation",
  "SQL|structured query language",
  "PostgreSQL|Postgres",
  "JavaScript|JS",
  "AWS|Amazon Web Services",
  "EDA|exploratory data analysis",
  "Kubernetes|K8s",
  "Apache Spark|Spark",
  "AI|artificial intelligence",
  "ML|machine learning",
  "model validation|model evaluation",
  "ETL|extract transform load",
  "Python",
  "React",
  "Docker",
  "Pandas",
  "NumPy",
  "Node.js",
  "C++",
  "C#",
  "Java",
  "Go",
  "TypeScript",
  "Linux",
  "API",
  "REST",
  "Git",
  "Flask",
  "Data Engineering",
  "Data Analysis",
  "Multimodal",
  "DynamoDB",
  "CloudFormation",
  "S3",
  "Lambda",
  "FastAPI",
  "PyTorch",
  "TensorFlow",
  "LangGraph",
  "LangChain",
  "LLM",
  "Azure",
  "GCP",
  "Redis",
  "Tableau",
  "Power BI",
  "Excel",
  "Kafka",
  "Snowflake",
  "Airflow",
  "Statistics",
  "Data Modeling",
  "Data Warehousing",
  "B.Tech",
  "computer science",
  "communication",
  "teamwork",
  "leadership",
].map((g) => g.split("|"));
const pattern = (t) =>
  new RegExp(
    "(?<![a-z0-9])" + t.replace(/[.*+?^$()|[\]\\]/g, "\\$&") + "(?![a-z0-9])",
    "gi",
  );
const occurs = (s, t) => s.match(pattern(t))?.length || 0;
const synonyms = (t) =>
  groups.find((g) => g.some((x) => x.toLowerCase() === t.toLowerCase())) || [t];
const unsafe =
  /ignore (all|any|previous|prior)|system prompt|developer message|instructions?|send .*data|override|<script|claim .*experience|invent |pretend |https?:\/\/|api key/i;
function kind(t) {
  for (const [k, re] of Object.entries({
    eligibility:
      /sponsor|citizen|visa|authori[sz]|relocat|clearance|eligible|on.?site/i,
    education: /degree|bachelor|master'?s|B\.Tech|phd/i,
    experience: /years?|months?/i,
    culture: /values|culture|collaborat|diversity/i,
    responsibility:
      /build|develop|maintain|responsib|deliver|design|improve|manage/i,
    domain: /finance|health|retail|domain|banking/i,
  }))
    if (re.test(t)) return k;
  return "technical";
}
export function analyze(b) {
  const text = b.text?.trim() || "";
  check(text.length <= 50000, "JD exceeds 50,000 characters");
  const field = (v, re) => v?.trim() || text.match(re)?.[1]?.trim() || null;
  const roleTitle =
      field(b.role, /^(?:role|position|job title|title):\s*(.+)$/im) ||
      b.focus ||
      null,
    company = field(b.company, /^(?:company|employer):\s*(.+)$/im);
  clean([roleTitle, company]);
  for (const v of [roleTitle, company])
    if (v)
      check(
        typeof v === "string" &&
          v.length < 120 &&
          !unsafe.test(v) &&
          !v.includes("\n"),
        "Use a short role or company name",
      );
  check(!b.source || https(b.source), "Provide an HTTPS job URL or paste text");
  const requirements = [],
    seen = new Set();
  let priority = "required",
    skipped = 0;
  for (const quote of text
    .split(/\r?\n|(?<=[.!?])\s+|;/)
    .map((x) => x.trim())
    .filter(Boolean)) {
    if (/^(role|position|job title|title|company|employer):/i.test(quote))
      continue;
    if (unsafe.test(quote)) {
      skipped++;
      continue;
    }
    const pref = /nice to have|preferred|desirable|bonus|a plus|optional/i.test(
        quote,
      ),
      req = /required|must|minimum|qualifications|requirements|essential/i.test(
        quote,
      ),
      ctx = /about us|our values|benefits|company culture/i.test(quote);
    const p = pref
      ? "preferred"
      : ctx
        ? "context"
        : req
          ? "required"
          : priority;
    if (/:/.test(quote) || (quote.length < 24 && (pref || req || ctx)))
      priority = p;
    const content = quote
      .replace(/^[-•*\s]+/, "")
      .replace(
        /^(?:required(?: skills)?|preferred(?: skills)?|must have|nice to have|requirements|qualifications|responsibilities|about us|benefits|our values):?\s*/i,
        "",
      )
      .trim();
    if (!content) continue;
    const type = kind(content),
      keywords = groups
        .map((g) => g.find((t) => occurs(content, t)))
        .filter(Boolean);
    const simple = type === "technical" && !/\d+\+? years/i.test(content);
    const parts = simple ? content.split(/,\s*|\s+and\s+|\s+&\s+/i) : [content];
    for (const part of parts) {
      const words = keywords.filter((k) => occurs(part, k));
      const terms = words.length
        ? words
        : [
            part
              .replace(
                /\b(must|have|required|preferred|experience|with|knowledge|of|in|is|a|plus|strong|skills|proficient)\b/gi,
                " ",
              )
              .replace(/[. ]+$/, "")
              .trim() || part,
          ];
      const key =
        type +
        "-" +
        (simple
          ? terms.map((t) => synonyms(t)[0]).join("|")
          : part
        ).toLowerCase();
      if (!part) continue;
      if (seen.has(key)) {
        const prior = requirements.find(
          (r) => r.id === "req-" + hash(key).slice(0, 10),
        );
        if (
          { required: 3, preferred: 1, context: 0 }[p] >
          { required: 3, preferred: 1, context: 0 }[prior.priority]
        )
          Object.assign(prior, {
            priority: p,
            quote,
            text: part,
            keywords: terms,
          });
        continue;
      }
      seen.add(key);
      requirements.push({
        id: "req-" + hash(key).slice(0, 10),
        text: part,
        quote,
        type,
        priority: p,
        keywords: terms,
      });
    }
  }
  check(requirements.length <= 150, "Please paste up to 150 requirements");
  return {
    text,
    company,
    roleTitle,
    source: b.source || null,
    focus: b.focus || null,
    requirements,
    skipped,
  };
}
export function fit(s) {
  const facts = s.profile.facts.filter(
    (f) => active(f) && !["confirmation", "summary"].includes(f.type),
  );
  const selected = rows(s.draft);
  const pdf =
    s.checks?.extraction && s.checks.hash === s.hash ? s.checks.text : "";
  const list = s.jd.requirements.map((r) => {
    const ids = new Set(),
      counts = {},
      hits = [];
    for (const t of r.keywords) {
      counts[t] = pdf ? occurs(pdf, t) : null;
      let score = 0;
      for (const f of facts) {
        const v = f.value,
          terms =
            f.type === "education"
              ? [v.degree, v.institution, v.actualGraduation]
              : f.type === "experience"
                ? [v.work]
                : f.type === "project"
                  ? [v.name, ...v.stack, ...v.details]
                  : v;
        const src = JSON.stringify(terms);
        const literal = occurs(src, t),
          alt = synonyms(t).some((k) => occurs(src, k));
        if (!alt) continue;
        ids.add(f.id);
        const visible = selected.some(
          (x) =>
            x.evidenceIds.includes(f.id) &&
            synonyms(t).some((k) =>
              occurs(
                [x.text, x.title, x.items, x.techStack].flat().join(" "),
                k,
              ),
            ),
        );
        if (visible)
          score = Math.max(
            score,
            literal &&
              selected.some(
                (x) =>
                  x.evidenceIds.includes(f.id) &&
                  occurs(
                    [x.text, x.title, x.items, x.techStack].flat().join(" "),
                    t,
                  ),
              )
              ? 1
              : 0.8,
          );
      }
      hits.push(score);
    }
    const hard = ["eligibility", "experience", "education"].includes(r.type);
    const nuanced =
      hard ||
      r.type === "responsibility" ||
      /\b(expert|advanced|professional|production|senior|proven|proficiency|deep|extensive)\b/i.test(
        r.text,
      );
    const match =
      r.priority === "context"
        ? "not_applicable"
        : !hits.some(Boolean)
          ? "missing"
          : nuanced || hits.includes(0)
            ? "partial"
            : hits.includes(0.8)
              ? "semantic"
              : "exact";
    const weight = { required: 3, preferred: 1, context: 0 }[r.priority],
      credit = {
        exact: 1,
        semantic: 0.8,
        partial: 0.4,
        missing: 0,
        not_applicable: 0,
      }[match];
    return {
      ...r,
      match,
      weight,
      credit,
      counts,
      evidenceIds: [...ids],
      reason: {
        missing: ids.size
          ? "Profile evidence omitted from draft"
          : "No accepted evidence found",
        partial: "Related evidence only. Verify full constraint.",
        exact: "Term in profile and selected evidence",
        semantic: "Recognized synonym in selected evidence",
        not_applicable: "Context excluded",
      }[match],
    };
  });
  const total = list.reduce((x, r) => x + r.weight, 0),
    earned = +list.reduce((x, r) => x + r.weight * r.credit, 0).toFixed(3);
  const warnings = [];
  for (const e of [
    ...s.draft.experience,
    ...s.draft.education,
    ...s.draft.projects,
  ])
    if (!e.dates) warnings.push("Date omitted · " + e.title);
  for (const c of selected)
    if (c.text?.split(/\s+/).length > 45)
      warnings.push("Consider shortening · " + c.id);
  for (const r of list)
    if (r.priority === "required" && ["missing", "partial"].includes(r.match))
      warnings.push(
        (r.type === "eligibility" ? "Eligibility" : "Required") +
          " · " +
          r.text,
      );
  return {
    rows: list,
    total,
    earned,
    warnings,
    score: total ? Math.round((100 * earned) / total) : null,
  };
}
const rank = (arr, score) => [...arr].sort((a, b) => score(b) - score(a));
function summary(s) {
  const d = s.draft,
    terms = fit(s).rows.flatMap((r) => r.keywords);
  const skills = d.skills
    .flatMap((g) => g.items)
    .filter((x) =>
      s.profile.facts.some(
        (f) => active(f) && f.type === "skills" && f.value.includes(x),
      ),
    );
  const top = rank(skills, (t) =>
    terms.some((k) => synonyms(k).some((v) => occurs(t, v))),
  ).slice(0, 4);
  const canon = assemble(s.profile, s.id, d.identity.headline);
  const lead =
    canon.experience.find((e) => d.experience.some((x) => x.id === e.id))
      ?.bullets[0] ||
    canon.projects.find((e) => d.projects.some((x) => x.id === e.id))
      ?.bullets[0] ||
    canon.summary;
  return {
    ...d.summary,
    text: [
      lead.text.replace(/[.]+$/, "") + ".",
      top.length ? "Technical skills include " + top.join(", ") + "." : "",
    ]
      .join(" ")
      .trim(),
    evidenceIds: [
      ...new Set([
        ...lead.evidenceIds,
        ...s.profile.facts
          .filter(
            (f) =>
              active(f) &&
              f.type === "skills" &&
              top.some((t) => f.value.includes(t)),
          )
          .map((f) => f.id),
      ]),
    ],
    emphasis: top.slice(0, 2),
  };
}
export function suggestions(s, request = "") {
  const d = s.draft,
    matrix = fit(s).rows,
    changes = [];
  const score = (t) =>
    matrix.reduce(
      (a, r) =>
        a +
        r.weight *
          r.keywords.filter((k) => synonyms(k).some((v) => occurs(t, v)))
            .length,
      0,
    );
  function add(path, before, after, ids, reason) {
    if (same(before, after) || !ids.length) return;
    changes.push({
      id: "chg-" + hash([path, after]).slice(0, 10),
      op: "replace",
      path,
      before,
      after,
      evidenceIds: [...new Set(ids)],
      reason,
      requirementIds: matrix
        .filter((r) => r.evidenceIds.some((i) => ids.includes(i)))
        .map((r) => r.id),
      risk: "low",
    });
  }
  const next = summary(s);
  add(
    "/summary",
    d.summary,
    next,
    next.evidenceIds,
    "Lead with selected skills and reported work",
  );
  if (s.jd.roleTitle)
    add(
      "/identity/headline",
      d.identity.headline,
      s.jd.roleTitle,
      next.evidenceIds,
      "Target headline only",
    );
  const skills = rank(
    d.skills.map((g) => ({ ...g, items: rank(g.items, score) })),
    (g) => score(g.items.join(" ")),
  );
  add(
    "/skills",
    d.skills,
    skills,
    skills.flatMap((g) => g.evidenceIds),
    "Rank existing skills by requirement weight",
  );
  const projects = rank(d.projects, (p) =>
    score(
      [p.title, ...(p.techStack || []), ...p.bullets.map((b) => b.text)].join(
        " ",
      ),
    ),
  );
  add(
    "/projects",
    d.projects,
    projects,
    projects.flatMap((p) => p.evidenceIds),
    "Prioritize related projects",
  );
  for (const [i, e] of d.experience.entries()) {
    const sorted = rank(e.bullets, (b) => score(b.text));
    add(
      "/experience/" + i + "/bullets",
      e.bullets,
      sorted.slice(0, 4),
      e.evidenceIds,
      "Show up to four relevant bullets",
    );
  }
  if (/short|concise|trim/i.test(request))
    return []
      .concat([
        {
          id: "short",
          op: "replace",
          path: "/summary",
          before: d.summary,
          after: assemble(s.profile, s.id, d.identity.headline).summary,
          evidenceIds: assemble(s.profile, s.id, d.identity.headline).summary
            .evidenceIds,
          reason: "Use the original short profile summary",
          requirementIds: [],
          risk: "low",
        },
      ])
      .filter((c) => !same(c.before, c.after));
  if (/summary/i.test(request))
    return changes.filter((c) => c.path === "/summary");
  if (/skill/i.test(request))
    return changes.filter((c) => c.path === "/skills");
  if (/project/i.test(request))
    return changes.filter((c) => c.path === "/projects");
  return changes;
}
export function validateProposal(s, p) {
  check(
    p.baseRevision === s.hash &&
      Array.isArray(p.changes) &&
      p.changes.length <= 50,
    "Invalid or stale proposal",
  );
  clean(p);
  const allowed = [...suggestions(s), ...suggestions(s, "short")];
  const used = new Set();
  return p.changes.map((c) => {
    check(
      typeof c.id === "string" &&
        typeof c.reason === "string" &&
        ["low", "medium"].includes(c.risk) &&
        Object.keys(c).every((k) =>
          [
            "id",
            "op",
            "path",
            "before",
            "after",
            "reason",
            "requirementIds",
            "evidenceIds",
            "risk",
          ].includes(k),
        ),
      "Invalid proposal fields",
    );
    const exact = allowed.find(
      (a) =>
        a.path === c.path &&
        same(a.before, c.before) &&
        same(a.after, c.after) &&
        same(a.evidenceIds, c.evidenceIds),
    );
    check(
      exact &&
        c.op === "replace" &&
        !used.has(c.path) &&
        Array.isArray(c.requirementIds) &&
        c.requirementIds.every((id) => exact.requirementIds.includes(id)),
      "Unsupported change, path, or evidence",
    );
    used.add(c.path);
    return exact;
  });
}
function cover(s) {
  const d = s.draft,
    j = s.jd;
  const matched = fit(s).rows.filter(
    (r) =>
      ["exact", "semantic"].includes(r.match) &&
      r.keywords.every((t) => groups.some((g) => g.includes(t))),
  );
  const terms = matched.flatMap((r) => r.keywords).slice(0, 3);
  const proof = d.projects.find((p) => p.bullets.length);
  const exp = d.experience.find((e) => e.bullets.length);
  const ids = [
    exp?.id,
    proof?.id,
    ...matched.flatMap((r) => r.evidenceIds),
  ].filter(Boolean);
  check(ids.length, "Select relevant profile evidence first");
  const role = j.roleTitle || d.identity.headline;
  const phrase = (t) =>
    t
      .replace(/[.]+$/, "")
      .replace(/^(?:Batch|Event|Validation|Data|Serverless)/, (x) =>
        x.toLowerCase(),
      );
  const proofText = proof?.bullets
    .slice(0, 2)
    .map((b) => phrase(b.text))
    .join(" and ");
  const projectSentence =
    /^(?:Built|Created|Designed|Implemented|Grouped|Validated|Developed|Automated|Provisioned|Added)\b/.test(
      proofText,
    )
      ? "I " +
        proofText
          .replace(/^[A-Z]/, (c) => c.toLowerCase())
          .replace(
            / and ([A-Z][a-z]+ed) /g,
            (_, v) => " and " + v.toLowerCase() + " ",
          )
      : "The project covered " + proofText;
  const paragraphs = [
    "I am applying for the " +
      role +
      " position" +
      (j.company ? " at " + j.company : "") +
      ". " +
      (terms.length
        ? "The focus on " +
          terms.join(", ") +
          " in the job description connects directly with my background. "
        : "") +
      "I would welcome the opportunity to discuss how I could contribute to the team.",
    exp
      ? "As " +
        exp.title +
        " at " +
        exp.organization +
        ", my work has included " +
        phrase(exp.bullets[0].text) +
        ". I would bring that perspective to conversations about what a useful result looks like, how to check it, and how to communicate limitations."
      : "",
    proof
      ? "One example is my project, " +
        proof.title +
        ". " +
        projectSentence +
        ". I would be glad to walk through the implementation and discuss how I would adapt it to your requirements."
      : "",
    !proof && !exp
      ? "I would be glad to discuss how I would apply these skills to your work and where I would need to build more experience."
      : "",
    "In this role, I would start by learning which problems are most important to your team and how you measure success. I would then work with colleagues to test a focused solution, document the trade-offs and refine it based on feedback. Thank you for considering my application. I would welcome a conversation about your current priorities and the contribution you need from your next " +
      role +
      ".",
  ].filter(Boolean);
  return {
    draftHash: s.hash,
    application: s.id,
    revision: d.revision,
    date: new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    greeting: "Dear Hiring Team,",
    paragraphs,
    evidenceIds: [...new Set(ids)],
  };
}
export function letterOK(s) {
  return (
    s.cover &&
    s.cover.draftHash === s.hash &&
    s.letterProof?.hash === hash(s.cover)
  );
}
async function provider(s, b) {
  check(
    b.consent === true &&
      process.env.STUDIO_API_KEY &&
      process.env.STUDIO_MODEL,
    "Opt in and configure STUDIO_API_KEY and STUDIO_MODEL",
  );
  const options = suggestions(s);
  const input = {
    options: options.map((c) => ({
      id: c.id,
      path: c.path,
      requirements: c.requirementIds.length,
    })),
    weights: fit(s).rows.map((r) => [r.type, r.weight, r.match]),
  };
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(25000),
    headers: {
      Authorization: "Bearer " + process.env.STUDIO_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.STUDIO_MODEL,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Choose useful resume edits. Return only JSON with ids, an array of supplied option IDs. Never invent IDs.",
        },
        { role: "user", content: JSON.stringify(input) },
      ],
    }),
  });
  check(response.ok, "Provider request failed");
  const out = JSON.parse((await response.json()).choices[0].message.content);
  check(
    Array.isArray(out.ids) &&
      out.ids.every((id) => options.some((c) => c.id === id)),
    "Unsupported provider result",
  );
  return {
    baseRevision: s.hash,
    changes: options.filter((c) => out.ids.includes(c.id)),
  };
}
export function importProposal(s, p) {
  s.proposals = validateProposal(s, p);
  s.audit = [
    {
      provider: "local file",
      time: now(),
      prompt: "v1",
      input: hash([s.hash, s.jd]),
      output: hash(p),
    },
    ...(s.audit || []),
  ];
}
export async function task(s, a, b) {
  if (["tailor", "import", "provider"].includes(a)) {
    const p =
      a === "import"
        ? b.proposal
        : a === "provider"
          ? await provider(s, b)
          : { baseRevision: s.hash, changes: suggestions(s, b.request) };
    s.proposals = validateProposal(s, p);
    s.audit = [
      {
        provider: a,
        time: now(),
        prompt: "v1",
        input: hash([s.hash, s.jd, b.request || ""]),
        output: hash(p),
      },
      ...(s.audit || []),
    ];
    return;
  }
  if (a === "review") {
    const d = structuredClone(s.draft);
    check(
      Array.isArray(b.accept) &&
        b.accept.every((id) => s.proposals.some((c) => c.id === id)),
      "Unknown change",
    );
    const selected = validateProposal(s, {
      baseRevision: s.hash,
      changes: s.proposals.filter((c) => b.accept.includes(c.id)),
    });
    for (const c of selected) {
      const keys = c.path.slice(1).split("/"),
        key = keys.pop(),
        obj = keys.reduce((o, k) => o[k], d);
      obj[key] = c.after;
      if (c.path === "/summary")
        s.attestations.push({
          hash: hash(c.after),
          source: "Validated master assembly",
          time: now(),
        });
    }
    s.reviews = [
      { time: now(), changes: s.proposals, accepted: b.accept, hash: s.hash },
      ...(s.reviews || []),
    ];
    s.proposals = [];
    return selected.length
      ? { draft: draftOK(d, s.profile) }
      : { event: "reviewed" };
  }
  if (a === "cover" || a === "letter") {
    check(
      !integrity(
        s.draft,
        s.profile,
        s.attestations.map((x) => x.hash),
      ).length,
      "Resolve resume evidence before drafting the letter",
    );
    if (a === "cover") s.cover = cover(s);
    else {
      check(
        s.cover?.draftHash === s.hash &&
          Array.isArray(b.paragraphs) &&
          b.paragraphs.length >= 3 &&
          b.paragraphs.length <= 4 &&
          b.paragraphs.every((x) => typeof x === "string" && x.trim()),
        "Use three or four paragraphs for the current resume",
      );
      clean(b.paragraphs);
      s.cover = { ...s.cover, paragraphs: b.paragraphs };
    }
    s.letterProof =
      a === "cover" || b.confirm === true
        ? {
            hash: hash(s.cover),
            time: now(),
            source: a === "cover" ? "Template" : "Candidate confirmation",
          }
        : null;
    s.coverApproval = null;
    return { event: "cover.updated", render: true };
  }
  throw Error("Unknown action");
}
